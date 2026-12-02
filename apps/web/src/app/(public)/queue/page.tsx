"use client";

import { PageSkeleton } from "@/components/ui/Skeleton";
import Link from "next/link";
import { LocaleSwitcher, useT } from "@/lib/i18n";
import { usePublicQueue } from "@/hooks/use-public-queue";
import { ProblemStatusCards } from "@/components/domain/ProblemStatusCards";
import {
  QueueBoardTable,
  boardBanner,
  buildBoardRows,
} from "@/components/domain/QueueBoardTable";

export default function PublicQueuePage() {
  const t = useT();
  const data = usePublicQueue();
  const rows = data ? buildBoardRows(data, t) : [];

  return (
    <div className="queue-board min-h-screen bg-[var(--qb-page)]">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 bg-white px-3 py-3 shadow-[0_10px_20px_-10px_rgba(247,113,0,0.35)] sm:px-4 sm:py-4">
        <div className="justify-self-start">
          <LocaleSwitcher />
        </div>
        <h1 className="text-center text-[15px] font-bold leading-tight text-ink-900 sm:text-[17px]">
          TMO Dashboard
        </h1>
        <Link
          href="/login"
          className="justify-self-end whitespace-nowrap text-xs font-medium text-[var(--qb-banner-fg)] underline sm:text-sm"
        >
          {t("sign_in")}
        </Link>
      </header>

      <main className="mx-auto max-w-5xl space-y-3 px-2.5 py-3 sm:space-y-4 sm:p-4">
        {data && (
          <section>
            <h2 className="mb-3 px-1 text-xl font-bold text-ink-900">
              {t("status_of_each_problem")}
            </h2>
            <ProblemStatusCards data={data} showSessionTime />
          </section>
        )}

        <section>
          {(!data || rows.length === 0) && (
          <div className="mb-4 flex items-center gap-3">
            <span
              aria-hidden="true"
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#ff8d47] to-[#f77100] text-white shadow-[0_8px_16px_-6px_rgba(247,113,0,0.6)]"
            >
              <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <rect x="3.5" y="5" width="17" height="15" rx="3" />
                <path d="M3.5 10h17M8 3v4M16 3v4" />
              </svg>
            </span>
            <h2 className="text-2xl font-bold text-ink-900">
              {t("full_queue_table")}
            </h2>
          </div>
          )}

          {!data ? (
            <PageSkeleton rows={8} />
          ) : rows.length === 0 ? (
            <p className="py-8 text-center text-ink-500">
              {t("no_queue_schedule_yet")}
            </p>
          ) : (
            <QueueBoardTable
              rows={rows}
              problemNumbers={data.problemNumbers}
              banner={boardBanner(data.slots, t)}
              updatedAt={data.updatedAt}
              title={t("full_queue_table")}
            />
          )}

          {data && (
            <p className="mt-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-2xl bg-white/80 px-4 py-2.5 text-sm text-ink-500 sm:rounded-full sm:py-2">
              <span>
                {t("w_waiting_p_in_progress_d_done_of_t", {
                  w: data.counts.waiting,
                  p: data.counts.inProgress,
                  d: data.counts.done,
                  t: data.counts.total,
                })}
              </span>
              {/* File download, not a page — next/link's client-side nav doesn't apply. */}
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a
                href="/api/bff/schedule/export"
                className="font-medium text-[var(--qb-banner-fg)] underline"
              >
                {t("download_schedule_csv")}
              </a>
            </p>
          )}
        </section>
      </main>
    </div>
  );
}
