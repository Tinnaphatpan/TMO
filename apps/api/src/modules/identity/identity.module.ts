import { Module } from '@nestjs/common';
import { AuditLogModule } from '../../core/audit/audit-log.module';
import { RosterModule } from '../roster/roster.module';
import { QueueModule } from '../queue/queue.module';
import { AuthModule } from './auth/auth.module';
import { AdminUsersController } from './controllers/admin-users.controller';
import { AdminCommitteeController } from './controllers/admin-committee.controller';
import { AdminStaffController } from './controllers/admin-staff.controller';
import { AdminTeamLeadersController } from './controllers/admin-team-leaders.controller';
import { ChangeUserRoleUseCase } from './use-cases/change-user-role.use-case';
import { UploadSignatureUseCase } from './use-cases/upload-signature.use-case';
import { ManageCommitteeUseCase } from './use-cases/manage-committee.use-case';
import { ListCommitteeUseCase } from './use-cases/list-committee.use-case';
import { ManageStaffAssignmentsUseCase } from './use-cases/manage-staff.use-case';
import { ListStaffUseCase } from './use-cases/list-staff.use-case';
import { ManageTeamLeaderUseCase } from './use-cases/manage-team-leader.use-case';

@Module({
  imports: [AuthModule, RosterModule, QueueModule, AuditLogModule],
  controllers: [
    AdminUsersController,
    AdminCommitteeController,
    AdminStaffController,
    AdminTeamLeadersController,
  ],
  providers: [
    ChangeUserRoleUseCase,
    UploadSignatureUseCase,
    ManageCommitteeUseCase,
    ListCommitteeUseCase,
    ManageStaffAssignmentsUseCase,
    ListStaffUseCase,
    ManageTeamLeaderUseCase,
  ],
})
export class IdentityModule {}
