import { Controller, Get, Query, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { AUDIT_CATEGORIES, AuditCategory, ROLES, Role } from '@tmo/contracts';
import { AuthGuard } from '../../../core/security/guards/auth.guard';
import { RolesGuard } from '../../../core/security/guards/roles.guard';
import { Roles } from '../../../core/security/decorators/roles.decorator';
import { AuditLogPageQuery, AuditLogRepository } from '../../../core/audit/audit-log.repository';
import { toCsv } from '../../../core/http/csv';

const EXPORT_HEADER = [
  'เวลา',
  'ผู้กระทำ',
  'username',
  'บทบาท',
  'หมวดหมู่',
  'ระดับความสำคัญ',
  'เหตุการณ์',
  'ประเภทข้อมูล',
  'ศูนย์สอบ',
  'ข้อที่',
  'นักเรียน',
  'เป้าหมายอื่น',
  'การเปลี่ยนแปลง',
  'เหตุผล',
];

function parseQuery(params: {
  limit?: string;
  offset?: string;
  action?: string;
  category?: string;
  actor?: string;
  role?: string;
  sensitive?: string;
  q?: string;
}): AuditLogPageQuery {
  const toInt = (v: string | undefined, fallback: number) => {
    const n = Number.parseInt(v ?? '', 10);
    return Number.isFinite(n) && n >= 0 ? n : fallback;
  };
  const category = AUDIT_CATEGORIES.includes(params.category as AuditCategory)
    ? (params.category as AuditCategory)
    : undefined;
  const role = ROLES.includes(params.role as Role) ? (params.role as Role) : undefined;
  return {
    limit: Math.min(Math.max(toInt(params.limit, 50), 1), 200),
    offset: toInt(params.offset, 0),
    action: params.action || undefined,
    category,
    actor: params.actor || undefined,
    role,
    onlySensitive: params.sensitive === 'true' || params.sensitive === '1',
    search: params.q || undefined,
  };
}

@Controller('admin/audit-log')
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN')
export class AdminAuditLogController {
  constructor(private readonly auditLogRepository: AuditLogRepository) {}

  @Get()
  list(
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @Query('action') action?: string,
    @Query('category') category?: string,
    @Query('actor') actor?: string,
    @Query('role') role?: string,
    @Query('sensitive') sensitive?: string,
    @Query('q') q?: string,
  ) {
    return this.auditLogRepository.findPage(
      parseQuery({ limit, offset, action, category, actor, role, sensitive, q }),
    );
  }

  @Get('export')
  async exportCsv(
    @Res() res: Response,
    @Query('action') action?: string,
    @Query('category') category?: string,
    @Query('actor') actor?: string,
    @Query('role') role?: string,
    @Query('sensitive') sensitive?: string,
    @Query('q') q?: string,
  ) {
    const page = await this.auditLogRepository.findPage({
      ...parseQuery({ action, category, actor, role, sensitive, q }),
      limit: 5000,
      offset: 0,
    });
    const rows = page.items.map((item) => [
      item.createdAt.toISOString(),
      item.performedByDisplayName,
      item.performedByUsername,
      item.performedByRole,
      item.category,
      item.severity,
      item.action,
      item.entityType,
      item.schoolName ?? '',
      item.problemNumber !== null ? String(item.problemNumber) : '',
      item.studentName ? `${item.studentCode ? `${item.studentCode} ` : ''}${item.studentName}` : '',
      item.targetUserName ?? '',
      item.changes
        .map((c) => `${c.fieldName}: ${c.oldValue ?? '-'} -> ${c.newValue ?? '-'}`)
        .join('; '),
      item.reason ?? '',
    ]);
    const today = new Date().toISOString().slice(0, 10);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="tmo-audit-log-${today}.csv"`);
    res.send(toCsv([EXPORT_HEADER, ...rows]));
  }
}
