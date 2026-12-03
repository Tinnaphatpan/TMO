"use client";

import {
  CheckCircle2,
  ChevronDown,
  Eye,
  EyeOff,
  Filter,
  Pencil,
  Search,
  Trash2,
  UserCog,
  UserPlus,
} from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/PageHeader";
import { useCallback, useEffect, useMemo, useState } from "react";
import { api, getApiErrorMessage } from "@/lib/api-client";
import { Button } from "@/components/ui/Button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Modal } from "@/components/ui/Modal";
import { RoleBadge } from "@/components/ui/RoleBadge";
import type { SchoolRef } from "@/lib/types";
import {
  getDefaultPermissionsForRole,
  PERMISSION_ACTIONS,
  ROLES as ALL_ROLES,
  type MemberPermissionMatrixDto,
  type MemberPermissionUserDto,
  type PermissionActionKey,
  type PermissionCategory,
  type Role as ContractRole,
} from "@tmo/contracts";

import { useI18n, useT } from "@/lib/i18n";
type Role = "COMMITTEE" | "STAFF" | "TEAM_LEADER";

const CATEGORY_ORDER: PermissionCategory[] = [
  "queue",
  "grading",
  "score_edit",
  "approvals",
  "admin",
];

const CATEGORY_LABEL_KEY: Record<PermissionCategory, string> = {
  queue: "perm_cat_queue",
  grading: "perm_cat_grading",
  score_edit: "perm_cat_score_edit",
  approvals: "perm_cat_approvals",
  admin: "perm_cat_admin",
};

const ALL_ROLE_LABELS: Record<ContractRole, string> = {
  ADMIN: "administrator",
  COMMITTEE: "committee",
  STAFF: "staff",
  TEAM_LEADER: "team_leader",
};

interface Assignment {
  problemNumber: number;
  schoolId: string | null;
}

/** Mirrors GetPermissionMatrixUseCase's row (backend B6). */
interface MatrixRow {
  id: string;
  username: string;
  displayName: string;
  role: Role;
  schoolId: string | null;
  hasSignature: boolean;
  assignments: Assignment[];
}

interface Scope {
  assignments: Assignment[];
  schoolId: string;
}
const EMPTY_SCOPE: Scope = { assignments: [], schoolId: "" };

type T = ReturnType<typeof useT>;

const ROLE_LABELS: Record<Role, string> = {
  COMMITTEE: "committee",
  STAFF: "staff",
  TEAM_LEADER: "team_leader",
};
const ROLES = Object.keys(ROLE_LABELS) as Role[];
const PROBLEMS = [1, 2, 3, 4, 5];

const inputCls =
  "touch-target w-full max-w-full truncate rounded-lg border border-line bg-surface px-3 py-2 text-ink-900 outline-none focus:border-saed-500 sm:w-auto";

const modalInputCls =
  "touch-target w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink-900 outline-none transition-colors focus:border-saed-500 focus:ring-2 focus:ring-saed-500/15";

function ProblemPicker({
  selected,
  onChange,
}: {
  selected: number[];
  onChange: (next: number[]) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {PROBLEMS.map((p) => {
        const active = selected.includes(p);
        return (
          <button
            key={p}
            type="button"
            onClick={() => onChange(active ? selected.filter((n) => n !== p) : [...selected, p])}
            className={`touch-target h-9 w-9 rounded-lg border text-sm font-medium ${
              active
                ? "border-saed-500 bg-saed-100 text-saed-700"
                : "border-line bg-surface text-ink-500"
            }`}
          >
            {p}
          </button>
        );
      })}
    </div>
  );
}

function ProblemSchoolMatrix({
  value,
  schools,
  onChange,
}: {
  value: Assignment[];
  schools: SchoolRef[];
  onChange: (next: Assignment[]) => void;
}) {
  const t = useT();
  const update = (i: number, patch: Partial<Assignment>) =>
    onChange(value.map((a, idx) => (idx === i ? { ...a, ...patch } : a)));
  return (
    <div className="space-y-2">
      {value.map((a, i) => (
        <div key={i} className="flex flex-wrap items-center gap-2">
          <select
            aria-label={t("problem")}
            value={a.problemNumber}
            onChange={(e) => update(i, { problemNumber: Number(e.target.value) })}
            className={inputCls}
          >
            {PROBLEMS.map((p) => (
              <option key={p} value={p}>
                {t("problem_n", { n: p })}
              </option>
            ))}
          </select>
          <select
            aria-label={t("centre")}
            value={a.schoolId ?? ""}
            onChange={(e) => update(i, { schoolId: e.target.value || null })}
            className={inputCls}
          >
            <option value="">{t("all_centres")}</option>
            {schools.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <Button variant="ghost" onClick={() => onChange(value.filter((_, idx) => idx !== i))}>
            ×
          </Button>
        </div>
      ))}
      <Button
        variant="secondary"
        onClick={() => onChange([...value, { problemNumber: 1, schoolId: null }])}
      >
        {t("add_problem_centre")}
      </Button>
    </div>
  );
}

function ScopeEditor({
  role,
  value,
  schools,
  onChange,
}: {
  role: Role;
  value: Scope;
  schools: SchoolRef[];
  onChange: (next: Scope) => void;
}) {
  const t = useT();
  if (role === "COMMITTEE") {
    return (
      <ProblemPicker
        selected={value.assignments.map((a) => a.problemNumber)}
        onChange={(nums) =>
          onChange({ ...value, assignments: nums.map((problemNumber) => ({ problemNumber, schoolId: null })) })
        }
      />
    );
  }
  if (role === "STAFF") {
    return (
      <ProblemSchoolMatrix
        value={value.assignments}
        schools={schools}
        onChange={(assignments) => onChange({ ...value, assignments })}
      />
    );
  }
  return (
    <select
      aria-label={t("centre")}
      value={value.schoolId}
      onChange={(e) => onChange({ ...value, schoolId: e.target.value })}
      className={inputCls}
    >
      <option value="">{t("choose_a_centre")}</option>
      {schools.map((s) => (
        <option key={s.id} value={s.id}>
          {s.name}
        </option>
      ))}
    </select>
  );
}

function scopeOf(row: MatrixRow): Scope {
  return { assignments: row.assignments, schoolId: row.schoolId ?? "" };
}

function scopeIsEmpty(role: Role, scope: Scope): boolean {
  return role === "TEAM_LEADER" ? !scope.schoolId : scope.assignments.length === 0;
}

function endpoint(role: Role): string {
  if (role === "COMMITTEE") return "/admin/committee";
  if (role === "STAFF") return "/admin/staff";
  return "/admin/team-leaders";
}

function scopeBody(role: Role, scope: Scope) {
  if (role === "COMMITTEE") return { problemNumbers: scope.assignments.map((a) => a.problemNumber) };
  if (role === "STAFF") return { assignments: scope.assignments };
  return { schoolId: scope.schoolId };
}

function describeScope(row: MatrixRow, schools: SchoolRef[], t: T): string {
  if (row.role === "TEAM_LEADER") {
    return t("centre_name", { name: schools.find((s) => s.id === row.schoolId)?.name ?? "-" });
  }
  if (row.assignments.length === 0) return t("not_assigned_yet");
  return row.assignments
    .map((a) => {
      const school = a.schoolId ? schools.find((s) => s.id === a.schoolId)?.name : null;
      return `${t("problem_n", { n: a.problemNumber })}${school ? ` (${school})` : ""}`;
    })
    .join(", ");
}

export default function AdminPermissionsPage() {
  const { locale, t } = useI18n();
  const [rows, setRows] = useState<MatrixRow[]>([]);
  const [schools, setSchools] = useState<SchoolRef[]>([]);
  const [memberMatrix, setMemberMatrix] = useState<MemberPermissionMatrixDto | null>(null);
  const [roleFilter, setRoleFilter] = useState<ContractRole | "ALL">("ALL");
  const [filterOpen, setFilterOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    message: string;
    danger?: boolean;
    errorFallback?: string;
    run: () => Promise<void>;
  } | null>(null);
  const [confirmBusy, setConfirmBusy] = useState(false);

  const [uploadingId, setUploadingId] = useState<string | null>(null);

  // Unified View Modal (Eye icon)
  const [viewUser, setViewUser] = useState<{
    id: string;
    username: string;
    displayName: string;
    role: ContractRole;
    scopeText: string;
    hasSignature: boolean;
  } | null>(null);

  // Unified Edit Modal (Pencil icon: combines role change, scope/password edit, and granular permissions)
  const [editModal, setEditModal] = useState<{
    id: string;
    username: string;
    displayName: string;
    originalRole: ContractRole;
    role: ContractRole;
    scope: Scope;
    password: string;
    permissions: Record<PermissionActionKey, boolean>;
  } | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  // Create User Modal (green Create User button)
  const [createOpen, setCreateOpen] = useState(false);
  const [newUsername, setNewUsername] = useState("");
  const [newDisplayName, setNewDisplayName] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [newRole, setNewRole] = useState<ContractRole>("STAFF");
  const [newSchoolId, setNewSchoolId] = useState("");
  const [newPermissions, setNewPermissions] = useState<Record<PermissionActionKey, boolean>>(() =>
    getDefaultPermissionsForRole("STAFF"),
  );
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [matrix, schoolList, memberRes] = await Promise.all([
        api.get<MatrixRow[]>("/admin/permissions"),
        api.get<SchoolRef[]>("/admin/schools"),
        api.get<MemberPermissionMatrixDto>("/admin/member-permissions").catch(() => null),
      ]);
      setRows(matrix.data);
      setSchools(schoolList.data);
      if (memberRes?.data) {
        setMemberMatrix(memberRes.data);
      }
    } catch (err) {
      setError(getApiErrorMessage(err, t("failed_to_load_data")));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const actions = useMemo(() => memberMatrix?.actions ?? PERMISSION_ACTIONS, [memberMatrix]);
  const groupedActions = useMemo(
    () =>
      CATEGORY_ORDER.map((cat) => ({
        category: cat,
        label: t(CATEGORY_LABEL_KEY[cat]),
        items: actions.filter((a) => a.category === cat),
      })).filter((g) => g.items.length > 0),
    [actions, t],
  );

  const memberById = useMemo(() => {
    const map = new Map<string, MemberPermissionUserDto>();
    for (const u of memberMatrix?.users ?? []) {
      map.set(u.id, u);
    }
    return map;
  }, [memberMatrix]);

  function handleDeleteClick(row: MatrixRow) {
    setError(null);
    setNotice(null);
    setConfirmAction({
      title: t("delete_this_account"),
      message: t("confirm_delete_account_message", { name: row.displayName }),
      danger: true,
      errorFallback: t("failed_to_delete"),
      run: async () => {
        await api.delete(endpoint(row.role), { params: { id: row.id } });
        await load();
        setNotice(t("account_deleted_successfully"));
      },
    });
  }

  async function handleConfirmYes() {
    if (!confirmAction) return;
    setConfirmBusy(true);
    try {
      await confirmAction.run();
      setConfirmAction(null);
    } catch (err) {
      setError(getApiErrorMessage(err, confirmAction.errorFallback ?? t("action_failed")));
      setConfirmAction(null);
    } finally {
      setConfirmBusy(false);
    }
  }

  async function handleSignature(row: MatrixRow, file: File | undefined) {
    if (!file) return;
    setError(null);
    setUploadingId(row.id);
    try {
      const form = new FormData();
      form.append("file", file);
      await api.post(`/admin/users/${row.id}/signature`, form);
      await load();
    } catch (err) {
      setError(getApiErrorMessage(err, t("failed_to_upload_the_signature")));
    } finally {
      setUploadingId(null);
    }
  }

  const openViewModal = (user: {
    id: string;
    username: string;
    displayName: string;
    role: ContractRole;
    scopeText: string;
    hasSignature: boolean;
  }) => {
    setViewUser(user);
  };

  const openEditModal = (user: {
    id: string;
    username: string;
    displayName: string;
    role: ContractRole;
    scope: Scope;
  }) => {
    const member = memberById.get(user.id);
    setEditError(null);
    setEditModal({
      id: user.id,
      username: user.username,
      displayName: user.displayName,
      originalRole: user.role,
      role: user.role,
      scope: user.scope,
      password: "",
      permissions: member ? { ...member.permissions } : getDefaultPermissionsForRole(user.role),
    });
  };

  const handleSaveEditModal = async () => {
    if (!editModal || savingEdit) return;
    if (editModal.role !== "ADMIN" && scopeIsEmpty(editModal.role as Role, editModal.scope)) {
      setEditError(t("please_assign_at_least_one_permission"));
      return;
    }

    setSavingEdit(true);
    setEditError(null);
    setError(null);
    setNotice(null);

    try {
      const nonAdminRole = editModal.role !== "ADMIN" ? (editModal.role as Role) : null;

      if (nonAdminRole && editModal.role !== editModal.originalRole) {
        await api.patch(`/admin/users/${editModal.id}/role`, {
          role: nonAdminRole,
          ...scopeBody(nonAdminRole, editModal.scope),
        });
        if (editModal.password) {
          await api.patch(endpoint(nonAdminRole), {
            id: editModal.id,
            ...scopeBody(nonAdminRole, editModal.scope),
            password: editModal.password,
          });
        }
      } else if (nonAdminRole) {
        await api.patch(endpoint(nonAdminRole), {
          id: editModal.id,
          ...scopeBody(nonAdminRole, editModal.scope),
          password: editModal.password || undefined,
        });
      }

      await api.put(`/admin/member-permissions/users/${editModal.id}`, {
        permissions: editModal.permissions,
      });

      const targetName = editModal.displayName;
      setEditModal(null);
      await load();
      setNotice(t("permissions_saved", { name: targetName }));
    } catch (err) {
      setEditError(getApiErrorMessage(err, t("failed_to_save")));
    } finally {
      setSavingEdit(false);
    }
  };

  const openCreateModal = () => {
    setNewUsername("");
    setNewDisplayName("");
    setNewPassword("");
    setShowPassword(false);
    setNewRole("STAFF");
    setNewSchoolId("");
    setNewPermissions(getDefaultPermissionsForRole("STAFF"));
    setCreateError(null);
    setCreateOpen(true);
  };

  const handleModalRoleChange = (role: ContractRole) => {
    setNewRole(role);
    if (role !== "TEAM_LEADER") setNewSchoolId("");
    setNewPermissions(getDefaultPermissionsForRole(role));
  };

  const canCreateModal =
    newUsername.trim().length > 0 &&
    newPassword.length >= 8 &&
    (newRole !== "TEAM_LEADER" || Boolean(newSchoolId));

  const handleCreateUserModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canCreateModal || creating) return;
    setCreating(true);
    setCreateError(null);
    setError(null);
    setNotice(null);
    try {
      const { data: created } = await api.post<MemberPermissionUserDto>(
        "/admin/member-permissions/users",
        {
          username: newUsername.trim(),
          displayName: newDisplayName.trim() || undefined,
          password: newPassword,
          role: newRole,
          schoolId: newRole === "TEAM_LEADER" ? newSchoolId : null,
          permissions: newPermissions,
        },
      );
      setCreateOpen(false);
      await load();
      setNotice(t("user_created_success", { name: created.username }));
    } catch (err) {
      setCreateError(getApiErrorMessage(err, t("failed_to_save")));
    } finally {
      setCreating(false);
    }
  };

  const q = search.trim().toLowerCase();
  const visibleAdmins = (memberMatrix?.users ?? []).filter((u) => {
    if (u.role !== "ADMIN") return false;
    if (roleFilter !== "ALL" && roleFilter !== "ADMIN") return false;
    if (!q) return true;
    return u.username.toLowerCase().includes(q) || u.displayName.toLowerCase().includes(q);
  });
  const visibleNonAdmins = rows.filter((r) => {
    if (roleFilter !== "ALL" && r.role !== roleFilter) return false;
    if (!q) return true;
    return r.username.toLowerCase().includes(q) || r.displayName.toLowerCase().includes(q);
  });
  const hasAnyVisible = visibleAdmins.length > 0 || visibleNonAdmins.length > 0;

  const renderPermissionSummary = (userId: string, role: ContractRole) => {
    const member = memberById.get(userId);
    const perms = member?.permissions ?? getDefaultPermissionsForRole(role);
    const grantedTotal = actions.filter((a) => perms[a.key]).length;
    const isCustom = member?.hasCustomPermissions ?? false;

    return (
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <span
          className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
            isCustom
              ? "border-saed-200 bg-saed-50 text-saed-700"
              : "border-line bg-surface-sunken text-ink-500"
          }`}
        >
          {isCustom ? t("perm_custom_badge") : t("perm_default_badge")}
        </span>
        <span className="inline-flex items-center rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] font-medium text-ink-700">
          {t("granted_permissions_count", { count: grantedTotal, total: actions.length })}
        </span>
        {groupedActions.map((g) => {
          const activeItems = g.items.filter((a) => perms[a.key]);
          if (activeItems.length === 0) return null;
          const names = activeItems.map((a) => (locale === "th" ? a.labelTh : a.labelEn)).join(", ");
          return (
            <span
              key={g.category}
              title={names}
              className="inline-flex items-center rounded-md bg-surface-sunken px-2 py-0.5 text-[11px] text-ink-600"
            >
              {g.label} {activeItems.length}/{g.items.length}
            </span>
          );
        })}
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={UserCog}
        title={t("users_permissions")}
        subtitle={t("member_permissions_subtitle")}
        actions={
          <Button variant="primary" onClick={openCreateModal}>
            <UserPlus className="h-4 w-4" aria-hidden />
            {t("create_user")}
          </Button>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full min-w-0 sm:max-w-sm sm:flex-1">
          <Search
            aria-hidden="true"
            size={17}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-500"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t("search_member_placeholder")}
            aria-label={t("search")}
            className={`${inputCls} w-full pl-9 sm:w-full`}
          />
        </div>
        <div className="relative">
          <Button
            type="button"
            variant="secondary"
            aria-expanded={filterOpen}
            aria-haspopup="menu"
            aria-label={t("audit_filters")}
            onClick={() => setFilterOpen((v) => !v)}
          >
            <Filter className="h-4 w-4" aria-hidden />
            <span>
              {roleFilter === "ALL"
                ? t("audit_filters")
                : `${t("audit_filters")}: ${t(ALL_ROLE_LABELS[roleFilter])}`}
            </span>
          </Button>
          {filterOpen && (
            <div
              role="menu"
              aria-label={t("role_label")}
              className="absolute left-0 top-full z-30 mt-1.5 w-48 rounded-xl border border-line bg-surface p-1.5 shadow-[var(--shadow-pop)]"
            >
              {(["ALL", ...ALL_ROLES] as const).map((r) => {
                const active = roleFilter === r;
                const label = r === "ALL" ? t("all") : t(ALL_ROLE_LABELS[r]);
                return (
                  <button
                    key={r}
                    type="button"
                    role="menuitemradio"
                    aria-checked={active}
                    onClick={() => {
                      setRoleFilter(r);
                      setFilterOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm transition-colors ${
                      active
                        ? "bg-saed-50 font-semibold text-saed-700"
                        : "text-ink-700 hover:bg-surface-sunken"
                    }`}
                  >
                    <span>{label}</span>
                    {active && <span className="text-xs text-saed-600">✓</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {error && <p className="text-sm text-state-active-fg">{error}</p>}
      {notice && (
        <p className="rounded-lg bg-state-done-bg px-3 py-2 text-sm text-state-done-fg">{notice}</p>
      )}

      <div className="card-soft divide-y divide-line p-2">
        {!hasAnyVisible && <p className="p-3 text-sm text-ink-500">{t("nothing_here")}</p>}
        {visibleAdmins.map((u) => (
          <div key={u.id} className="p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="break-words font-medium text-ink-900">{u.displayName}</p>
                  <RoleBadge role={u.role} />
                </div>
                <p className="break-all text-sm text-ink-500">@{u.username}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label={t("view")}
                  title={t("view")}
                  onClick={() =>
                    openViewModal({
                      id: u.id,
                      username: u.username,
                      displayName: u.displayName,
                      role: u.role,
                      scopeText: t("all"),
                      hasSignature: false,
                    })
                  }
                  className="touch-target inline-flex items-center justify-center rounded-lg border border-line bg-surface p-2 text-ink-700 transition-colors hover:bg-surface-sunken"
                >
                  <Eye className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label={t("edit")}
                  title={t("edit")}
                  onClick={() =>
                    openEditModal({
                      id: u.id,
                      username: u.username,
                      displayName: u.displayName,
                      role: u.role,
                      scope: EMPTY_SCOPE,
                    })
                  }
                  className="touch-target inline-flex items-center justify-center rounded-lg border border-line bg-surface p-2 text-saed-600 transition-colors hover:border-saed-300 hover:bg-saed-50"
                >
                  <Pencil className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>
            {renderPermissionSummary(u.id, u.role)}
          </div>
        ))}

        {visibleNonAdmins.map((row) => (
          <div key={row.id} className="p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="break-words font-medium text-ink-900">{row.displayName}</p>
                  <RoleBadge role={row.role} />
                </div>
                <p className="break-all text-sm text-ink-500">@{row.username}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <label className="inline-flex cursor-pointer text-sm">
                  <span
                    className={`inline-flex items-center rounded-lg border px-3 py-1.5 ${
                      row.hasSignature
                        ? "border-state-done-border bg-state-done-bg text-state-done-fg"
                        : "border-state-queued-border bg-state-queued-bg text-state-queued-fg"
                    }`}
                  >
                    {uploadingId === row.id
                      ? t("uploading")
                      : row.hasSignature
                        ? t("signature_replace")
                        : t("upload_signature")}
                  </span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    className="sr-only"
                    disabled={uploadingId !== null}
                    onChange={(e) => {
                      handleSignature(row, e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
                <button
                  type="button"
                  aria-label={t("view")}
                  title={t("view")}
                  onClick={() =>
                    openViewModal({
                      id: row.id,
                      username: row.username,
                      displayName: row.displayName,
                      role: row.role,
                      scopeText: describeScope(row, schools, t),
                      hasSignature: row.hasSignature,
                    })
                  }
                  className="touch-target inline-flex items-center justify-center rounded-lg border border-line bg-surface p-2 text-ink-700 transition-colors hover:bg-surface-sunken"
                >
                  <Eye className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label={t("edit")}
                  title={t("edit")}
                  onClick={() =>
                    openEditModal({
                      id: row.id,
                      username: row.username,
                      displayName: row.displayName,
                      role: row.role,
                      scope: scopeOf(row),
                    })
                  }
                  className="touch-target inline-flex items-center justify-center rounded-lg border border-line bg-surface p-2 text-saed-600 transition-colors hover:border-saed-300 hover:bg-saed-50"
                >
                  <Pencil className="h-4 w-4" aria-hidden />
                </button>
                <button
                  type="button"
                  aria-label={t("delete")}
                  title={t("delete")}
                  onClick={() => handleDeleteClick(row)}
                  className="touch-target inline-flex items-center justify-center rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] p-2 text-[var(--danger-fg)] transition-colors hover:border-[var(--danger-solid)] hover:bg-[var(--danger-solid)] hover:text-white"
                >
                  <Trash2 className="h-4 w-4" aria-hidden />
                </button>
              </div>
            </div>

            <p className="mt-1 break-words text-sm text-ink-500">
              {describeScope(row, schools, t)}
            </p>
            {renderPermissionSummary(row.id, row.role)}
          </div>
        ))}
      </div>

      {/* View User & Permissions Modal (Eye icon) */}
      {viewUser && (
        <Modal
          title={t("view_user_modal_title", { name: viewUser.displayName })}
          description={`@${viewUser.username}`}
          maxWidthClass="max-w-2xl"
          onClose={() => setViewUser(null)}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface-sunken p-3 text-sm">
              <RoleBadge role={viewUser.role} />
              <span className="text-ink-600">{viewUser.scopeText}</span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {groupedActions.map((g) => {
                const member = memberById.get(viewUser.id);
                const perms = member?.permissions ?? getDefaultPermissionsForRole(viewUser.role);
                const grantedItems = g.items.filter((a) => perms[a.key]);
                return (
                  <div
                    key={g.category}
                    className="rounded-xl border border-line bg-surface-sunken p-3"
                  >
                    <p className="mb-2 text-xs font-bold uppercase tracking-wide text-ink-700">
                      {g.label} ({grantedItems.length}/{g.items.length})
                    </p>
                    {grantedItems.length === 0 ? (
                      <p className="text-xs text-ink-400">{t("no_permissions_granted")}</p>
                    ) : (
                      <ul className="space-y-1">
                        {grantedItems.map((a) => (
                          <li key={a.key} className="flex items-center gap-1.5 text-xs text-ink-800">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-saed-600" aria-hidden />
                            <span>{locale === "th" ? a.labelTh : a.labelEn}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="flex justify-end pt-2">
              <Button type="button" variant="secondary" onClick={() => setViewUser(null)}>
                {t("cancel")}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Unified Edit Modal (Pencil icon: Role + Scope + Password + Granular Permissions) */}
      {editModal && (
        <Modal
          title={t("edit_user_modal_title", { name: editModal.displayName })}
          description={`@${editModal.username}`}
          maxWidthClass="max-w-3xl"
          onClose={() => {
            if (!savingEdit) setEditModal(null);
          }}
        >
          <div className="space-y-4">
            {editError && (
              <div
                role="alert"
                className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-sm text-[var(--danger-fg)]"
              >
                {editError}
              </div>
            )}

              {editModal.originalRole !== "ADMIN" && (
              <div className="space-y-3 rounded-2xl border border-line bg-surface-sunken/70 p-4">
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-ink-700">
                      {t("role_label")}
                    </label>
                    <div className="relative">
                      <select
                        aria-label={t("role_label")}
                        value={editModal.role}
                        onChange={(e) => {
                          const nextRole = e.target.value as Role;
                          setEditModal({
                            ...editModal,
                            role: nextRole,
                            scope: nextRole === editModal.originalRole ? editModal.scope : EMPTY_SCOPE,
                          });
                        }}
                        className={`${modalInputCls} appearance-none pr-9`}
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {t(ROLE_LABELS[r])}
                          </option>
                        ))}
                      </select>
                      <ChevronDown
                        className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                        aria-hidden
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-ink-700">
                      {t("password")}
                    </label>
                    <input
                      placeholder={t("new_password_leave_blank_to_keep")}
                      type="password"
                      autoComplete="new-password"
                      value={editModal.password}
                      onChange={(e) => setEditModal({ ...editModal, password: e.target.value })}
                      className={modalInputCls}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-ink-700">
                    {editModal.role === "TEAM_LEADER" ? t("centre_in_charge") : t("assigned")}
                  </span>
                  <ScopeEditor
                    role={editModal.role as Role}
                    value={editModal.scope}
                    schools={schools}
                    onChange={(scope) => setEditModal({ ...editModal, scope })}
                  />
                </div>
              </div>
            )}

            <div className="space-y-3 rounded-2xl border border-line bg-surface-sunken/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-ink-900">
                  {t("member_permissions")}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      const next = { ...editModal.permissions };
                      for (const a of actions) next[a.key] = true;
                      setEditModal({ ...editModal, permissions: next });
                    }}
                    className="!px-2.5 !py-1 !text-xs"
                  >
                    {t("select_all")}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      const next = { ...editModal.permissions };
                      for (const a of actions) next[a.key] = false;
                      setEditModal({ ...editModal, permissions: next });
                    }}
                    className="!px-2.5 !py-1 !text-xs"
                  >
                    {t("clear_all")}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() =>
                      setEditModal({
                        ...editModal,
                        permissions: getDefaultPermissionsForRole(editModal.role),
                      })
                    }
                    className="!px-2.5 !py-1 !text-xs"
                  >
                    {t("select_role_defaults")}
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {groupedActions.map((g) => {
                  const activeCount = g.items.filter((a) => editModal.permissions[a.key]).length;
                  return (
                    <div
                      key={g.category}
                      className="rounded-xl border border-line bg-surface p-3.5 shadow-[var(--shadow-xs)]"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-xs font-bold uppercase tracking-wide text-ink-700">
                          {g.label}
                        </p>
                        <span className="rounded-md bg-surface-sunken px-1.5 py-0.5 text-[11px] font-semibold text-ink-500">
                          {activeCount}/{g.items.length}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {g.items.map((a) => (
                          <label
                            key={a.key}
                            className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1 text-xs text-ink-800 transition-colors hover:bg-surface-sunken"
                          >
                            <input
                              type="checkbox"
                              checked={Boolean(editModal.permissions[a.key])}
                              onChange={() =>
                                setEditModal({
                                  ...editModal,
                                  permissions: {
                                    ...editModal.permissions,
                                    [a.key]: !editModal.permissions[a.key],
                                  },
                                })
                              }
                              className="h-4 w-4 rounded border-line accent-saed-600"
                            />
                            <span>{locale === "th" ? a.labelTh : a.labelEn}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button
                type="button"
                variant="secondary"
                disabled={savingEdit}
                onClick={() => setEditModal(null)}
              >
                {t("cancel")}
              </Button>
              <Button
                type="button"
                variant="primary"
                disabled={savingEdit}
                onClick={handleSaveEditModal}
              >
                {savingEdit ? t("saving") : t("save")}
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Create User Modal (Green Create User button) */}
      {createOpen && (
        <Modal
          title={t("create_user_modal_title")}
          maxWidthClass="max-w-3xl"
          onClose={() => {
            if (!creating) setCreateOpen(false);
          }}
        >
          <form onSubmit={handleCreateUserModal} className="space-y-5">
            {createError && (
              <div
                role="alert"
                className="rounded-lg border border-[var(--danger-border)] bg-[var(--danger-bg)] px-3 py-2 text-sm text-[var(--danger-fg)]"
              >
                {createError}
              </div>
            )}

            <div className="grid gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-700">
                  {t("username")} *
                </label>
                <input
                  type="text"
                  required
                  autoComplete="off"
                  value={newUsername}
                  onChange={(e) => setNewUsername(e.target.value)}
                  placeholder={t("username")}
                  className={modalInputCls}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-700">
                  {t("display_name_optional")}
                </label>
                <input
                  type="text"
                  autoComplete="off"
                  value={newDisplayName}
                  onChange={(e) => setNewDisplayName(e.target.value)}
                  placeholder={t("display_name")}
                  className={modalInputCls}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-700">
                  {t("password")} *
                </label>
                <div className="relative w-full">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t("password_8_characters")}
                    className={`${modalInputCls} pr-10`}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-ink-400 transition-colors hover:text-ink-800"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-ink-700">
                  {t("role_label")} *
                </label>
                <div className="relative">
                  <select
                    aria-label={t("role_label")}
                    value={newRole}
                    onChange={(e) => handleModalRoleChange(e.target.value as ContractRole)}
                    className={`${modalInputCls} appearance-none pr-9`}
                  >
                    {ALL_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {t(ALL_ROLE_LABELS[r])}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                    aria-hidden
                  />
                </div>
              </div>

              {newRole === "TEAM_LEADER" && (
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-ink-700">
                    {t("centre_in_charge")} *
                  </label>
                  <div className="relative">
                    <select
                      aria-label={t("centre_in_charge")}
                      required
                      value={newSchoolId}
                      onChange={(e) => setNewSchoolId(e.target.value)}
                      className={`${modalInputCls} appearance-none pr-9`}
                    >
                      <option value="">{t("choose_a_centre")}</option>
                      {schools.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
                      aria-hidden
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-line bg-surface-sunken/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-ink-900">
                  {t("member_permissions")}
                </span>
                <div className="flex flex-wrap gap-1.5">
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      const next = { ...newPermissions };
                      for (const a of actions) next[a.key] = true;
                      setNewPermissions(next);
                    }}
                    className="!px-2.5 !py-1 !text-xs"
                  >
                    {t("select_all")}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      const next = { ...newPermissions };
                      for (const a of actions) next[a.key] = false;
                      setNewPermissions(next);
                    }}
                    className="!px-2.5 !py-1 !text-xs"
                  >
                    {t("clear_all")}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => setNewPermissions(getDefaultPermissionsForRole(newRole))}
                    className="!px-2.5 !py-1 !text-xs"
                  >
                    {t("select_role_defaults")}
                  </Button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                {groupedActions.map((g) => {
                  const activeCount = g.items.filter((a) => newPermissions[a.key]).length;
                  return (
                    <div
                      key={g.category}
                      className="rounded-xl border border-line bg-surface p-3.5 shadow-[var(--shadow-xs)]"
                    >
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-xs font-bold uppercase tracking-wide text-ink-700">
                          {g.label}
                        </p>
                        <span className="rounded-md bg-surface-sunken px-1.5 py-0.5 text-[11px] font-semibold text-ink-500">
                          {activeCount}/{g.items.length}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {g.items.map((a) => (
                          <label
                            key={a.key}
                            className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1 text-xs text-ink-800 transition-colors hover:bg-surface-sunken"
                          >
                            <input
                              type="checkbox"
                              checked={Boolean(newPermissions[a.key])}
                              onChange={() =>
                                setNewPermissions((prev) => ({
                                  ...prev,
                                  [a.key]: !prev[a.key],
                                }))
                              }
                              className="h-4 w-4 rounded border-line accent-saed-600"
                            />
                            <span>{locale === "th" ? a.labelTh : a.labelEn}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button
                type="button"
                variant="secondary"
                disabled={creating}
                onClick={() => setCreateOpen(false)}
              >
                {t("cancel")}
              </Button>
              <Button type="submit" variant="primary" disabled={!canCreateModal || creating}>
                <UserPlus className="h-4 w-4" aria-hidden />
                {creating ? t("saving") : t("create_user")}
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {confirmAction && (
        <ConfirmModal
          title={confirmAction.title}
          message={confirmAction.message}
          danger={confirmAction.danger}
          busy={confirmBusy}
          onConfirm={handleConfirmYes}
          onCancel={() => setConfirmAction(null)}
        />
      )}
    </div>
  );
}
