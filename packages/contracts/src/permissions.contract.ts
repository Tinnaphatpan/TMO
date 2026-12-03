import type { Role } from './roles-and-statuses';

export type PermissionCategory =
  | 'queue'
  | 'grading'
  | 'score_edit'
  | 'approvals'
  | 'admin';

export interface PermissionActionDefinition {
  key: PermissionActionKey;
  category: PermissionCategory;
  labelTh: string;
  labelEn: string;
  defaultRoles: readonly Role[];
}

export const PERMISSION_ACTIONS = [
  // Queue
  {
    key: 'queue.view_mine',
    category: 'queue',
    labelTh: 'ดูคิวตรวจ',
    labelEn: 'View queue',
    defaultRoles: ['ADMIN', 'COMMITTEE', 'STAFF'],
  },
  {
    key: 'queue.claim',
    category: 'queue',
    labelTh: 'รับคิวตรวจ',
    labelEn: 'Claim queue',
    defaultRoles: ['ADMIN', 'COMMITTEE', 'STAFF'],
  },
  {
    key: 'queue.release',
    category: 'queue',
    labelTh: 'คืนคิว',
    labelEn: 'Release queue',
    defaultRoles: ['ADMIN', 'COMMITTEE', 'STAFF'],
  },
  {
    key: 'queue.skip',
    category: 'queue',
    labelTh: 'ข้ามคิว',
    labelEn: 'Skip queue',
    defaultRoles: ['ADMIN', 'COMMITTEE', 'STAFF'],
  },
  {
    key: 'queue.manage',
    category: 'queue',
    labelTh: 'จัดการตารางคิว',
    labelEn: 'Manage schedule',
    defaultRoles: ['ADMIN'],
  },

  // Grading
  {
    key: 'scores.submit',
    category: 'grading',
    labelTh: 'บันทึก/ส่งคะแนน',
    labelEn: 'Submit scores',
    defaultRoles: ['ADMIN', 'COMMITTEE', 'STAFF'],
  },
  {
    key: 'scores.view_scoreboard',
    category: 'grading',
    labelTh: 'ดูสรุปคะแนน',
    labelEn: 'View scoreboard',
    defaultRoles: ['ADMIN', 'COMMITTEE', 'STAFF'],
  },
  {
    key: 'scores.admin_edit',
    category: 'grading',
    labelTh: 'แก้ไขคะแนนรวม',
    labelEn: 'Edit all scores',
    defaultRoles: ['ADMIN'],
  },
  {
    key: 'scores.lock',
    category: 'grading',
    labelTh: 'ล็อก/ปลดล็อกคะแนน',
    labelEn: 'Lock scoring',
    defaultRoles: ['ADMIN'],
  },

  // Score Edit Requests
  {
    key: 'score_edit.request',
    category: 'score_edit',
    labelTh: 'ขอแก้ไขคะแนน',
    labelEn: 'Request edit',
    defaultRoles: ['ADMIN', 'COMMITTEE', 'STAFF', 'TEAM_LEADER'],
  },
  {
    key: 'score_edit.review',
    category: 'score_edit',
    labelTh: 'อนุมัติคำขอแก้ไข',
    labelEn: 'Review edit requests',
    defaultRoles: ['ADMIN', 'COMMITTEE', 'STAFF', 'TEAM_LEADER'],
  },

  // Approvals & Reports
  {
    key: 'approvals.view',
    category: 'approvals',
    labelTh: 'ดูรายการอนุมัติ',
    labelEn: 'View approvals',
    defaultRoles: ['ADMIN', 'TEAM_LEADER'],
  },
  {
    key: 'approvals.approve',
    category: 'approvals',
    labelTh: 'อนุมัติชุดคะแนน',
    labelEn: 'Approve scores',
    defaultRoles: ['ADMIN', 'TEAM_LEADER'],
  },
  {
    key: 'reports.team_leader',
    category: 'approvals',
    labelTh: 'รายงานหัวหน้าทีม',
    labelEn: 'Team leader report',
    defaultRoles: ['ADMIN', 'TEAM_LEADER'],
  },

  // Admin
  {
    key: 'admin.schools_students',
    category: 'admin',
    labelTh: 'จัดการศูนย์และนักเรียน',
    labelEn: 'Schools & students',
    defaultRoles: ['ADMIN'],
  },
  {
    key: 'admin.users_permissions',
    category: 'admin',
    labelTh: 'จัดการผู้ใช้และสิทธิ์',
    labelEn: 'Users & permissions',
    defaultRoles: ['ADMIN'],
  },
  {
    key: 'admin.winners',
    category: 'admin',
    labelTh: 'ประกาศผลรางวัล',
    labelEn: 'Winners ceremony',
    defaultRoles: ['ADMIN'],
  },
  {
    key: 'admin.audit_log',
    category: 'admin',
    labelTh: 'ดูประวัติระบบ',
    labelEn: 'Audit log',
    defaultRoles: ['ADMIN'],
  },
] as const;

export type PermissionActionKey = (typeof PERMISSION_ACTIONS)[number]['key'];

export const PERMISSION_ACTION_KEYS: readonly PermissionActionKey[] = PERMISSION_ACTIONS.map(
  (a) => a.key,
);

export function getDefaultPermissionsForRole(role: Role): Record<PermissionActionKey, boolean> {
  const result = {} as Record<PermissionActionKey, boolean>;
  for (const action of PERMISSION_ACTIONS) {
    result[action.key] = (action.defaultRoles as readonly Role[]).includes(role);
  }
  return result;
}

export interface MemberPermissionUserDto {
  id: string;
  username: string;
  displayName: string;
  role: Role;
  schoolId: string | null;
  schoolName: string | null;
  hasCustomPermissions: boolean;
  permissions: Record<PermissionActionKey, boolean>;
}

export interface MemberPermissionMatrixDto {
  actions: readonly PermissionActionDefinition[];
  users: MemberPermissionUserDto[];
}

export interface CreateMemberUserRequest {
  username: string;
  displayName?: string;
  password: string;
  role: Role;
  schoolId?: string | null;
  permissions: Record<PermissionActionKey, boolean>;
}

export interface UpdateMemberPermissionsRequest {
  permissions: Record<PermissionActionKey, boolean>;
}
