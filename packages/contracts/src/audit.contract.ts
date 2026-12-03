import type { Role } from './roles-and-statuses';

export const AUDIT_CATEGORIES = ['SCORING', 'QUEUE', 'APPROVAL', 'IDENTITY'] as const;
export type AuditCategory = (typeof AUDIT_CATEGORIES)[number];

export const AUDIT_SEVERITIES = ['INFO', 'WARNING', 'CRITICAL'] as const;
export type AuditSeverity = (typeof AUDIT_SEVERITIES)[number];

export interface AuditActionMeta {
  category: AuditCategory;
  severity: AuditSeverity;
}

export const AUDIT_ACTION_METADATA: Record<string, AuditActionMeta> = {
  // Scoring & Edits
  SCORE_CREATED: { category: 'SCORING', severity: 'INFO' },
  SCORE_UPDATED: { category: 'SCORING', severity: 'WARNING' },
  SCORE_EDIT_REQUESTED: { category: 'SCORING', severity: 'INFO' },
  SCORE_EDIT_APPROVED: { category: 'SCORING', severity: 'WARNING' },
  SCORE_EDIT_REJECTED: { category: 'SCORING', severity: 'INFO' },
  ADMIN_SCORE_OVERRIDE: { category: 'SCORING', severity: 'CRITICAL' },
  SCORING_LOCK_CHANGED: { category: 'SCORING', severity: 'CRITICAL' },

  // Queue & Schedule
  QUEUE_CLAIMED: { category: 'QUEUE', severity: 'INFO' },
  QUEUE_RELEASED: { category: 'QUEUE', severity: 'INFO' },
  QUEUE_FORCE_RELEASED: { category: 'QUEUE', severity: 'WARNING' },
  QUEUE_SKIPPED: { category: 'QUEUE', severity: 'INFO' },
  QUEUE_SCHEDULE_GENERATED: { category: 'QUEUE', severity: 'INFO' },
  QUEUE_RESET: { category: 'QUEUE', severity: 'CRITICAL' },

  // Approval & E-Signature
  SCORE_SHEET_APPROVED: { category: 'APPROVAL', severity: 'INFO' },
  SIGNATURE_UPLOADED: { category: 'APPROVAL', severity: 'INFO' },

  // Identity & Roster
  USER_CREATED: { category: 'IDENTITY', severity: 'INFO' },
  USER_DELETED: { category: 'IDENTITY', severity: 'WARNING' },
  USER_ROLE_CHANGED: { category: 'IDENTITY', severity: 'WARNING' },
  USER_ASSIGNMENT_UPDATED: { category: 'IDENTITY', severity: 'WARNING' },
  MEMBER_USER_CREATED: { category: 'IDENTITY', severity: 'INFO' },
  MEMBER_PERMISSIONS_UPDATED: { category: 'IDENTITY', severity: 'WARNING' },
  STUDENTS_IMPORTED: { category: 'IDENTITY', severity: 'INFO' },
  SCHOOL_UPDATED: { category: 'IDENTITY', severity: 'INFO' },

  // Legacy migrated action aliases
  'score.create': { category: 'SCORING', severity: 'INFO' },
  'score.update': { category: 'SCORING', severity: 'WARNING' },
  'score-edit-request.approve': { category: 'SCORING', severity: 'WARNING' },
};

export function resolveAuditMeta(action: string, entityType?: string): AuditActionMeta {
  if (AUDIT_ACTION_METADATA[action]) {
    return AUDIT_ACTION_METADATA[action];
  }
  if (entityType === 'Score' || action.startsWith('SCORE_')) {
    return { category: 'SCORING', severity: 'INFO' };
  }
  if (entityType === 'Queue' || entityType === 'QueueItem' || action.startsWith('QUEUE_')) {
    return { category: 'QUEUE', severity: 'INFO' };
  }
  if (action.includes('APPROV') || action.includes('SIGNATURE')) {
    return { category: 'APPROVAL', severity: 'INFO' };
  }
  return { category: 'IDENTITY', severity: 'INFO' };
}

export interface AuditLogChangeDto {
  fieldName: string;
  oldValue: string | null;
  newValue: string | null;
}

export interface AuditLogItemDto {
  id: string;
  action: string;
  category: AuditCategory;
  severity: AuditSeverity;
  entityType: string;
  entityId: string;
  changes: AuditLogChangeDto[];
  performedBy: string;
  performedByUsername: string;
  performedByDisplayName: string;
  performedByRole: Role;
  createdAt: string;
  studentName: string | null;
  studentCode?: string | null;
  schoolName: string | null;
  schoolCode?: string | null;
  problemNumber: number | null;
  targetUserName: string | null;
  reason?: string | null;
}

export interface AuditActorSummaryDto {
  userId: string;
  username: string;
  displayName: string;
  role: Role;
  totalCount: number;
  scoringCount: number;
  queueCount: number;
  approvalCount: number;
  identityCount: number;
  sensitiveCount: number;
  latestAction: string;
  latestAt: string;
}

export interface AuditLogPageDto {
  items: AuditLogItemDto[];
  total: number;
  actors?: AuditActorSummaryDto[];
}
