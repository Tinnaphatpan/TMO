export const ROLES = ['ADMIN', 'COMMITTEE', 'STAFF', 'TEAM_LEADER'] as const;
export type Role = (typeof ROLES)[number];

export const QUEUE_STATUSES = ['WAITING', 'IN_PROGRESS', 'DONE'] as const;
export type QueueStatus = (typeof QUEUE_STATUSES)[number];

export const APPROVAL_STATUSES = ['NOT_SUBMITTED', 'PENDING', 'APPROVED'] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const SCORE_EDIT_REQUEST_STATUSES = ['PENDING', 'APPROVED', 'REJECTED'] as const;
export type ScoreEditRequestStatus = (typeof SCORE_EDIT_REQUEST_STATUSES)[number];
