import { Inject, Injectable } from '@nestjs/common';
import * as sql from 'mssql';
import {
  AUDIT_ACTION_METADATA,
  AuditActorSummaryDto,
  AuditCategory,
  resolveAuditMeta,
} from '@tmo/contracts';
import { DB_POOL } from '../database/database.tokens';
import { Executor, request } from '../database/types';
import { AuditLogChange, AuditLogEntry, Role } from '../../domain/entities';
import {
  AuditLogPageQuery,
  AuditLogPageResult,
  AuditLogRepository,
  CreateAuditLogInput,
} from './audit-log.repository';

interface AuditLogRow {
  Id: string;
  Action: string;
  EntityType: string;
  EntityId: string;
  PerformedBy: string;
  CreatedAt: Date;
}

interface ChangeRow {
  AuditLogId: string;
  FieldName: string;
  OldValue: string | null;
  NewValue: string | null;
}

function toEntity(row: AuditLogRow, changes: AuditLogChange[]): AuditLogEntry {
  return {
    id: row.Id,
    action: row.Action,
    entityType: row.EntityType,
    entityId: row.EntityId,
    changes,
    performedBy: row.PerformedBy,
    createdAt: row.CreatedAt,
  };
}

function actionsForCategory(category: AuditCategory): string[] {
  return Object.entries(AUDIT_ACTION_METADATA)
    .filter(([, meta]) => meta.category === category)
    .map(([act]) => act);
}

function sensitiveActions(): string[] {
  return Object.entries(AUDIT_ACTION_METADATA)
    .filter(([, meta]) => meta.severity === 'WARNING' || meta.severity === 'CRITICAL')
    .map(([act]) => act);
}

@Injectable()
export class MssqlAuditLogRepository extends AuditLogRepository {
  constructor(@Inject(DB_POOL) private readonly pool: sql.ConnectionPool) {
    super();
  }

  async create(input: CreateAuditLogInput, tx: sql.Transaction): Promise<AuditLogEntry> {
    const header = await request(tx)
      .input('action', sql.NVarChar, input.action)
      .input('entityType', sql.NVarChar, input.entityType)
      .input('entityId', sql.NVarChar, input.entityId)
      .input('performedBy', sql.UniqueIdentifier, input.performedBy)
      .query<AuditLogRow>(`
        INSERT INTO AuditLog (Action, EntityType, EntityId, PerformedBy)
        OUTPUT INSERTED.Id, INSERTED.Action, INSERTED.EntityType, INSERTED.EntityId,
               INSERTED.PerformedBy, INSERTED.CreatedAt
        VALUES (@action, @entityType, @entityId, @performedBy)
      `);
    const row = header.recordset[0];

    for (const change of input.changes) {
      await request(tx)
        .input('auditLogId', sql.UniqueIdentifier, row.Id)
        .input('fieldName', sql.NVarChar(50), change.fieldName)
        .input('oldValue', sql.NVarChar(sql.MAX), change.oldValue)
        .input('newValue', sql.NVarChar(sql.MAX), change.newValue)
        .query(`
          INSERT INTO AuditLogChange (AuditLogId, FieldName, OldValue, NewValue)
          VALUES (@auditLogId, @fieldName, @oldValue, @newValue)
        `);
    }
    return toEntity(row, input.changes);
  }

  async findAll(executor?: Executor): Promise<AuditLogEntry[]> {
    const ex = executor ?? this.pool;
    const result = await request(ex).query<AuditLogRow>(
      'SELECT Id, Action, EntityType, EntityId, PerformedBy, CreatedAt FROM AuditLog ORDER BY CreatedAt DESC',
    );
    const changes = await this.loadChanges(ex, result.recordset.map((r) => r.Id));
    return result.recordset.map((row) => toEntity(row, changes.get(row.Id) ?? []));
  }

  async findAllWithContext(
    executor?: Executor,
  ): Promise<Array<AuditLogEntry & { performedByDisplayName: string }>> {
    const ex = executor ?? this.pool;
    const result = await request(ex).query<
      AuditLogRow & { PerformedByDisplayName: string }
    >(`
      SELECT a.Id, a.Action, a.EntityType, a.EntityId, a.PerformedBy, a.CreatedAt,
             u.DisplayName AS PerformedByDisplayName
      FROM AuditLog a
      JOIN [User] u ON u.Id = a.PerformedBy
      ORDER BY a.CreatedAt DESC
    `);
    const changes = await this.loadChanges(ex, result.recordset.map((r) => r.Id));
    return result.recordset.map((row) => ({
      ...toEntity(row, changes.get(row.Id) ?? []),
      performedByDisplayName: row.PerformedByDisplayName,
    }));
  }

  async findPage(
    query: AuditLogPageQuery,
    executor?: Executor,
  ): Promise<AuditLogPageResult> {
    const catActions = query.category ? actionsForCategory(query.category) : null;
    const sensActions = query.onlySensitive ? sensitiveActions() : null;

    const from = `
      FROM AuditLog a
      JOIN [User] u ON u.Id = a.PerformedBy
      LEFT JOIN ScoreEditRequest ser
        ON a.EntityType = 'ScoreEditRequest' AND ser.Id = TRY_CAST(a.EntityId AS UNIQUEIDENTIFIER)
      LEFT JOIN Score sc
        ON (a.EntityType = 'Score' AND sc.Id = TRY_CAST(a.EntityId AS UNIQUEIDENTIFIER))
        OR sc.Id = ser.ScoreId
      LEFT JOIN Student st ON st.Id = sc.StudentId
      LEFT JOIN QueueItem qi
        ON qi.Id = sc.QueueItemId
        OR (a.EntityType IN ('Queue', 'QueueItem') AND qi.Id = TRY_CAST(a.EntityId AS UNIQUEIDENTIFIER))
      LEFT JOIN School sch ON sch.Id = COALESCE(st.SchoolId, qi.SchoolId)
      LEFT JOIN [User] tu ON a.EntityType = 'User' AND tu.Id = TRY_CAST(a.EntityId AS UNIQUEIDENTIFIER)
      WHERE (@action IS NULL OR a.Action = @action)
        AND (@actor IS NULL OR u.Username = @actor OR CAST(u.Id AS NVARCHAR(50)) = @actor)
        AND (@role IS NULL OR u.Role = @role)
        AND (@catActionsJson IS NULL OR a.Action IN (SELECT value FROM OPENJSON(@catActionsJson)))
        AND (@sensActionsJson IS NULL OR a.Action IN (SELECT value FROM OPENJSON(@sensActionsJson)))
        AND (@search IS NULL
             OR u.DisplayName LIKE @search ESCAPE '\\'
             OR u.Username LIKE @search ESCAPE '\\'
             OR st.Name LIKE @search ESCAPE '\\'
             OR st.StudentCode LIKE @search ESCAPE '\\'
             OR sch.Name LIKE @search ESCAPE '\\'
             OR sch.Code LIKE @search ESCAPE '\\'
             OR tu.DisplayName LIKE @search ESCAPE '\\')
    `;

    const bind = (r: sql.Request) => {
      const escaped = query.search?.trim().replace(/[\\%_[]/g, '\\$&');
      return r
        .input('action', sql.NVarChar, query.action || null)
        .input('actor', sql.NVarChar, query.actor || null)
        .input('role', sql.VarChar(20), query.role || null)
        .input('catActionsJson', sql.NVarChar(sql.MAX), catActions ? JSON.stringify(catActions) : null)
        .input('sensActionsJson', sql.NVarChar(sql.MAX), sensActions ? JSON.stringify(sensActions) : null)
        .input('search', sql.NVarChar, escaped ? `%${escaped}%` : null);
    };

    const ex = executor ?? this.pool;

    const count = await bind(request(ex)).query<{ Total: number }>(
      `SELECT COUNT(*) AS Total ${from}`,
    );

    const result = await bind(request(ex))
      .input('offset', sql.Int, query.offset)
      .input('limit', sql.Int, query.limit)
      .query<
        AuditLogRow & {
          PerformedByUsername: string;
          PerformedByDisplayName: string;
          PerformedByRole: Role;
          StudentName: string | null;
          StudentCode: string | null;
          SchoolName: string | null;
          SchoolCode: string | null;
          ProblemNumber: number | null;
          TargetUserName: string | null;
          EditReason: string | null;
        }
      >(`
        SELECT a.Id, a.Action, a.EntityType, a.EntityId, a.PerformedBy, a.CreatedAt,
               u.Username AS PerformedByUsername,
               u.DisplayName AS PerformedByDisplayName,
               u.Role AS PerformedByRole,
               st.Name AS StudentName,
               st.StudentCode AS StudentCode,
               sch.Name AS SchoolName,
               sch.Code AS SchoolCode,
               qi.ProblemNumber AS ProblemNumber,
               tu.DisplayName AS TargetUserName,
               ser.Reason AS EditReason
        ${from}
        ORDER BY a.CreatedAt DESC, a.Id
        OFFSET @offset ROWS FETCH NEXT @limit ROWS ONLY
      `);

    const actorRows = await bind(request(ex)).query<{
      UserId: string;
      Username: string;
      DisplayName: string;
      Role: Role;
      Action: string;
      EntityType: string;
      Cnt: number;
      LatestAt: Date;
    }>(`
      SELECT u.Id AS UserId, u.Username, u.DisplayName, u.Role,
             a.Action, a.EntityType, COUNT(*) AS Cnt, MAX(a.CreatedAt) AS LatestAt
      ${from}
      GROUP BY u.Id, u.Username, u.DisplayName, u.Role, a.Action, a.EntityType
    `);

    const actorMap = new Map<string, AuditActorSummaryDto & { _latestTs: number }>();
    for (const r of actorRows.recordset) {
      const meta = resolveAuditMeta(r.Action, r.EntityType);
      const ts = r.LatestAt.getTime();
      let acc = actorMap.get(r.UserId);
      if (!acc) {
        acc = {
          userId: r.UserId,
          username: r.Username,
          displayName: r.DisplayName,
          role: r.Role,
          totalCount: 0,
          scoringCount: 0,
          queueCount: 0,
          approvalCount: 0,
          identityCount: 0,
          sensitiveCount: 0,
          latestAction: r.Action,
          latestAt: r.LatestAt.toISOString(),
          _latestTs: ts,
        };
        actorMap.set(r.UserId, acc);
      }
      acc.totalCount += r.Cnt;
      if (meta.category === 'SCORING') acc.scoringCount += r.Cnt;
      else if (meta.category === 'QUEUE') acc.queueCount += r.Cnt;
      else if (meta.category === 'APPROVAL') acc.approvalCount += r.Cnt;
      else acc.identityCount += r.Cnt;

      if (meta.severity !== 'INFO') acc.sensitiveCount += r.Cnt;
      if (ts > acc._latestTs) {
        acc._latestTs = ts;
        acc.latestAction = r.Action;
        acc.latestAt = r.LatestAt.toISOString();
      }
    }

    const actors: AuditActorSummaryDto[] = Array.from(actorMap.values())
      .sort((a, b) => b._latestTs - a._latestTs)
      .map((actor) => ({
        userId: actor.userId,
        username: actor.username,
        displayName: actor.displayName,
        role: actor.role,
        totalCount: actor.totalCount,
        scoringCount: actor.scoringCount,
        queueCount: actor.queueCount,
        approvalCount: actor.approvalCount,
        identityCount: actor.identityCount,
        sensitiveCount: actor.sensitiveCount,
        latestAction: actor.latestAction,
        latestAt: actor.latestAt,
      }));

    const changes = await this.loadChanges(ex, result.recordset.map((r) => r.Id));
    return {
      total: count.recordset[0].Total,
      actors,
      items: result.recordset.map((row) => {
        const rowChanges = changes.get(row.Id) ?? [];
        const meta = resolveAuditMeta(row.Action, row.EntityType);
        const changeReason = rowChanges.find((c) => c.fieldName === 'reason')?.newValue ?? null;
        return {
          ...toEntity(row, rowChanges),
          performedByUsername: row.PerformedByUsername,
          performedByDisplayName: row.PerformedByDisplayName,
          performedByRole: row.PerformedByRole,
          category: meta.category,
          severity: meta.severity,
          studentName: row.StudentName,
          studentCode: row.StudentCode,
          schoolName: row.SchoolName,
          schoolCode: row.SchoolCode,
          problemNumber: row.ProblemNumber,
          targetUserName: row.TargetUserName,
          reason: row.EditReason ?? changeReason,
        };
      }),
    };
  }

  private async loadChanges(
    executor: Executor,
    auditIds: string[],
  ): Promise<Map<string, AuditLogChange[]>> {
    const grouped = new Map<string, AuditLogChange[]>();
    if (auditIds.length === 0) return grouped;

    const result = await request(executor)
      .input('ids', sql.NVarChar(sql.MAX), JSON.stringify(auditIds))
      .query<ChangeRow>(`
        SELECT c.AuditLogId, c.FieldName, c.OldValue, c.NewValue
        FROM AuditLogChange c
        WHERE c.AuditLogId IN (SELECT CAST(value AS UNIQUEIDENTIFIER) FROM OPENJSON(@ids))
        ORDER BY c.AuditLogId, c.FieldName
      `);
    for (const row of result.recordset) {
      const list = grouped.get(row.AuditLogId) ?? [];
      list.push({ fieldName: row.FieldName, oldValue: row.OldValue, newValue: row.NewValue });
      grouped.set(row.AuditLogId, list);
    }
    return grouped;
  }
}
