"use client";

import { useEffect, useState } from "react";
import type { AuditCategory, Role } from "@tmo/contracts";
import {
  Activity,
  History,
  ShieldCheck,
  Users,
} from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/PageHeader";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/FormControls";
import { RoleBadge } from "@/components/ui/RoleBadge";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { StatCard } from "@/components/patterns/StatCards";
import { AlertBanner } from "@/components/patterns/AlertBanner";
import { PaginationBar } from "@/components/patterns/PaginationBar";
import { api, getApiErrorMessage } from "@/lib/api-client";
import {
  AUDIT_ACTION_OPTIONS,
  type AuditLogPage,
  actionLabel,
  categoryLabel,
  describeChange,
  describeSubject,
  entityLabel,
  extractDiffPair,
  getEntryMeta,
} from "@/lib/audit-log";
import { useT } from "@/lib/i18n";

const PAGE_SIZE = 50;

const CATEGORY_TABS: Array<{ id: "ALL" | AuditCategory; labelKey: string }> = [
  { id: "ALL", labelKey: "audit_cat_all" },
  { id: "SCORING", labelKey: "audit_cat_scoring" },
  { id: "QUEUE", labelKey: "audit_cat_queue" },
  { id: "APPROVAL", labelKey: "audit_cat_approval" },
  { id: "IDENTITY", labelKey: "audit_cat_identity" },
];

const ROLE_OPTIONS: Array<{ value: Role; labelKey: string }> = [
  { value: "ADMIN", labelKey: "administrator" },
  { value: "COMMITTEE", labelKey: "committee" },
  { value: "STAFF", labelKey: "staff" },
  { value: "TEAM_LEADER", labelKey: "team_leader" },
];

export function AuditLogExplorer() {
  const t = useT();
  const [viewMode, setViewMode] = useState<"stream" | "actors">("stream");
  const [data, setData] = useState<AuditLogPage | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [category, setCategory] = useState<"ALL" | AuditCategory>("ALL");
  const [action, setAction] = useState("");
  const [actor, setActor] = useState("");
  const [role, setRole] = useState("");
  const [onlySensitive, setOnlySensitive] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let cancelled = false;
    api
      .get<AuditLogPage>("/admin/audit-log", {
        params: {
          limit: PAGE_SIZE,
          offset: page * PAGE_SIZE,
          action: action || undefined,
          category: category === "ALL" ? undefined : category,
          actor: actor || undefined,
          role: role || undefined,
          sensitive: onlySensitive ? "true" : undefined,
          q: search || undefined,
        },
      })
      .then(({ data: res }) => {
        if (cancelled) return;
        setData(res);
        setError(null);
      })
      .catch((err) => {
        if (!cancelled) setError(getApiErrorMessage(err, t("failed_to_load_data")));
      });
    return () => {
      cancelled = true;
    };
  }, [action, category, actor, role, onlySensitive, search, page, t]);

  function resetFilters() {
    setCategory("ALL");
    setAction("");
    setActor("");
    setRole("");
    setOnlySensitive(false);
    setSearchInput("");
    setSearch("");
    setPage(0);
  }

  function selectActor(username: string) {
    setActor(username);
    setViewMode("stream");
    setPage(0);
  }

  function toggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function buildExportHref(): string {
    const params = new URLSearchParams();
    if (action) params.set("action", action);
    if (category !== "ALL") params.set("category", category);
    if (actor) params.set("actor", actor);
    if (role) params.set("role", role);
    if (onlySensitive) params.set("sensitive", "true");
    if (search) params.set("q", search);
    const qs = params.toString();
    return `/api/bff/admin/audit-log/export${qs ? `?${qs}` : ""}`;
  }

  const total = data?.total ?? 0;
  const actors = data?.actors ?? [];
  const sensitiveCount =
    actors.length > 0
      ? actors.reduce((sum, a) => sum + a.sensitiveCount, 0)
      : (data?.items.filter((i) => getEntryMeta(i).severity !== "INFO").length ?? 0);
  const activeActorCount =
    actors.length > 0
      ? actors.length
      : new Set(
          (data?.items ?? []).map(
            (i) => i.performedByUsername ?? i.performedByDisplayName,
          ),
        ).size;

  const selectedActorInfo = actor
    ? actors.find((a) => a.username === actor || a.userId === actor)
    : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={History}
        title={t("edit_history")}
        subtitle={t("audit_subtitle")}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant={viewMode === "stream" ? "crimson" : "secondary"}
              onClick={() => setViewMode("stream")}
            >
              {t("audit_view_stream")}
            </Button>
            <Button
              variant={viewMode === "actors" ? "crimson" : "secondary"}
              onClick={() => setViewMode("actors")}
            >
              {t("audit_view_actors")}
            </Button>
            <a
              href={buildExportHref()}
              className="touch-target inline-flex items-center justify-center rounded-xl border border-line bg-surface px-4 py-2.5 text-sm font-semibold text-ink-900 shadow-[var(--shadow-xs)] hover:bg-surface-sunken"
            >
              {t("export_csv")}
            </a>
          </div>
        }
      />

      {/* Shared Tier 3 KPI StatCards matching Admin Overview */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <StatCard
          icon={Activity}
          label={t("audit_kpi_total")}
          value={total}
          tone="waiting"
          caption={t("audit_kpi_total_sub")}
        />
        <StatCard
          icon={ShieldCheck}
          label={t("audit_kpi_sensitive")}
          value={sensitiveCount}
          tone="progress"
          caption={t("audit_kpi_sensitive_sub")}
        />
        <StatCard
          icon={Users}
          label={t("audit_kpi_actors")}
          value={activeActorCount}
          tone="done"
          caption={t("audit_kpi_actors_sub")}
        />
      </div>

      {/* Category Pills + Multi-dimensional Filter Card */}
      <div className="card-soft space-y-4 p-4 sm:p-5">
        <div role="tablist" className="flex flex-wrap items-center gap-2">
          {CATEGORY_TABS.map((tab) => {
            const active = category === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setCategory(tab.id);
                  setPage(0);
                }}
                className={`rounded-full px-3.5 py-1.5 text-sm transition ${
                  active
                    ? "btn-crimson font-semibold"
                    : "border border-line bg-surface font-medium text-ink-700 hover:bg-surface-sunken"
                }`}
              >
                {t(tab.labelKey)}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-12">
          <div className="md:col-span-4">
            <Input
              type="search"
              aria-label={t("search")}
              placeholder={t("search_by_actor_student_school")}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </div>

          <div className="md:col-span-3">
            <Select
              aria-label={t("audit_all_actors")}
              value={actor}
              onChange={(e) => {
                setActor(e.target.value);
                setPage(0);
              }}
            >
              <option value="">{t("audit_all_actors")}</option>
              {actors.map((a) => (
                <option key={a.userId} value={a.username}>
                  {a.displayName} (@{a.username})
                </option>
              ))}
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              aria-label={t("audit_all_roles")}
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setPage(0);
              }}
            >
              <option value="">{t("audit_all_roles")}</option>
              {ROLE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {t(r.labelKey)}
                </option>
              ))}
            </Select>
          </div>

          <div className="md:col-span-3">
            <Select
              aria-label={t("filter_by_action")}
              value={action}
              onChange={(e) => {
                setAction(e.target.value);
                setPage(0);
              }}
            >
              <option value="">{t("all_actions")}</option>
              {AUDIT_ACTION_OPTIONS.map((a) => (
                <option key={a} value={a}>
                  {actionLabel(a, t)}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <label className="inline-flex items-center gap-2 text-sm text-ink-700">
            <input
              type="checkbox"
              checked={onlySensitive}
              onChange={(e) => {
                setOnlySensitive(e.target.checked);
                setPage(0);
              }}
              className="h-4 w-4 accent-saed-500"
            />
            <span>{t("audit_only_sensitive")}</span>
          </label>
          <button
            type="button"
            onClick={resetFilters}
            className="text-sm font-semibold text-saed-600 hover:underline"
          >
            {t("audit_reset_filters")}
          </button>
        </div>
      </div>

      {actor && (
        <AlertBanner
          tone="warning"
          action={
            <button
              type="button"
              onClick={() => setActor("")}
              className="font-semibold text-saed-600 hover:underline"
            >
              {t("audit_show_everyone")}
            </button>
          }
        >
          {t("audit_actor_banner", {
            name: selectedActorInfo?.displayName ?? actor,
            username: selectedActorInfo?.username ?? actor,
            count: total,
          })}
        </AlertBanner>
      )}

      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!data && !error ? (
        <PageSkeleton />
      ) : (
        data &&
        (viewMode === "actors" ? (
          actors.length === 0 ? (
            <EmptyState text={t("no_entries_found")} />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {actors.map((person) => (
                <div
                  key={person.userId}
                  className="card-soft space-y-4 border-l-4 border-l-saed-500 p-4 sm:p-5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="break-words text-base font-bold text-ink-900">
                        {person.displayName}
                      </p>
                      <p className="break-all font-mono text-xs text-ink-500">
                        @{person.username}
                      </p>
                    </div>
                    <RoleBadge role={person.role} />
                  </div>

                  <div className="grid grid-cols-2 gap-2 rounded-2xl bg-background p-3 text-center text-xs sm:grid-cols-4">
                    <div className="min-w-0">
                      <p className="text-lg font-bold tabular-nums text-ink-900">
                        {person.scoringCount}
                      </p>
                      <p className="break-words text-ink-500">{t("audit_stat_scoring")}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-lg font-bold tabular-nums text-ink-900">
                        {person.queueCount}
                      </p>
                      <p className="break-words text-ink-500">{t("audit_stat_queue")}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-lg font-bold tabular-nums text-ink-900">
                        {person.approvalCount}
                      </p>
                      <p className="break-words text-ink-500">{t("audit_stat_approval")}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-lg font-bold tabular-nums text-saed-600">
                        {person.sensitiveCount}
                      </p>
                      <p className="break-words text-ink-500">{t("audit_stat_sensitive")}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <span className="min-w-0 truncate text-ink-500">
                      {t("audit_latest_activity", {
                        time: new Date(person.latestAt).toLocaleTimeString("th-TH"),
                        action: actionLabel(person.latestAction, t),
                      })}
                    </span>
                    <Button
                      variant="crimson"
                      onClick={() => selectActor(person.username)}
                      className="px-3.5 py-2 text-xs"
                    >
                      {t("audit_view_person_logs", { count: person.totalCount })}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : (
          <>
            {data.items.length === 0 ? (
              <EmptyState text={t("no_entries_found")} />
            ) : (
              <div className="space-y-3">
                {data.items.map((entry) => {
                  const meta = getEntryMeta(entry);
                  const isSensitive = meta.severity !== "INFO";
                  const subject = describeSubject(entry, t);
                  const changeText = describeChange(entry, t);
                  const diff = extractDiffPair(entry, t);
                  const isExpanded = expandedIds.has(entry.id);

                  return (
                    <div
                      key={entry.id}
                      className={`card-soft space-y-3 p-4 sm:p-5 ${
                        isSensitive ? "border-l-4 border-l-saed-500" : ""
                      }`}
                    >
                      {/* Row Top: WHO + RoleBadge + Category + Timestamp */}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (entry.performedByUsername) {
                                selectActor(entry.performedByUsername);
                              }
                            }}
                            className="inline-flex min-w-0 flex-wrap items-center gap-2 text-left text-sm font-bold text-ink-900 hover:text-saed-600"
                          >
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-saed-50 text-xs font-bold text-saed-600 ring-1 ring-saed-200">
                              {entry.performedByDisplayName.slice(0, 1)}
                            </span>
                            <span className="break-words">{entry.performedByDisplayName}</span>
                            {entry.performedByUsername && (
                              <span className="break-all font-mono text-xs font-normal text-ink-500">
                                @{entry.performedByUsername}
                              </span>
                            )}
                          </button>

                          {entry.performedByRole && (
                            <RoleBadge role={entry.performedByRole} />
                          )}

                          <span className="inline-flex items-center rounded-full bg-surface-sunken px-2.5 py-0.5 text-xs font-medium text-ink-700">
                            {categoryLabel(meta.category, t)}
                          </span>
                        </div>

                        <span className="shrink-0 text-xs font-medium tabular-nums text-ink-500">
                          {new Date(entry.createdAt).toLocaleString("th-TH")}
                        </span>
                      </div>

                      {/* Row Body: Action + Target + Diff Pill + Field Toggle */}
                      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {isSensitive && (
                              <span className="rounded-full border border-saed-200 bg-saed-50 px-2.5 py-0.5 text-xs font-semibold text-saed-600">
                                {t("audit_sensitive_badge")}
                              </span>
                            )}
                            <span className="break-words font-semibold text-ink-900">
                              {actionLabel(entry.action, t)}
                            </span>
                            <span className="text-xs text-ink-500">
                              · {entityLabel(entry.entityType, t)}
                            </span>
                          </div>

                          {subject && <p className="break-words text-sm text-ink-700">{subject}</p>}
                          {!diff && changeText && (
                            <p className="break-words text-sm text-ink-700">{changeText}</p>
                          )}
                          {entry.reason && (
                            <p className="break-words text-xs text-ink-500">
                              {t("reason")}: &ldquo;{entry.reason}&rdquo;
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 md:shrink-0">
                          {diff && (
                            <span className="inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-xl border border-line bg-background px-3 py-1.5 text-xs font-semibold">
                              {diff.from !== null && (
                                <>
                                  <span className="break-all text-ink-500 line-through">
                                    {diff.from}
                                  </span>
                                  <span className="text-saed-500">→</span>
                                </>
                              )}
                              <span className="break-all text-ink-900">{diff.to}</span>
                            </span>
                          )}

                          {entry.changes.length > 0 && (
                            <Button
                              variant="secondary"
                              onClick={() => toggleExpand(entry.id)}
                              className="px-3 py-1.5 text-xs"
                            >
                              {isExpanded
                                ? t("audit_hide_fields")
                                : t("audit_show_fields", {
                                    count: entry.changes.length,
                                  })}
                            </Button>
                          )}
                        </div>
                      </div>

                      {isExpanded && entry.changes.length > 0 && (
                        <div className="grid grid-cols-1 gap-2 border-t border-line pt-3 md:grid-cols-3">
                          {entry.changes.map((c, idx) => (
                            <div
                              key={`${entry.id}-${c.fieldName}-${idx}`}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-background px-3 py-2 font-mono text-xs"
                            >
                              <span className="break-all text-ink-500">{c.fieldName}</span>
                              <span className="break-all">
                                {c.oldValue ?? "-"} →{" "}
                                <strong className="text-saed-600">
                                  {c.newValue ?? "-"}
                                </strong>
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <PaginationBar
              total={total}
              page={page}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        ))
      )}
    </div>
  );
}
