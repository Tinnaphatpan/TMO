import * as sql from 'mssql';
import {
  AuditActorSummaryDto,
  AuditCategory,
  AuditSeverity,
} from '@tmo/contracts';
import { AuditLogChange, AuditLogEntry, Role } from '../../domain/entities';
import { Executor } from '../database/types';

export interface CreateAuditLogInput {
  action: string;
  entityType: string;
  entityId: string;
  /** Changed fields only; every entry is one atomic old/new pair. */
  changes: AuditLogChange[];
  performedBy: string;
}

export interface AuditLogContext {
  performedByUsername: string;
  performedByDisplayName: string;
  performedByRole: Role;
  category: AuditCategory;
  severity: AuditSeverity;
  /** Score / Queue / EditRequest entries: contextual student, school & problem. */
  studentName: string | null;
  studentCode: string | null;
  schoolName: string | null;
  schoolCode: string | null;
  problemNumber: number | null;
  /** User entries (e.g. USER_ROLE_CHANGED): the account that was changed. */
  targetUserName: string | null;
  /** Optional justification attached to edit requests or overrides. */
  reason: string | null;
}

export interface AuditLogPageQuery {
  limit: number;
  offset: number;
  action?: string;
  category?: AuditCategory;
  actor?: string;
  role?: Role;
  onlySensitive?: boolean;
  /** Case-insensitive match on performer, username, student, school or target user name. */
  search?: string;
}

export interface AuditLogPageResult {
  items: Array<AuditLogEntry & AuditLogContext>;
  total: number;
  actors: AuditActorSummaryDto[];
}

export abstract class AuditLogRepository {
  /**
   * `tx` is typed as `sql.Transaction`, not the general `Executor` — on
   * purpose. SPEC §1.4 requires every Score mutation to carry an AuditLog
   * write in the *same* transaction; typing this parameter narrowly means
   * "just call create() on the pool" doesn't even compile, so the only way
   * to write an audit entry is inside a TransactionRunner.run() block.
   */
  abstract create(input: CreateAuditLogInput, tx: sql.Transaction): Promise<AuditLogEntry>;
  abstract findAll(executor?: Executor): Promise<AuditLogEntry[]>;
  abstract findAllWithContext(
    executor?: Executor,
  ): Promise<Array<AuditLogEntry & { performedByDisplayName: string }>>;
  abstract findPage(
    query: AuditLogPageQuery,
    executor?: Executor,
  ): Promise<AuditLogPageResult>;
}
