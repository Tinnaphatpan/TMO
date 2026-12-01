"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertBanner } from "@/components/patterns/AlertBanner";
import { LockOpen, Trophy } from "@/components/ui/icons";
import { PageHeader } from "@/components/ui/PageHeader";
import { PageSkeleton } from "@/components/ui/Skeleton";
import { useQueueStream } from "@/hooks/use-queue-stream";
import { api, getApiErrorMessage } from "@/lib/api-client";
import { useT } from "@/lib/i18n";
import { WinnersCeremonyStage } from "./_components/WinnersCeremonyStage";
import {
  computeTopIndividualWinners,
  computeTopSchoolWinners,
  REHEARSAL_INDIVIDUAL_WINNERS,
  REHEARSAL_SCHOOL_WINNERS,
  type ScoreRowInput,
  type WinnerCategory,
} from "./_components/winner-ranking";

interface DashboardLockSummary {
  scoringLocked: boolean;
}

export default function AdminWinnersPage() {
  const t = useT();
  const [rows, setRows] = useState<ScoreRowInput[] | null>(null);
  const [scoringLocked, setScoringLocked] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [category, setCategory] = useState<WinnerCategory>("individual");
  const [isRehearsal, setIsRehearsal] = useState(false);

  const load = useCallback(async () => {
    try {
      const [scoresRes, dashRes] = await Promise.all([
        api.get<ScoreRowInput[]>("/admin/scores"),
        api.get<DashboardLockSummary>("/admin/dashboard").catch(() => ({ data: null })),
      ]);
      setRows(scoresRes.data);
      if (dashRes.data) setScoringLocked(dashRes.data.scoringLocked);
      setError(null);
    } catch (err) {
      setError(getApiErrorMessage(err, t("failed_to_load_data")));
    }
  }, [t]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get<ScoreRowInput[]>("/admin/scores"),
      api.get<DashboardLockSummary>("/admin/dashboard").catch(() => ({ data: null })),
    ])
      .then(([scoresRes, dashRes]) => {
        if (!active) return;
        setRows(scoresRes.data);
        if (dashRes.data) setScoringLocked(dashRes.data.scoringLocked);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, t("failed_to_load_data")));
      });

    return () => {
      active = false;
    };
  }, [t]);

  useQueueStream(load);

  const liveWinners = useMemo(() => {
    if (!rows) return [];
    return category === "individual"
      ? computeTopIndividualWinners(rows)
      : computeTopSchoolWinners(rows);
  }, [rows, category]);

  const activeWinners = useMemo(() => {
    if (isRehearsal) {
      return category === "individual"
        ? REHEARSAL_INDIVIDUAL_WINNERS
        : REHEARSAL_SCHOOL_WINNERS;
    }
    return liveWinners;
  }, [category, isRehearsal, liveWinners]);

  const hasLiveScores = (rows?.length ?? 0) > 0;

  return (
    <div className="space-y-5">
      <PageHeader
        icon={Trophy}
        title={t("winners_announcement")}
        subtitle={t("winners_subtitle")}
      />

      {error && <AlertBanner tone="error">{error}</AlertBanner>}

      {!isRehearsal && scoringLocked === false && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-saed-200 bg-saed-50 px-4 py-2.5 text-xs font-semibold text-saed-700"
        >
          <LockOpen className="h-4 w-4 shrink-0" aria-hidden />
          <span>{t("winners_unlocked_warning")}</span>
        </div>
      )}

      {!rows && !error ? (
        <PageSkeleton rows={5} />
      ) : (
        <WinnersCeremonyStage
          winners={activeWinners}
          category={category}
          onCategoryChange={setCategory}
          isRehearsal={isRehearsal}
          onToggleRehearsal={() => setIsRehearsal((prev) => !prev)}
          hasLiveScores={hasLiveScores}
        />
      )}
    </div>
  );
}
