"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import rank1Animation from "../../../../../../public/lottie/rank-1.json";
import rank2Animation from "../../../../../../public/lottie/rank-2.json";
import rank3Animation from "../../../../../../public/lottie/rank-3.json";
import standbyAnimation from "../../../../../../public/lottie/stage-standby.json";
import type { PodiumRank } from "./winner-ranking";

const LottiePlayer = dynamic(
  () => import("lottie-react").then((mod) => mod.LottieSvg),
  { ssr: false },
);

const RANK_LOTTIE: Record<PodiumRank, object> = {
  1: rank1Animation,
  2: rank2Animation,
  3: rank3Animation,
};

const RANK_METAL: Record<PodiumRank, "gold" | "silver" | "bronze"> = {
  1: "gold",
  2: "silver",
  3: "bronze",
};

const RANK_ORDINAL: Record<PodiumRank, string> = {
  1: "1ST PLACE",
  2: "2ND PLACE",
  3: "3RD PLACE",
};

function subscribeReducedMotion(callback: () => void): () => void {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return () => {};
  }
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener?.("change", callback);
  return () => mq.removeEventListener?.("change", callback);
}

function getReducedMotionSnapshot(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function useReducedMotionPref(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  );
}

/** Shared SVG metallic gradients mounted once inside the ceremony stage. */
export function MetallicSvgDefs() {
  return (
    <svg width="0" height="0" className="pointer-events-none absolute" aria-hidden="true">
      <defs>
        <linearGradient id="tmo-metal-gold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="32%" stopColor="#fde047" />
          <stop offset="68%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id="tmo-metal-silver" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="38%" stopColor="#e2e8f0" />
          <stop offset="72%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient id="tmo-metal-bronze" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffedd5" />
          <stop offset="36%" stopColor="#fdba74" />
          <stop offset="70%" stopColor="#ea580c" />
          <stop offset="100%" stopColor="#7c2d12" />
        </linearGradient>
        <filter id="tmo-drop-3d" x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="3" stdDeviation="2.5" floodColor="#020617" floodOpacity="0.45" />
        </filter>
      </defs>
    </svg>
  );
}

export function StandbyCeremonyEmblem() {
  const reduced = useReducedMotionPref();

  return (
    <div className="relative mx-auto flex h-40 w-40 items-center justify-center sm:h-48 sm:w-48">
      <div className="pointer-events-none absolute inset-0" data-testid="lottie-standby">
        <LottiePlayer
          src={standbyAnimation}
          loop={!reduced}
          autoplay={!reduced}
          className="h-full w-full"
        />
      </div>
      <svg viewBox="0 0 120 120" className="relative z-10 h-28 w-28 overflow-visible" aria-hidden="true">
        <g filter="url(#tmo-drop-3d)">
          <circle
            cx="60"
            cy="60"
            r="40"
            fill="#0f172a"
            stroke="url(#tmo-metal-gold)"
            strokeWidth="2.8"
          />
          <path d="M48 33 L54 26 L60 32 L66 26 L72 33 Z" fill="url(#tmo-metal-gold)" />
          <path
            d="M42 37 H78 V51 C78 63 70 70 60 70 C50 70 42 63 42 51 Z"
            fill="url(#tmo-metal-gold)"
          />
          <path
            d="M42 42 H35 C34 50 38 55 44 56"
            fill="none"
            stroke="url(#tmo-metal-gold)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M78 42 H85 C86 50 82 55 76 56"
            fill="none"
            stroke="url(#tmo-metal-gold)"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <rect x="56" y="70" width="8" height="8" rx="1.5" fill="url(#tmo-metal-gold)" />
          <rect x="46" y="78" width="28" height="6" rx="3" fill="url(#tmo-metal-gold)" />
          <polygon
            points="60,42 62.3,47 67.8,47.6 63.8,51.2 64.9,56.5 60,53.8 55.1,56.5 56.2,51.2 52.2,47.6 57.7,47"
            fill="#0f172a"
          />
        </g>
      </svg>
    </div>
  );
}

export function WinnerEmblem({
  rank,
  variant,
}: {
  rank: PodiumRank;
  variant: "hero" | "pedestal";
}) {
  const reduced = useReducedMotionPref();
  const metal = RANK_METAL[rank];
  const ordinal = RANK_ORDINAL[rank];
  const animationSrc = RANK_LOTTIE[rank];

  if (variant === "pedestal") {
    const sizeCls =
      rank === 1
        ? "h-24 w-24 sm:h-28 sm:w-28"
        : rank === 2
          ? "h-20 w-20 sm:h-24 sm:w-24"
          : "h-16 w-16 sm:h-20 sm:w-20";
    return (
      <div className={`relative mx-auto flex items-center justify-center ${sizeCls}`}>
        <div className="pointer-events-none absolute inset-0" data-testid={`lottie-pedestal-${rank}`}>
          <LottiePlayer
            src={animationSrc}
            loop={!reduced}
            autoplay={!reduced}
            className="h-full w-full"
          />
        </div>
        <svg viewBox="0 0 90 90" className="relative z-10 h-4/5 w-4/5 overflow-visible" aria-hidden="true">
          <circle
            cx="45"
            cy="45"
            r="25"
            fill="#090d16"
            fillOpacity="0.88"
            stroke={`url(#tmo-metal-${metal})`}
            strokeWidth="2.2"
            filter="url(#tmo-drop-3d)"
          />
          <text
            x="45"
            y="56"
            textAnchor="middle"
            fontFamily="Georgia, 'Times New Roman', serif"
            fontSize="33"
            fontWeight="900"
            fill={`url(#tmo-metal-${metal})`}
          >
            {rank}
          </text>
        </svg>
      </div>
    );
  }

  return (
    <div className="relative mx-auto flex h-44 w-44 items-center justify-center sm:h-56 sm:w-56">
      {/* Real Lottie Geometric Compass & Sparkle Layer */}
      <div className="pointer-events-none absolute inset-0" data-testid={`lottie-hero-${rank}`}>
        <LottiePlayer
          src={animationSrc}
          loop={!reduced}
          autoplay={!reduced}
          className="h-full w-full"
        />
      </div>

      {/* Sculpted 3D Metallic Medallion & Mathematical Glyphs */}
      <svg viewBox="0 0 140 140" className="relative z-10 h-36 w-36 overflow-visible sm:h-44 sm:w-44" aria-hidden="true">
        <g opacity="0.45">
          <text x="70" y="17" textAnchor="middle" fontSize="11" fill="currentColor" fontFamily="serif">
            π
          </text>
          <text x="124" y="74" textAnchor="middle" fontSize="11" fill="currentColor" fontFamily="serif">
            ∑
          </text>
          <text x="16" y="74" textAnchor="middle" fontSize="11" fill="currentColor" fontFamily="serif">
            ∞
          </text>
        </g>

        <g filter="url(#tmo-drop-3d)">
          <circle
            cx="70"
            cy="70"
            r="40"
            fill="#0f172a"
            stroke={`url(#tmo-metal-${metal})`}
            strokeWidth="2.8"
          />

          {rank === 1 ? (
            <>
              <path d="M58 40 L64 33 L70 39 L76 33 L82 40 Z" fill="url(#tmo-metal-gold)" />
              <path
                d="M52 44 H88 V58 C88 70 80 77 70 77 C60 77 52 70 52 58 Z"
                fill="url(#tmo-metal-gold)"
              />
              <path
                d="M52 49 H45 C44 57 48 62 54 63"
                fill="none"
                stroke="url(#tmo-metal-gold)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                d="M88 49 H95 C96 57 92 62 86 63"
                fill="none"
                stroke="url(#tmo-metal-gold)"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <rect x="66" y="77" width="8" height="8" rx="1.5" fill="url(#tmo-metal-gold)" />
              <rect x="56" y="85" width="28" height="6" rx="3" fill="url(#tmo-metal-gold)" />
              <text
                x="70"
                y="66"
                textAnchor="middle"
                fontFamily="Georgia, 'Times New Roman', serif"
                fontSize="23"
                fontWeight="900"
                fill="#0f172a"
              >
                1
              </text>
            </>
          ) : (
            <>
              <text
                x="70"
                y="74"
                textAnchor="middle"
                fontFamily="Georgia, 'Times New Roman', serif"
                fontSize="40"
                fontWeight="900"
                fill={`url(#tmo-metal-${metal})`}
              >
                {rank}
              </text>
              <rect
                x="43"
                y="85"
                width="54"
                height="15"
                rx="7.5"
                fill="#1e293b"
                stroke={`url(#tmo-metal-${metal})`}
                strokeWidth="1.1"
              />
              <text
                x="70"
                y="95"
                textAnchor="middle"
                fontSize="7.8"
                fontWeight="800"
                letterSpacing="1.2"
                fill="#ffffff"
              >
                {ordinal}
              </text>
            </>
          )}
        </g>
      </svg>
    </div>
  );
}
