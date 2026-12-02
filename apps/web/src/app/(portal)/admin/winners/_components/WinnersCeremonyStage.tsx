"use client";

import confetti from "canvas-confetti";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { SchoolLogo } from "@/components/domain/SchoolLogo";
import {
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Play,
  RotateCcw,
  Sparkles,
} from "@/components/ui/icons";
import { useT } from "@/lib/i18n";
import { schoolColor } from "@/lib/school-theme";
import {
  MetallicSvgDefs,
  StandbyCeremonyEmblem,
  useReducedMotionPref,
  WinnerEmblem,
} from "./WinnerEmblem";
import type { PodiumRank, WinnerCategory, WinnerEntry } from "./winner-ranking";

export type CeremonyScene = "standby" | "spot3" | "spot2" | "spot1" | "podium";

const SCENE_SEQUENCE: CeremonyScene[] = ["standby", "spot3", "spot2", "spot1", "podium"];

const PEDESTAL_STYLE: Record<
  PodiumRank,
  {
    heightNormal: string;
    heightStage: string;
    bg: string;
    lip: string;
    spotlight: string;
  }
> = {
  1: {
    heightNormal: "h-36 sm:h-44",
    heightStage: "h-44 sm:h-56",
    bg: "linear-gradient(180deg, #b45309 0%, #78350f 52%, #270e02 100%)",
    lip: "linear-gradient(90deg, #f59e0b, #fffbeb, #f59e0b)",
    spotlight: "radial-gradient(circle at 28% 50%, rgba(250, 204, 21, 0.22), transparent 65%)",
  },
  2: {
    heightNormal: "h-28 sm:h-32",
    heightStage: "h-32 sm:h-40",
    bg: "linear-gradient(180deg, #334155 0%, #1e293b 55%, #0f172a 100%)",
    lip: "linear-gradient(90deg, #64748b, #f1f5f9, #64748b)",
    spotlight: "radial-gradient(circle at 28% 50%, rgba(148, 163, 184, 0.24), transparent 65%)",
  },
  3: {
    heightNormal: "h-20 sm:h-24",
    heightStage: "h-24 sm:h-32",
    bg: "linear-gradient(180deg, #7c2d12 0%, #431407 60%, #1f0802 100%)",
    lip: "linear-gradient(90deg, #c2410c, #ffedd5, #c2410c)",
    spotlight: "radial-gradient(circle at 28% 50%, rgba(251, 146, 60, 0.22), transparent 65%)",
  },
};

function fireCeremonyConfetti(kind: "bronze" | "silver" | "gold" | "podium", reduced: boolean) {
  if (reduced || typeof window === "undefined") return;
  try {
    if (kind === "gold" || kind === "podium") {
      void confetti({
        particleCount: 70,
        angle: 60,
        spread: 62,
        origin: { x: 0.08, y: 0.65 },
        colors: ["#f77100", "#fde047", "#fbbf24", "#38bdf8", "#4ade80"],
        disableForReducedMotion: true,
      });
      void confetti({
        particleCount: 70,
        angle: 120,
        spread: 62,
        origin: { x: 0.92, y: 0.65 },
        colors: ["#f77100", "#fde047", "#fbbf24", "#f472b6", "#c084fc"],
        disableForReducedMotion: true,
      });
      return;
    }

    const palette =
      kind === "silver"
        ? ["#e2e8f0", "#38bdf8", "#94a3b8", "#ffffff"]
        : ["#fdba74", "#f77100", "#fbbf24", "#fed7aa"];

    void confetti({
      particleCount: kind === "silver" ? 55 : 40,
      spread: 70,
      origin: { x: 0.5, y: 0.52 },
      colors: palette,
      disableForReducedMotion: true,
    });
  } catch {
    // Ignore canvas errors in headless/test environments (e.g. jsdom).
  }
}

function CountUpScore({
  value,
  reduced,
}: {
  value: number;
  reduced: boolean;
}) {
  const [display, setDisplay] = useState<number>(value);

  useEffect(() => {
    if (reduced || typeof window === "undefined" || typeof window.requestAnimationFrame !== "function") {
      return;
    }
    let frameId = 0;
    const duration = 650;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 3);
      setDisplay(value * eased);
      if (elapsed < 1) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [value, reduced]);

  const shown = reduced ? value : display;
  return <>{shown.toFixed(2)}</>;
}

export interface WinnersCeremonyStageProps {
  winners: WinnerEntry[];
  category: WinnerCategory;
  onCategoryChange: (cat: WinnerCategory) => void;
  isRehearsal: boolean;
  onToggleRehearsal: () => void;
  hasLiveScores: boolean;
}

export function WinnersCeremonyStage({
  winners,
  category,
  onCategoryChange,
  isRehearsal,
  onToggleRehearsal,
  hasLiveScores,
}: WinnersCeremonyStageProps) {
  const t = useT();
  const reduced = useReducedMotionPref();

  const [scene, setScene] = useState<CeremonyScene>("standby");
  const [showScore, setShowScore] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [autoProgress, setAutoProgress] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(false);

  const autoTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const progressIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const byRank = new Map<PodiumRank, WinnerEntry>();
  for (const w of winners) byRank.set(w.rank, w);

  const availableScenes = SCENE_SEQUENCE.filter((s) => {
    if (s === "spot3") return byRank.has(3);
    if (s === "spot2") return byRank.has(2);
    if (s === "spot1") return byRank.has(1);
    return true;
  });

  const stopAutoPlay = useCallback(() => {
    if (autoTimeoutRef.current) clearTimeout(autoTimeoutRef.current);
    if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
    autoTimeoutRef.current = null;
    progressIntervalRef.current = null;
    setAutoProgress(0);
    setIsAutoPlaying(false);
  }, []);

  useEffect(() => () => stopAutoPlay(), [stopAutoPlay]);

  const activateScene = useCallback(
    (next: CeremonyScene) => {
      setScene(next);
      if (next === "spot3") fireCeremonyConfetti("bronze", reduced);
      else if (next === "spot2") fireCeremonyConfetti("silver", reduced);
      else if (next === "spot1") fireCeremonyConfetti("gold", reduced);
      else if (next === "podium") fireCeremonyConfetti("podium", reduced);
    },
    [reduced],
  );

  const goManual = useCallback(
    (next: CeremonyScene) => {
      stopAutoPlay();
      activateScene(next);
    },
    [stopAutoPlay, activateScene],
  );

  const startAutoPlay = useCallback(() => {
    stopAutoPlay();
    const showSteps = availableScenes
      .filter((s) => s !== "standby")
      .map((s) => ({
        scene: s,
        dur: s === "podium" ? 0 : s === "spot1" ? 3000 : 2500,
      }));
    if (showSteps.length === 0) return;

    setIsAutoPlaying(true);
    let idx = 0;

    const runStep = () => {
      const current = showSteps[idx];
      activateScene(current.scene);
      if (current.dur > 0) {
        const started = Date.now();
        if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
        progressIntervalRef.current = setInterval(() => {
          const pct = Math.min(100, ((Date.now() - started) / current.dur) * 100);
          setAutoProgress(pct);
        }, 50);

        autoTimeoutRef.current = setTimeout(() => {
          if (progressIntervalRef.current) clearInterval(progressIntervalRef.current);
          setAutoProgress(0);
          idx += 1;
          if (idx < showSteps.length) {
            runStep();
          } else {
            setIsAutoPlaying(false);
          }
        }, current.dur);
      } else {
        setIsAutoPlaying(false);
      }
    };

    runStep();
  }, [availableScenes, activateScene, stopAutoPlay]);

  const toggleFullscreen = useCallback(async () => {
    const nextState = !isFullscreen;
    setIsFullscreen(nextState);
    if (typeof document === "undefined") return;
    try {
      if (nextState && !document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      } else if (!nextState && document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // CSS fixed overlay fallback still works if browser blocks Fullscreen API.
    }
  }, [isFullscreen]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isFullscreen) {
        setIsFullscreen(false);
        return;
      }
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "BUTTON" ||
          target.tagName === "INPUT" ||
          target.tagName === "SELECT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "A")
      ) {
        return;
      }
      if (e.key === "ArrowRight" || e.key === " ") {
        e.preventDefault();
        const curIdx = availableScenes.indexOf(scene);
        const nextIdx = Math.min(availableScenes.length - 1, curIdx + 1);
        if (nextIdx !== curIdx) goManual(availableScenes[nextIdx]);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        const curIdx = availableScenes.indexOf(scene);
        const prevIdx = Math.max(0, curIdx - 1);
        if (prevIdx !== curIdx) goManual(availableScenes[prevIdx]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [availableScenes, goManual, isFullscreen, scene]);

  const firstSpotlightScene = availableScenes.find((s) => s !== "standby") ?? "podium";

  const getNextSceneForRank = (rank: PodiumRank): { scene: CeremonyScene; label: string } => {
    if (rank === 3) {
      if (byRank.has(2)) return { scene: "spot2", label: t("winners_next_to_rank2") };
      if (byRank.has(1)) return { scene: "spot1", label: t("winners_next_to_rank1") };
      return { scene: "podium", label: t("winners_next_to_podium") };
    }
    if (rank === 2) {
      if (byRank.has(1)) return { scene: "spot1", label: t("winners_next_to_rank1") };
      return { scene: "podium", label: t("winners_next_to_podium") };
    }
    return { scene: "podium", label: t("winners_next_to_podium") };
  };

  const badgeText = (rank: PodiumRank) =>
    rank === 1
      ? t("winners_badge_rank1")
      : rank === 2
        ? t("winners_badge_rank2")
        : t("winners_badge_rank3");

  const shortBadgeText = (rank: PodiumRank) =>
    rank === 1
      ? t("winners_short_rank1")
      : rank === 2
        ? t("winners_short_rank2")
        : t("winners_short_rank3");

  const spotlightRank: PodiumRank | null =
    scene === "spot3" ? 3 : scene === "spot2" ? 2 : scene === "spot1" ? 1 : null;
  const activeWinner = spotlightRank ? byRank.get(spotlightRank) ?? null : null;

  // Podium order: Left = 2nd, Center = 1st, Right = 3rd
  const podiumColumns = ([2, 1, 3] as PodiumRank[])
    .map((r) => byRank.get(r))
    .filter((w): w is WinnerEntry => Boolean(w));

  return (
    <div
      className={
        isFullscreen
          ? "fixed inset-0 z-[var(--z-modal)] flex flex-col bg-background p-4 sm:p-6 overflow-y-auto"
          : "space-y-4"
      }
    >
      <MetallicSvgDefs />

      {/* Top Presenter Control Toolbar */}
      <div className="card-soft flex flex-wrap items-center justify-between gap-2.5 p-3">
        {/* Category + Live/Rehearsal Toggles */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => {
              stopAutoPlay();
              onCategoryChange("individual");
              setScene("standby");
            }}
            className={`rounded-full px-3 py-1.5 font-semibold transition ${
              category === "individual"
                ? "bg-saed-500 text-white shadow-xs"
                : "bg-surface-sunken text-ink-700 hover:bg-saed-50"
            }`}
          >
            {t("winners_cat_individual")}
          </button>
          <button
            type="button"
            onClick={() => {
              stopAutoPlay();
              onCategoryChange("school");
              setScene("standby");
            }}
            className={`rounded-full px-3 py-1.5 font-semibold transition ${
              category === "school"
                ? "bg-saed-500 text-white shadow-xs"
                : "bg-surface-sunken text-ink-700 hover:bg-saed-50"
            }`}
          >
            {t("winners_cat_school")}
          </button>

          <span className="mx-1 h-4 w-px bg-line" aria-hidden="true" />

          <button
            type="button"
            onClick={() => {
              stopAutoPlay();
              onToggleRehearsal();
              setScene("standby");
            }}
            disabled={!hasLiveScores && isRehearsal}
            className={`rounded-full px-3 py-1.5 font-semibold transition ${
              isRehearsal
                ? "bg-amber-100 text-amber-900 ring-1 ring-amber-400"
                : "bg-state-done-bg text-state-done-fg"
            } disabled:opacity-75`}
          >
            {isRehearsal ? t("winners_mode_rehearsal") : t("winners_mode_live")}
          </button>
        </div>

        {/* Scene Stepper Pills */}
        <div className="flex flex-wrap items-center gap-1 text-xs" role="tablist" aria-label={t("winners_announcement")}>
          {availableScenes.map((s) => {
            const label =
              s === "standby"
                ? t("winners_step_standby")
                : s === "spot3"
                  ? t("winners_step_spot3")
                  : s === "spot2"
                    ? t("winners_step_spot2")
                    : s === "spot1"
                      ? t("winners_step_spot1")
                      : t("winners_step_podium");
            const active = scene === s;
            return (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => goManual(s)}
                className={`rounded-full px-2.5 py-1.5 font-semibold transition ${
                  active
                    ? "bg-ink-900 text-white"
                    : "bg-surface text-ink-500 ring-1 ring-line hover:text-ink-900"
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Utility Buttons (Score Toggle, Auto-Play, Stage Fullscreen) */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <button
            type="button"
            onClick={() => setShowScore((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-full bg-surface px-3 py-1.5 font-medium text-ink-700 ring-1 ring-line transition hover:border-saed-400 hover:text-ink-900"
          >
            {showScore ? <Eye className="h-3.5 w-3.5" aria-hidden /> : <EyeOff className="h-3.5 w-3.5" aria-hidden />}
            {showScore ? t("winners_score_visible") : t("winners_score_hidden")}
          </button>

          <button
            type="button"
            onClick={startAutoPlay}
            disabled={winners.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full bg-saed-500 px-3 py-1.5 font-semibold text-white shadow-xs transition hover:bg-saed-600 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" aria-hidden />
            {t("winners_auto_show")}
          </button>

          <button
            type="button"
            onClick={toggleFullscreen}
            className="inline-flex items-center gap-1.5 rounded-full bg-ink-900 px-3 py-1.5 font-semibold text-white transition hover:opacity-90"
          >
            {isFullscreen ? (
              <Minimize2 className="h-3.5 w-3.5" aria-hidden />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" aria-hidden />
            )}
            {isFullscreen ? t("winners_exit_fullscreen") : t("winners_stage_fullscreen")}
          </button>
        </div>
      </div>

      {isRehearsal && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs font-semibold text-amber-900"
        >
          <span>{t("winners_rehearsal_banner")}</span>
          {hasLiveScores && (
            <button
              type="button"
              onClick={onToggleRehearsal}
              className="underline hover:text-amber-700"
            >
              {t("winners_mode_live")}
            </button>
          )}
        </div>
      )}

      {/* Main 16:9 Stage Viewport */}
      <LayoutGroup>
        <div
          className={`card-soft relative flex w-full flex-col justify-center overflow-hidden border border-line bg-surface ${
            isFullscreen ? "min-h-[520px] flex-1" : "min-h-[460px] sm:min-h-[500px]"
          }`}
        >
          {/* Auto-play top progress indicator */}
          {isAutoPlaying && (
            <div className="absolute inset-x-0 top-0 z-30 h-1 bg-line/40">
              <div
                className="h-full bg-saed-500 transition-[width] duration-75"
                style={{ width: `${autoProgress}%` }}
              />
            </div>
          )}

          {/* Subtle Decorative Ambient Backdrop */}
          <div
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              background:
                "radial-gradient(48rem 26rem at 50% 0%, rgba(247, 113, 0, 0.10), transparent 70%)",
            }}
          />

          <AnimatePresence mode="wait">
            {/* SCENE: STANDBY */}
            {scene === "standby" && (
              <motion.div
                key="scene-standby"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 mx-auto flex max-w-2xl flex-col items-center px-4 py-8 text-center sm:px-6 sm:py-10"
              >
                <StandbyCeremonyEmblem />
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-saed-50 px-3.5 py-1 text-xs font-bold text-saed-600 ring-1 ring-saed-200">
                  <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden />
                  <span className="break-words">{t("winners_standby_kicker")}</span>
                </span>
                <h2 className="mt-3 break-words text-xl font-extrabold tracking-tight text-ink-900 sm:text-3xl">
                  {t("winners_standby_title")}
                </h2>
                {winners.length > 0 ? (
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => goManual(firstSpotlightScene)}
                      className="btn-crimson inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow-md"
                    >
                      <Sparkles className="h-4 w-4" aria-hidden />
                      {t("winners_start_reveal")}
                    </button>
                  </div>
                ) : (
                  <div className="mt-5 space-y-3">
                    <p className="text-sm text-ink-500">{t("winners_no_scores_yet")}</p>
                    <button
                      type="button"
                      onClick={onToggleRehearsal}
                      className="rounded-full bg-saed-500 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-saed-600"
                    >
                      {t("winners_try_rehearsal")}
                    </button>
                  </div>
                )}
              </motion.div>
            )}

            {/* SCENE: FULL-SCREEN SINGLE WINNER SPOTLIGHT (RANK 3 -> 2 -> 1) */}
            {activeWinner && spotlightRank && (
              <motion.div
                key={`scene-spot-${activeWinner.id}`}
                initial={{ opacity: 0, scale: 0.9, y: 18 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: -12 }}
                transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
                className="relative z-10 flex h-full w-full items-center justify-center px-4 py-6 sm:px-12 sm:py-8"
                style={{ background: PEDESTAL_STYLE[spotlightRank].spotlight }}
              >
                <motion.div
                  layoutId={`winner-card-${activeWinner.id}`}
                  className="grid w-full max-w-4xl grid-cols-1 items-center gap-6 md:grid-cols-12 md:gap-8"
                >
                  {/* Left: Giant Lottie + 3D Metallic Medallion */}
                  <div className="flex flex-col items-center justify-center md:col-span-5">
                    <WinnerEmblem rank={spotlightRank} variant="hero" />
                  </div>

                  {/* Right: Clean Ceremonial Winner Identity (NO per-problem scores!) */}
                  <div className="min-w-0 space-y-4 text-center md:col-span-7 md:text-left">
                    <div
                      className="inline-flex max-w-full items-center gap-2 rounded-full px-3.5 py-1 text-xs font-bold sm:text-sm"
                      style={{
                        backgroundColor: `color-mix(in srgb, ${schoolColor(activeWinner.schoolCode)} 14%, #ffffff)`,
                        color: schoolColor(activeWinner.schoolCode),
                        border: `1px solid color-mix(in srgb, ${schoolColor(activeWinner.schoolCode)} 32%, transparent)`,
                      }}
                    >
                      <span className="break-words">{badgeText(spotlightRank)}</span>
                    </div>

                    <div className="space-y-2">
                      <h2
                        className="break-words font-extrabold leading-tight text-ink-900"
                        style={{ fontSize: "clamp(1.35rem, 3.4vw, 2.75rem)" }}
                      >
                        {activeWinner.name}
                      </h2>

                      <div className="flex flex-wrap items-center justify-center gap-2 md:justify-start sm:gap-2.5">
                        <SchoolLogo code={activeWinner.schoolCode} size={32} className="shrink-0" />
                        <span
                          className="rounded-md px-2.5 py-0.5 font-mono text-xs font-bold text-white"
                          style={{ backgroundColor: schoolColor(activeWinner.schoolCode) }}
                        >
                          {activeWinner.code}
                        </span>
                        <span className="break-words text-sm font-semibold text-ink-700 sm:text-base">
                          {activeWinner.schoolName}
                        </span>
                      </div>
                    </div>

                    {showScore && (
                      <div className="flex flex-wrap items-baseline justify-center gap-x-3 gap-y-1 border-t border-line pt-3.5 md:justify-start">
                        <span className="text-xs font-semibold text-ink-500 sm:text-sm">
                          {t("winners_net_total_score")}
                        </span>
                        <span
                          className="font-mono font-black tabular-nums text-saed-500"
                          style={{ fontSize: "clamp(1.65rem, 3.6vw, 2.85rem)" }}
                          data-testid="spotlight-total-score"
                        >
                          <CountUpScore value={activeWinner.totalScore} reduced={reduced} />
                        </span>
                        <span className="font-mono text-xs text-ink-500 sm:text-sm">
                          {t("winners_out_of_points", { max: activeWinner.maxScore })}
                        </span>
                      </div>
                    )}

                    <div className="pt-2">
                      {(() => {
                        const next = getNextSceneForRank(spotlightRank);
                        return (
                          <button
                            type="button"
                            onClick={() => goManual(next.scene)}
                            className="btn-crimson inline-flex max-w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-center text-xs font-bold leading-snug text-white shadow-sm sm:px-6 sm:text-sm"
                          >
                            {next.label}
                          </button>
                        );
                      })()}
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            )}

            {/* SCENE: ASSEMBLED 3-STEP PODIUM (2 - 1 - 3) */}
            {scene === "podium" && (
              <motion.div
                key="scene-podium"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3 }}
                className="relative z-10 flex h-full w-full flex-col justify-end px-3 pt-6 pb-4 sm:px-8 sm:pt-8 sm:pb-0"
              >
                <div
                  className={`mx-auto grid w-full max-w-5xl items-end gap-3 sm:gap-5 ${
                    podiumColumns.length === 1
                      ? "max-w-sm grid-cols-1"
                      : podiumColumns.length === 2
                        ? "max-w-2xl grid-cols-1 sm:grid-cols-2"
                        : "grid-cols-1 sm:grid-cols-3"
                  }`}
                >
                  {podiumColumns.map((w) => {
                    const isChamp = w.rank === 1;
                    const ped = PEDESTAL_STYLE[w.rank];
                    const accent = schoolColor(w.schoolCode);
                    const staggerDelay = w.rank === 3 ? 0.05 : w.rank === 2 ? 0.18 : 0.32;
                    const spotTarget: CeremonyScene =
                      w.rank === 1 ? "spot1" : w.rank === 2 ? "spot2" : "spot3";
                    const mobileOrder =
                      w.rank === 1
                        ? "order-1 sm:order-none"
                        : w.rank === 2
                          ? "order-2 sm:order-none"
                          : "order-3 sm:order-none";

                    return (
                      <motion.div
                        key={w.id}
                        layoutId={`winner-card-${w.id}`}
                        initial={{ opacity: 0, y: 40 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: 0.52,
                          delay: staggerDelay,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        onClick={() => goManual(spotTarget)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e: React.KeyboardEvent<HTMLDivElement>) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            goManual(spotTarget);
                          }
                        }}
                        className={`group flex min-w-0 cursor-pointer flex-col items-center focus:outline-none ${mobileOrder}`}
                      >
                        {/* Docked Winner Card */}
                        <div
                          className={`w-full rounded-2xl bg-surface p-3 text-center shadow-sm transition group-hover:-translate-y-1 group-hover:border-saed-400 sm:p-4 ${
                            isChamp
                              ? "border-2 border-amber-400 ring-4 ring-amber-400/15"
                              : "border border-line"
                          }`}
                        >
                          <div className="mb-1.5 flex items-center justify-center gap-1.5">
                            <SchoolLogo code={w.schoolCode} size={24} />
                            <span
                              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold"
                              style={{
                                backgroundColor: `color-mix(in srgb, ${accent} 15%, #ffffff)`,
                                color: accent,
                              }}
                            >
                              {shortBadgeText(w.rank)}
                            </span>
                          </div>

                          <div
                            className="truncate text-sm font-extrabold text-ink-900 sm:text-base"
                            title={w.name}
                          >
                            {w.name}
                          </div>

                          <div className="mt-0.5 truncate text-xs text-ink-500">
                            {w.code} • {w.schoolName}
                          </div>

                          {showScore && (
                            <div className="mt-2 flex items-baseline justify-center gap-1 border-t border-line pt-2">
                              <span className="font-mono text-base font-black tabular-nums text-saed-500 sm:text-lg">
                                {w.totalScore.toFixed(2)}
                              </span>
                              <span className="font-mono text-xs text-ink-500">
                                / {w.maxScore}
                              </span>
                            </div>
                          )}
                        </div>

                        {/* 3D Sculpted Metallic Pedestal with Lottie Halo */}
                        <div
                          className={`relative mt-2.5 flex w-full items-center justify-center overflow-hidden rounded-t-2xl ${
                            isFullscreen ? ped.heightStage : ped.heightNormal
                          }`}
                          style={{ background: ped.bg }}
                        >
                          <div
                            className="absolute inset-x-0 top-0 h-1.5"
                            style={{ background: ped.lip }}
                          />
                          <WinnerEmblem rank={w.rank} variant="pedestal" />
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </LayoutGroup>

      {/* Bottom Presenter Footer */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-ink-500">
        <span>{t("winners_podium_click_hint")}</span>
        {scene === "podium" && (
          <button
            type="button"
            onClick={() => goManual("spot3")}
            className="inline-flex items-center gap-1 font-semibold text-saed-600 hover:underline"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden />
            {t("winners_replay_from_start")}
          </button>
        )}
      </div>
    </div>
  );
}
