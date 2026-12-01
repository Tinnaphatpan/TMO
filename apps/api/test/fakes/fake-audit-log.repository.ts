import type { Transaction } from 'mssql';
import { resolveAuditMeta } from '@tmo/contracts';
import { AuditLogEntry } from '../../src/domain/entities';
import {
  AuditLogPageQuery,
  AuditLogPageResult,
  AuditLogRepository,
  CreateAuditLogInput,
} from '../../src/core/audit/audit-log.repository';

export class FakeAuditLogRepository extends AuditLogRepository {
  readonly entries: AuditLogEntry[] = [];

  async create(input: CreateAuditLogInput, _tx: Transaction): Promise<AuditLogEntry> {
    const entry: AuditLogEntry = {
      id: `audit-${this.entries.length + 1}`,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId,
      changes: input.changes,
      performedBy: input.performedBy,
      createdAt: new Date(),
    };
    this.entries.push(entry);
    return entry;
  }

  async findAll(): Promise<AuditLogEntry[]> {
    return this.entries;
  }

  async findAllWithContext(): Promise<Array<AuditLogEntry & { performedByDisplayName: string }>> {
    return this.entries.map((e) => ({ ...e, performedByDisplayName: 'x' }));
  }

  async findPage(query: AuditLogPageQuery): Promise<AuditLogPageResult> {
    const matched = this.entries
      .map((e) => {
        const meta = resolveAuditMeta(e.action, e.entityType);
        return {
          ...e,
          performedByUsername: e.performedBy,
          performedByDisplayName: 'x',
          performedByRole: 'ADMIN' as const,
          category: meta.category,
          severity: meta.severity,
          studentName: null,
          studentCode: null,
          schoolName: null,
          schoolCode: null,
          problemNumber: null,
          targetUserName: null,
          reason: e.changes.find((c) => c.fieldName === 'reason')?.newValue ?? null,
        };
      })
      .filter((e) => {
        if (query.action && e.action !== query.action) return false;
        if (query.category && e.category !== query.category) return false;
        if (query.actor && e.performedBy !== query.actor && e.performedByUsername !== query.actor) {
          return false;
        }
        if (query.role && e.performedByRole !== query.role) return false;
        if (query.onlySensitive && e.severity === 'INFO') return false;
        if (
          query.search &&
          !e.performedByDisplayName.includes(query.search) &&
          !e.performedByUsername.includes(query.search)
        ) {
          return false;
        }
        return true;
      });

    return {
      total: matched.length,
      actors: [],
      items: matched.slice(query.offset, query.offset + query.limit),
    };
  }
}
