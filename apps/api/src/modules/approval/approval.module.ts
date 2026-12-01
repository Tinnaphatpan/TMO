import { Module } from '@nestjs/common';
import { AuditLogModule } from '../../core/audit/audit-log.module';
import { QueueModule } from '../queue/queue.module';
import { RosterModule } from '../roster/roster.module';
import { ScoresDataModule } from '../grading/scores-data.module';
import { ApprovalController } from './approval.controller';
import { AdminApprovalsController } from './admin-approvals.controller';
import { ApproveScoreSetUseCase } from './use-cases/approve-score-set.use-case';
import { ScoreSheetGenerator } from './score-sheet-generator';

@Module({
  imports: [QueueModule, RosterModule, ScoresDataModule, AuditLogModule],
  controllers: [ApprovalController, AdminApprovalsController],
  providers: [ApproveScoreSetUseCase, ScoreSheetGenerator],
  exports: [ScoreSheetGenerator, ApproveScoreSetUseCase],
})
export class ApprovalModule {}
