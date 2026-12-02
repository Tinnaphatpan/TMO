"use client";

import { PageSkeleton } from "@/components/ui/Skeleton";
import { useCallback, useEffect, useState } from "react";
import { api, getApiErrorMessage } from "@/lib/api-client";
import { Button } from "@/components/ui/Button";
import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FilePenLine,
  GraduationCap,
  LayoutDashboard,
  Lock,
  LockOpen,
  School,
  ShieldCheck,
} from "@/components/ui/icons";
import type { StatusCounts } from "@/lib/types";
import { useQueueStream } from "@/hooks/use-queue-stream";
import { usePublicQueue } from "@/hooks/use-public-queue";
import { ProblemStatusCards } from "@/components/domain/ProblemStatusCards";
import {
  QueueBoardTable,
  boardBanner,
  buildBoardRows,
} from "@/components/domain/QueueBoardTable";
import { StatCard as StatusCard, MiniStatCard as MiniStat } from "@/components/patterns/StatCards";

import { useT } from "@/lib/i18n";
interface StaleItem {
  id: string;
  problemNumber: number;
  schoolName: string;
  claimedAt: string | null;
}

interface DashboardResult {
  queueCounts: StatusCounts;
  schoolCount: number;
  committeeCount: number;
  studentCount: number;
  schoolsFullyScored: number;
  pendingEditRequestCount: number;
  staleItems: StaleItem[];
  scoringLocked: boolean;
}

export default function AdminDashboardPage() {
  const t = useT();
  const live = usePublicQueue();
  const rows = live ? buildBoardRows(live, t) : [];
  const [data, setData] = useState<DashboardResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);

  const load = useCallback(async () => {
    try {
      const { data } = await api.get<DashboardResult>("/admin/dashboard");
      setData(data);
    } catch (err) {
      setError(getApiErrorMessage(err, t("failed_to_load_data")));
    }
  }, []);

  // Initial fetch: setState only runs in the promise callback, not synchronously in the effect.
  useEffect(() => {
    let active = true;
    api
      .get<DashboardResult>("/admin/dashboard")
      .then(({ data }) => active && setData(data))
      .catch(
        (err) =>
          active && setError(getApiErrorMessage(err, t("failed_to_load_data"))),
      );
    return () => {
      active = false;
    };
  }, []);
  useQueueStream(load);

  async function handleToggleLock() {
    if (!data) return;
    const nextLocked = !data.scoringLocked;
    const message = nextLocked
      ? t("close_scoring_judges_will_no_longer_be_able")
      : t("re_open_scoring_confirm");
    if (!window.confirm(message)) return;

    setToggling(true);
    try {
      await api.patch("/admin/settings/lock", { locked: nextLocked });
      await load();
    } catch (err) {
      setError(getApiErrorMessage(err, t("failed_to_change_the_lock")));
    } finally {
      setToggling(false);
    }
  }

  if (error) return <p className="text-state-active-fg">{error}</p>;
  if (!data) return <PageSkeleton rows={4} />;

  return (
    <div className="theme-overview space-y-6">
      <section className="relative overflow-hidden rounded-[var(--radius-card)] bg-ink-900 p-4 text-white sm:p-8">
        <div className="relative flex flex-wrap items-start justify-between gap-3 sm:gap-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-saed-500 text-white sm:h-11 sm:w-11">
              <LayoutDashboard className="h-5 w-5" strokeWidth={2.2} aria-hidden />
            </span>
            <h2 className="min-w-0 break-words text-lg font-bold leading-tight sm:text-xl">{t("system_overview")}</h2>
          </div>
          <Button
            variant={data.scoringLocked ? "secondary" : "danger"}
            disabled={toggling}
            onClick={handleToggleLock}
            className="max-w-full whitespace-normal text-left leading-snug sm:whitespace-nowrap"
          >
            {data.scoringLocked ? (
              <LockOpen className="h-4 w-4 shrink-0" aria-hidden />
            ) : (
              <Lock className="h-4 w-4 shrink-0" aria-hidden />
            )}
            {data.scoringLocked ? t("unlock_scoring") : t("close_scoring_system_wide")}
          </Button>
        </div>

        <div className="relative mt-6 flex flex-wrap items-end justify-between gap-4 sm:mt-8">
          <p className="text-sm font-semibold text-white">{t("overall_progress")}</p>
          <p className="text-4xl font-bold leading-none tabular-nums text-saed-500 sm:text-6xl">
            {data.queueCounts.total > 0
              ? Math.round((data.queueCounts.done / data.queueCounts.total) * 100)
              : 0}
            <span className="text-2xl sm:text-3xl">%</span>
          </p>
        </div>
        <div className="relative mt-4 flex h-3 overflow-hidden rounded-full bg-black/30 ring-1 ring-white/20">
          {data.queueCounts.total > 0 && (
            <>
              <span
                className="bg-saed-500 transition-[width] duration-500"
                style={{ width: `${(data.queueCounts.done / data.queueCounts.total) * 100}%` }}
              />
              <span
                className="bg-saed-300 transition-[width] duration-500"
                style={{ width: `${(data.queueCounts.inProgress / data.queueCounts.total) * 100}%` }}
              />
            </>
          )}
        </div>
        <p className="relative mt-2 text-sm text-white/90">
          {data.queueCounts.done}/{data.queueCounts.total} · {t("of_total_queues", { total: data.queueCounts.total })}
        </p>
      </section>

      {data.pendingEditRequestCount > 0 && (
        <p role="alert" className="flex items-center gap-2 rounded-xl bg-saed-500 px-4 py-3 text-sm font-semibold text-ink-900 shadow-md">
          <FilePenLine className="h-4 w-4 shrink-0" aria-hidden />
          {t("edit_requests_pending_banner", { count: data.pendingEditRequestCount })}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <StatusCard
          icon={Clock}
          tone="waiting"
          label={t("waiting")}
          value={data.queueCounts.waiting}
          caption={t("of_total_queues", { total: data.queueCounts.total })}
        />
        <StatusCard
          icon={Activity}
          tone="progress"
          label={t("in_progress")}
          value={data.queueCounts.inProgress}
          caption={t("of_total_queues", { total: data.queueCounts.total })}
        />
        <StatusCard
          icon={CheckCircle2}
          tone="done"
          label={t("done")}
          value={data.queueCounts.done}
          caption={t("of_total_queues", { total: data.queueCounts.total })}
        />
      </div>

      <div className="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2 lg:grid-cols-5">
        <MiniStat icon={School} label={t("schools")} value={data.schoolCount} />
        <MiniStat icon={ShieldCheck} label={t("committee")} value={data.committeeCount} />
        <MiniStat icon={GraduationCap} label={t("students")} value={data.studentCount} />
        <MiniStat icon={ClipboardCheck} label={t("fully_scored")} value={data.schoolsFullyScored} />
        <MiniStat icon={FilePenLine} label={t("pending_edit_requests")} value={data.pendingEditRequestCount} />
      </div>

      <section className="space-y-3 pt-6">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-base font-bold text-ink-900">
            <span className="h-5 w-1.5 rounded-full bg-saed-500" aria-hidden />
            {t("status_per_problem")}
          </h3>
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-500">
            <span className="animate-soft-pulse h-2 w-2 rounded-full bg-green-500" />
            Live
          </span>
        </div>
        {live ? (
          <div className="queue-board">
            <ProblemStatusCards data={live} showSessionTime />
          </div>
        ) : (
          <PageSkeleton rows={3} />
        )}
      </section>

      <section className="queue-board">
        {(!live || rows.length === 0) && (
          <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-ink-900">
            <span className="h-5 w-1.5 rounded-full bg-saed-500" aria-hidden />
            {t("full_queue_table")}
          </h3>
        )}
        {!live ? (
          <PageSkeleton rows={6} />
        ) : rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-ink-500">
            {t("no_queue_schedule_yet")}
          </p>
        ) : (
          <QueueBoardTable
            rows={rows}
            problemNumbers={live.problemNumbers}
            banner={boardBanner(live.slots, t)}
            title={t("full_queue_table")}
          />
        )}
      </section>

      {data.staleItems.length > 0 && (
        <div className="card-soft border-l-4 border-l-saed-500 p-4">
          <h3 className="mb-2 font-semibold text-ink-900">
            {t("items_stuck_over_30_minutes_count", { count: data.staleItems.length })}
          </h3>
          <ul className="space-y-1 text-sm text-ink-700">
            {data.staleItems.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="min-w-0 break-words">
                  {item.schoolName} · {t("problem_n", { n: item.problemNumber })}
                </span>
                <a href="/admin/queue" className="shrink-0 text-saed-600 underline">
                  {t("go_to_queue_management")}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
