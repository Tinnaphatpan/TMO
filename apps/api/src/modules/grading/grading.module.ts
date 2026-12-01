import { Module } from '@nestjs/common';
import { AuditLogModule } from '../../core/audit/audit-log.module';
import { RealtimeModule } from '../../core/realtime/realtime.module';
import { QueueModule } from '../queue/queue.module';
import { ApprovalModule } from '../approval/approval.module';
import { ScoresDataModule } from './scores-data.module';
import { SettingsModule } from './settings/settings.module';
import { ScoreEditRequestsController } from './score-edit-requests.controller';
import { TeamLeaderScoreEditRequestsController } from './team-leader-score-edit-requests.controller';
import { AdminScoresController } from './admin-scores.controller';
import { AdminSettingsController } from './admin-settings.controller';
import { CreateScoreEditRequestUseCase } from './use-cases/create-score-edit-request.use-case';
import { ReviewScoreEditRequestUseCase } from './use-cases/review-score-edit-request.use-case';
import { AdminUpdateScoreUseCase } from './use-cases/admin-update-score.use-case';

@Module({
  imports: [
    ScoresDataModule,
    SettingsModule,
    QueueModule,
    ApprovalModule,
    AuditLogModule,
    RealtimeModule,
  ],
  controllers: [
    ScoreEditRequestsController,
    TeamLeaderScoreEditRequestsController,
    AdminScoresController,
    AdminSettingsController,
  ],
  providers: [
    CreateScoreEditRequestUseCase,
    ReviewScoreEditRequestUseCase,
    AdminUpdateScoreUseCase,
  ],
  exports: [ScoresDataModule, SettingsModule, ReviewScoreEditRequestUseCase],
})
export class GradingModule {}
