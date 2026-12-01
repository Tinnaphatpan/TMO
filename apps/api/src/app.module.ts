import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import configuration from './core/config/configuration';
import { DatabaseModule } from './core/database/database.module';
import { FileStorageModule } from './core/storage/file-storage.module';
import { IdentityModule } from './modules/identity/identity.module';
import { RosterModule } from './modules/roster/roster.module';
import { QueueModule } from './modules/queue/queue.module';
import { GradingModule } from './modules/grading/grading.module';
import { ApprovalModule } from './modules/approval/approval.module';
import { ReportingModule } from './modules/reporting/reporting.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    DatabaseModule,
    FileStorageModule,
    IdentityModule,
    RosterModule,
    QueueModule,
    GradingModule,
    ApprovalModule,
    ReportingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
