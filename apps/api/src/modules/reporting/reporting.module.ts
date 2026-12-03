import { Module } from '@nestjs/common';
import { AuditLogModule } from '../../core/audit/audit-log.module';
import { RosterModule } from '../roster/roster.module';
import { QueueModule } from '../queue/queue.module';
import { GradingModule } from '../grading/grading.module';
import { ScoreboardController } from './scoreboard/scoreboard.controller';
import { GetScoreboardUseCase } from './scoreboard/get-scoreboard.use-case';
import { ScheduleController } from './schedule/schedule.controller';
import { GetScheduleExportUseCase } from './schedule/get-schedule-export.use-case';
import { TeamLeaderReportController } from './team-leader/team-leader-report.controller';
import { GetTeamLeaderReportUseCase } from './team-leader/get-team-leader-report.use-case';
import { AdminDashboardController } from './admin/admin-dashboard.controller';
import { GetDashboardUseCase } from './admin/use-cases/get-dashboard.use-case';
import { AdminPermissionsController } from './admin/admin-permissions.controller';
import { GetPermissionMatrixUseCase } from './admin/use-cases/get-permission-matrix.use-case';
import { AdminMemberPermissionsController } from './admin/admin-member-permissions.controller';
import { GetMemberPermissionsUseCase } from './admin/use-cases/get-member-permissions.use-case';
import { CreateMemberUserUseCase } from './admin/use-cases/create-member-user.use-case';
import { UpdateMemberPermissionsUseCase } from './admin/use-cases/update-member-permissions.use-case';
import { AdminAuditLogController } from './admin/admin-audit-log.controller';

@Module({
  imports: [RosterModule, QueueModule, GradingModule, AuditLogModule],
  controllers: [
    ScoreboardController,
    ScheduleController,
    TeamLeaderReportController,
    AdminDashboardController,
    AdminPermissionsController,
    AdminMemberPermissionsController,
    AdminAuditLogController,
  ],
  providers: [
    GetScoreboardUseCase,
    GetScheduleExportUseCase,
    GetTeamLeaderReportUseCase,
    GetDashboardUseCase,
    GetPermissionMatrixUseCase,
    GetMemberPermissionsUseCase,
    CreateMemberUserUseCase,
    UpdateMemberPermissionsUseCase,
  ],
})
export class ReportingModule {}
