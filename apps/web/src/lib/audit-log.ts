import {
  type AuditActorSummaryDto,
  type AuditCategory,
  type AuditSeverity,
  type Role,
  resolveAuditMeta,
} from "@tmo/contracts";
import { plainT, type Tr } from "@/lib/i18n/format";

export type { AuditActorSummaryDto, AuditCategory, AuditSeverity };

/** One changed field of an audit event; each value is atomic. */
export interface AuditLogChange {
  fieldName: string;
  oldValue: string | null;
  newValue: string | null;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  changes: AuditLogChange[];
  performedBy?: string;
  performedByUsername?: string;
  performedByDisplayName: string;
  performedByRole?: Role;
  category?: AuditCategory;
  severity?: AuditSeverity;
  createdAt: string;
  studentName: string | null;
  studentCode?: string | null;
  schoolName: string | null;
  schoolCode?: string | null;
  problemNumber: number | null;
  targetUserName: string | null;
  reason?: string | null;
}

export interface AuditLogPage {
  items: AuditLogEntry[];
  total: number;
  actors?: AuditActorSummaryDto[];
}

export const AUDIT_ACTION_OPTIONS = [
  "SCORE_CREATED",
  "SCORE_UPDATED",
  "SCORE_EDIT_REQUESTED",
  "SCORE_EDIT_APPROVED",
  "ADMIN_SCORE_OVERRIDE",
  "SCORING_LOCK_CHANGED",
  "USER_ROLE_CHANGED",
  "QUEUE_SCHEDULE_GENERATED",
  "QUEUE_CLAIMED",
  "QUEUE_RELEASED",
  "QUEUE_SKIPPED",
  "SCORE_SHEET_APPROVED",
] as const;

const ACTION_LABELS: Record<string, string> = {
  SCORE_CREATED: "score_saved",
  SCORE_UPDATED: "score_edited",
  SCORE_EDIT_REQUESTED: "score_edit_requested",
  SCORE_EDIT_APPROVED: "score_edit_request_approved",
  SCORE_EDIT_REJECTED: "score_edit_rejected",
  ADMIN_SCORE_OVERRIDE: "admin_score_override",
  SCORING_LOCK_CHANGED: "scoring_lock_changed",
  USER_ROLE_CHANGED: "user_role_changed",
  QUEUE_SCHEDULE_GENERATED: "generate_schedule",
  QUEUE_CLAIMED: "queue_claimed",
  QUEUE_RELEASED: "queue_released",
  QUEUE_FORCE_RELEASED: "queue_force_released",
  QUEUE_SKIPPED: "queue_skipped",
  QUEUE_RESET: "queue_reset",
  SCORE_SHEET_APPROVED: "score_sheet_approved",
  SIGNATURE_UPLOADED: "signature_uploaded",
  // Rows migrated from the old system use dotted lowercase names.
  "score.create": "score_saved",
  "score.update": "score_edited",
  "score-edit-request.approve": "score_edit_request_approved",
};

const ENTITY_LABELS: Record<string, string> = {
  Score: "score",
  ScoreEditRequest: "request_a_score_edit",
  User: "user",
  Queue: "queue",
  QueueItem: "queue",
};

const CATEGORY_LABELS: Record<AuditCategory, string> = {
  SCORING: "audit_cat_scoring",
  QUEUE: "audit_cat_queue",
  APPROVAL: "audit_cat_approval",
  IDENTITY: "audit_cat_identity",
};

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "administrator",
  COMMITTEE: "committee",
  STAFF: "staff",
  TEAM_LEADER: "team_leader",
};

export function actionLabel(action: string, t: Tr = plainT): string {
  return ACTION_LABELS[action] ? t(ACTION_LABELS[action]) : action;
}

export function entityLabel(entityType: string, t: Tr = plainT): string {
  return ENTITY_LABELS[entityType] ? t(ENTITY_LABELS[entityType]) : entityType;
}

export function categoryLabel(category: AuditCategory, t: Tr = plainT): string {
  return t(CATEGORY_LABELS[category]);
}

export function getEntryMeta(entry: AuditLogEntry): {
  category: AuditCategory;
  severity: AuditSeverity;
} {
  if (entry.category && entry.severity) {
    return { category: entry.category, severity: entry.severity };
  }
  return resolveAuditMeta(entry.action, entry.entityType);
}

function change(entry: AuditLogEntry, fieldName: string): AuditLogChange | undefined {
  return entry.changes.find((c) => c.fieldName === fieldName);
}

function formatScore(value: string | null): string {
  if (value === null) return "-";
  const n = Number(value);
  return Number.isFinite(n) ? String(n) : value;
}

function formatThaiDate(iso: string, t: Tr): string {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString(t("en_gb"));
}

/** What the entry is about, e.g. "นักเรียน สมชาย · ศูนย์ศึกษา A · ข้อ 2". */
export function describeSubject(entry: AuditLogEntry, t: Tr = plainT): string | null {
  if (
    entry.entityType === "Score" ||
    entry.entityType === "ScoreEditRequest" ||
    entry.entityType === "Queue" ||
    entry.entityType === "QueueItem"
  ) {
    const studentDisplay = entry.studentName
      ? entry.studentCode
        ? `${entry.studentCode} · ${entry.studentName}`
        : entry.studentName
      : null;
    const parts = [
      studentDisplay &&
        (entry.entityType === "Score" && !entry.studentCode
          ? t("student_name", { name: entry.studentName! })
          : t("student_name", { name: studentDisplay })),
      entry.schoolName && t("school_name_2", { name: entry.schoolName }),
      entry.problemNumber !== null && t("problem_n", { n: entry.problemNumber }),
    ].filter(Boolean);
    return parts.length ? parts.join(" · ") : null;
  }
  if (entry.entityType === "User" && entry.targetUserName) {
    return t("user_name", { name: entry.targetUserName });
  }
  return null;
}

/** One human-readable sentence for the change; falls back to the raw values. */
export function describeChange(entry: AuditLogEntry, t: Tr = plainT): string | null {
  if (entry.entityType === "Score" || entry.entityType === "ScoreEditRequest") {
    const value = change(entry, "value");
    if (!value || (value.oldValue === null && value.newValue === null)) return null;
    return value.oldValue === null
      ? t("score_v", { v: formatScore(value.newValue) })
      : t("score_from_to", {
          from: formatScore(value.oldValue),
          to: formatScore(value.newValue),
        });
  }

  if (entry.action === "QUEUE_SCHEDULE_GENERATED") {
    const date = change(entry, "date")?.newValue;
    if (date) {
      return t("generated_the_queue_schedule_for_date_create", {
        date: formatThaiDate(date, t),
        created: Number(change(entry, "created")?.newValue ?? 0),
        updated: Number(change(entry, "updated")?.newValue ?? 0),
        total: Number(change(entry, "total")?.newValue ?? 0),
      });
    }
  }

  if (entry.action === "USER_ROLE_CHANGED") {
    const role = change(entry, "role");
    if (role) {
      const label = (r: string | null) =>
        r !== null && ROLE_LABELS[r] ? t(ROLE_LABELS[r]) : (r ?? "-");
      return t("role_from_to", { from: label(role.oldValue), to: label(role.newValue) });
    }
  }

  if (entry.changes.length === 0) return null;
  return entry.changes
    .map((c) => {
      const values = `${c.oldValue ?? "-"} → ${c.newValue ?? "-"}`;
      return entry.changes.length > 1 ? `${c.fieldName}: ${values}` : values;
    })
    .join(", ");
}

/** Structured Before -> After pair for visual Diff Pill rendering. */
export function extractDiffPair(
  entry: AuditLogEntry,
  t: Tr = plainT,
): { from: string | null; to: string } | null {
  if (entry.entityType === "Score" || entry.entityType === "ScoreEditRequest") {
    const v = change(entry, "value");
    if (v && (v.oldValue !== null || v.newValue !== null)) {
      return {
        from: v.oldValue !== null ? formatScore(v.oldValue) : null,
        to: formatScore(v.newValue),
      };
    }
  }
  if (entry.action === "USER_ROLE_CHANGED") {
    const role = change(entry, "role");
    if (role) {
      const label = (r: string | null) =>
        r !== null && ROLE_LABELS[r] ? t(ROLE_LABELS[r]) : (r ?? "-");
      return { from: label(role.oldValue), to: label(role.newValue) };
    }
  }
  if (entry.changes.length === 1) {
    const c = entry.changes[0];
    return { from: c.oldValue, to: c.newValue ?? "-" };
  }
  return null;
}
