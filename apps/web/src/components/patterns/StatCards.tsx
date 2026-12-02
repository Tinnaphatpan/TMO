import type { LucideIcon } from "@/components/ui/icons";

export const STAT_CARD_TONES = {
  waiting: {
    card: "bg-surface text-ink-900 shadow-[var(--shadow-stat)]",
    icon: "bg-saed-50 text-saed-600",
    sub: "text-ink-500",
  },
  progress: {
    card: "bg-saed-500 text-black shadow-[var(--shadow-stat-orange)]",
    icon: "bg-white text-black",
    sub: "text-black/80",
  },
  done: {
    card: "bg-ink-900 text-white",
    icon: "bg-saed-500 text-white",
    sub: "text-white/70",
  },
} as const;

export type StatCardTone = keyof typeof STAT_CARD_TONES;

/** Tier 3 Pattern — Large Dashboard KPI Card (White / Warm Orange / Ink Black). */
export function StatCard({
  icon: Icon,
  label,
  value,
  tone,
  caption,
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  tone: StatCardTone;
  caption: string;
}) {
  const s = STAT_CARD_TONES[tone];
  return (
    <div
      className={`flex items-center gap-3.5 rounded-[var(--radius-card)] p-4 transition-transform duration-200 hover:-translate-y-0.5 sm:gap-4 sm:p-5 ${s.card}`}
    >
      <span
        className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl sm:h-14 sm:w-14 ${s.icon}`}
      >
        <Icon className="h-6 w-6 sm:h-7 sm:w-7" strokeWidth={2} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className={`break-words text-sm font-medium ${s.sub}`}>{label}</p>
        <p className="text-3xl font-bold leading-tight tabular-nums sm:text-4xl">{value}</p>
        <p className={`break-words text-xs ${s.sub}`}>{caption}</p>
      </div>
    </div>
  );
}

/** Tier 3 Pattern — Compact metric tile with brand orange accent stripe. */
export function MiniStatCard({
  icon: Icon,
  label,
  value,
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-2xl border-l-4 border-l-saed-500 bg-surface px-3.5 py-3 shadow-[var(--shadow-stat)] transition-transform duration-200 hover:-translate-y-0.5 sm:gap-3 sm:px-4">
      <Icon className="h-5 w-5 shrink-0 text-saed-600" strokeWidth={2} aria-hidden />
      <div className="min-w-0">
        <p className="break-words text-xs leading-snug text-ink-500">{label}</p>
        <p className="text-xl font-bold tabular-nums text-ink-900">{value}</p>
      </div>
    </div>
  );
}
