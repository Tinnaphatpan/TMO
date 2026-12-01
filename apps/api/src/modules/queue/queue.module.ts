import { Module } from '@nestjs/common';
import { AuditLogModule } from '../../core/audit/audit-log.module';
import { RealtimeModule } from '../../core/realtime/realtime.module';
import { RosterModule } from '../roster/roster.module';
import { ScoresDataModule } from '../grading/scores-data.module';
import { SettingsModule } from '../grading/settings/settings.module';
import { QueueRepository } from './queue.repository';
import { MssqlQueueRepository } from './queue.repository.mssql';
import { ResetQueueRepository } from './reset-queue.repository';
import { MssqlResetQueueRepository } from './reset-queue.repository.mssql';
import { QueueController } from './queue.controller';
import { AdminQueueController } from './admin-queue.controller';
import { GetPublicQueueUseCase } from './use-cases/get-public-queue.use-case';
import { GetMyQueueUseCase } from './use-cases/get-my-queue.use-case';
import { ClaimQueueItemUseCase } from './use-cases/claim-queue-item.use-case';
import { ReleaseQueueItemUseCase } from './use-cases/release-queue-item.use-case';
import { SkipQueueItemUseCase } from './use-cases/skip-queue-item.use-case';
import { SubmitScoreUseCase } from './use-cases/submit-score.use-case';
import { ManageQueueUseCase } from './use-cases/manage-queue.use-case';
import { GenerateQueueScheduleUseCase } from './use-cases/generate-queue-schedule.use-case';
import { ResetQueueUseCase } from './use-cases/reset-queue.use-case';

@Module({
  imports: [
    RosterModule,
    ScoresDataModule,
    SettingsModule,
    AuditLogModule,
    RealtimeModule,
  ],
  controllers: [QueueController, AdminQueueController],
  providers: [
    { provide: QueueRepository, useClass: MssqlQueueRepository },
    { provide: ResetQueueRepository, useClass: MssqlResetQueueRepository },
    GetPublicQueueUseCase,
    GetMyQueueUseCase,
    ClaimQueueItemUseCase,
    ReleaseQueueItemUseCase,
    SkipQueueItemUseCase,
    SubmitScoreUseCase,
    ManageQueueUseCase,
    GenerateQueueScheduleUseCase,
    ResetQueueUseCase,
  ],
  exports: [QueueRepository, ResetQueueRepository],
})
export class QueueModule {}
