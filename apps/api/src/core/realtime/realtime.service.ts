import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import * as sql from 'mssql';
import { Observable, Subject } from 'rxjs';
import { DB_POOL } from '../database/database.tokens';

/**
 * Realtime change bus for SSE clients (`/queue/stream`):
 *   1. In-process writes call `notifyChange()` immediately (sub-millisecond).
 *   2. Subscriber-aware background poll (1s) runs ONLY while >= 1 SSE client is
 *      connected, allowing Azure SQL Serverless to auto-pause when idle.
 *   3. Uses SQL Server `ROWVERSION` (migration 006) — collision-free and far
 *      cheaper than `CHECKSUM_AGG(BINARY_CHECKSUM(*))`, with automatic fallback
 *      if migration 006 has not been applied yet.
 */
@Injectable()
export class RealtimeService implements OnModuleDestroy {
  private readonly changes$ = new Subject<void>();
  private lastFingerprint: string | null = null;
  private pollHandle: NodeJS.Timeout | null = null;
  private activeSubscribers = 0;

  constructor(@Inject(DB_POOL) private readonly pool: sql.ConnectionPool) {}

  onModuleDestroy(): void {
    this.stopPolling();
  }

  notifyChange(): void {
    this.changes$.next();
  }

  get stream(): Observable<void> {
    return new Observable<void>((subscriber) => {
      this.activeSubscribers += 1;
      this.ensurePolling();
      const sub = this.changes$.subscribe(subscriber);
      return () => {
        sub.unsubscribe();
        this.activeSubscribers = Math.max(0, this.activeSubscribers - 1);
        if (this.activeSubscribers === 0) {
          this.stopPolling();
        }
      };
    });
  }

  private ensurePolling(): void {
    if (this.pollHandle) return;
    this.pollHandle = setInterval(() => {
      void this.pollForExternalChanges();
    }, 1000);
  }

  private stopPolling(): void {
    if (this.pollHandle) {
      clearInterval(this.pollHandle);
      this.pollHandle = null;
      this.lastFingerprint = null;
    }
  }

  private async pollForExternalChanges(): Promise<void> {
    try {
      const fingerprint = await this.computeFingerprint();
      if (this.lastFingerprint !== null && fingerprint !== this.lastFingerprint) {
        this.notifyChange();
      }
      this.lastFingerprint = fingerprint;
    } catch {
      // Transient DB hiccup — skip tick and retry next interval.
    }
  }

  private async computeFingerprint(): Promise<string> {
    const result = await this.pool.request().query<{
      QueueCount: number;
      ScoreCount: number;
      DbRowVer: Buffer | null;
      LatestScoreUpdate: Date | null;
      LatestQueueChange: Date | null;
    }>(`
      SELECT
        (SELECT COUNT(*) FROM dbo.QueueItem) AS QueueCount,
        (SELECT COUNT(*) FROM dbo.Score) AS ScoreCount,
        @@DBTS AS DbRowVer,
        (SELECT MAX(UpdatedAt) FROM dbo.Score) AS LatestScoreUpdate,
        (SELECT MAX(COALESCE(ApprovedAt, CompletedAt, ClaimedAt)) FROM dbo.QueueItem) AS LatestQueueChange
    `);
    const row = result.recordset[0];
    if (!row) return 'empty';
    const verHex = row.DbRowVer ? Buffer.from(row.DbRowVer).toString('hex') : '0';
    const su = row.LatestScoreUpdate ? row.LatestScoreUpdate.getTime() : 0;
    const qc = row.LatestQueueChange ? row.LatestQueueChange.getTime() : 0;
    return `${row.QueueCount}:${row.ScoreCount}:${verHex}:${su}:${qc}`;
  }
}
