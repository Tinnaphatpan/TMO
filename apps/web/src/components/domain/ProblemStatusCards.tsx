import { useEffect, useState } from "react";
import { useT } from "@/lib/i18n";
import { SchoolLogo } from "@/components/domain/SchoolLogo";
import { formatBoardDate, formatBoardTime } from "@/components/domain/QueueBoardTable";
import type { PublicQueueResult } from "@/lib/types";

type Item = PublicQueueResult["items"][number];
type Tone = "wait" | "live" | "done";

/** Waiting order: scheduled time first (when present), then queue position. */
function byOrder(a: Item, b: Item) {
  if (a.scheduledAt && b.scheduledAt && a.scheduledAt !== b.scheduledAt) {
    return a.scheduledAt < b.scheduledAt ? -1 : 1;
  }
  return a.position - b.position;
}

/** Status colours follow the printed poster: waiting orange, grading green, done blue. */
const TONES: Record<
  Tone,
  { bar: string; card: string; pill: string; box: string; glyph: string }
> = {
  wait: {
    bar: "border-l-[#fa8a1c]",
    card: "bg-gradient-to-br from-[#fff4e8] via-white to-white",
    pill: "bg-[#ffe3c7] text-[#d9650b]",
    box: "bg-[#fff1e2] text-[#9a4a0a]",
    glyph: "text-[#e8650a]",
  },
  live: {
    bar: "border-l-[#2fb85a]",
    card: "bg-gradient-to-br from-[#e9fbee] via-white to-white",
    pill: "bg-[#cdf3d6] text-[#17803d]",
    box: "bg-[#e3f8e9] text-[#14663a]",
    glyph: "text-[#17a34a]",
  },
  done: {
    bar: "border-l-[#3b74f0]",
    card: "bg-gradient-to-br from-[#eaf1ff] via-white to-white",
    pill: "bg-[#d6e4ff] text-[#1d4fb8]",
    box: "bg-[#e6eeff] text-[#23418f]",
    glyph: "text-[#2563eb]",
  },
};

function PeopleIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={`h-5 w-5 shrink-0 ${className ?? ""}`}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="9" cy="8.5" r="3" />
      <path d="M3.5 19c.4-3 2.6-4.8 5.5-4.8s5.1 1.8 5.5 4.8" />
      <path d="M16 6a2.8 2.8 0 0 1 0 5.4M17.5 14.6c1.8.6 3 2 3.2 4.4" />
    </svg>
  );
}

/** Bangkok wall-clock parts (h/m/s) for the analogue hands. */
function bangkokParts(d: Date) {
  const [h, m, sec] = d
    .toLocaleTimeString("en-GB", { timeZone: "Asia/Bangkok", hour12: false })
    .split(":")
    .map(Number);
  return { h, m, s: sec };
}

/** Real-time clock card: live Bangkok time + today's date, with a ticking clock illustration. */
function SessionTimeCard() {
  const t = useT();
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);
  const p = now ? bangkokParts(now) : { h: 10, m: 10, s: 0 };
  const hourDeg = ((p.h % 12) + p.m / 60) * 30;
  const minDeg = (p.m + p.s / 60) * 6;
  const secDeg = p.s * 6;
  return (
    <article className="relative flex flex-col justify-center overflow-hidden rounded-3xl bg-[linear-gradient(110deg,#fff7ee_0%,#ffe9d2_55%,#ffd2a3_100%)] p-5 pl-6 shadow-[0_12px_28px_-12px_rgba(247,113,0,0.4)] ring-1 ring-white/80">
      <div className="relative z-10 space-y-3 pr-24 sm:pr-28">
        <p className="flex items-center gap-2 text-[15px] font-semibold text-ink-900">
          <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#c2570a]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          {t("current_time")}
        </p>
        <p className="min-h-[26px] text-[26px] font-extrabold leading-none tabular-nums text-ink-900" aria-label="live-clock">
          {now ? `${now.toLocaleTimeString("en-GB", { timeZone: "Asia/Bangkok", hour12: false })} น.` : ""}
        </p>
        <p className="flex items-center gap-2 text-sm font-medium text-ink-900">
          <svg viewBox="0 0 24 24" className="h-4 w-4 text-[#c2570a]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <rect x="3.5" y="5" width="17" height="15" rx="3" />
            <path d="M3.5 10h17M8 3v4M16 3v4" />
          </svg>
          {now ? formatBoardDate(now) : ""}
        </p>
      </div>
      <svg
        viewBox="0 0 140 140"
        aria-hidden="true"
        className="absolute -right-5 top-1/2 h-36 w-36 -translate-y-1/2 drop-shadow-[0_10px_16px_rgba(247,113,0,0.35)] sm:h-40 sm:w-40"
      >
        <defs>
          <linearGradient id="clock-ring" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#ffbd6e" />
            <stop offset="1" stopColor="#f26a00" />
          </linearGradient>
          <radialGradient id="clock-face" cx="0.4" cy="0.35" r="0.8">
            <stop offset="0" stopColor="#ffffff" />
            <stop offset="1" stopColor="#ffeedb" />
          </radialGradient>
        </defs>
        <circle cx="70" cy="70" r="64" fill="url(#clock-ring)" />
        <circle cx="70" cy="70" r="55" fill="url(#clock-face)" />
        <g stroke="#f77100" strokeLinecap="round">
          {Array.from({ length: 12 }, (_, i) => (
            <line
              key={i}
              x1="70"
              y1="20"
              x2="70"
              y2={i % 3 === 0 ? 29 : 25}
              strokeWidth={i % 3 === 0 ? 3.5 : 2}
              transform={`rotate(${i * 30} 70 70)`}
            />
          ))}
          <line x1="70" y1="70" x2="70" y2="42" strokeWidth="4.5" transform={`rotate(${minDeg} 70 70)`} />
          <line x1="70" y1="70" x2="70" y2="48" strokeWidth="4.5" transform={`rotate(${hourDeg} 70 70)`} />
        </g>
        <line x1="70" y1="78" x2="70" y2="30" stroke="#ff9a33" strokeWidth="1.8" strokeLinecap="round" transform={`rotate(${secDeg} 70 70)`} />
        <circle cx="70" cy="70" r="5" fill="#f77100" />
        <circle cx="70" cy="70" r="2" fill="#fff" />
      </svg>
    </article>
  );
}

/** Per-problem live status: who is being graded now, who is next, and progress. */
export function ProblemStatusCards({
  data,
  showSessionTime = false,
}: {
  data: PublicQueueResult;
  /** Adds the session window + date card after the problems (public board). */
  showSessionTime?: boolean;
}) {
  const t = useT();
  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {data.problemNumbers.map((problem) => {
        const items = data.items.filter((i) => i.problemNumber === problem);
        const current =
          items.filter((i) => i.status === "IN_PROGRESS").sort(byOrder)[0] ??
          null;
        const nextList = items
          .filter((i) => i.status === "WAITING")
          .sort(byOrder)
          .slice(0, 3);
        const stats = data.byProblem.find((p) => p.problemNumber === problem);
        const total = stats?.total ?? items.length;
        const done =
          stats?.done ?? items.filter((i) => i.status === "DONE").length;
        const finished = total > 0 && done === total;

        const tone: Tone = finished ? "done" : current ? "live" : "wait";
        const c = TONES[tone];
        return (
          <article
            key={problem}
            className={`relative overflow-hidden rounded-3xl flex flex-col gap-2.5 border-l-[7px] p-3 pl-4 shadow-[0_12px_28px_-12px_rgba(247,113,0,0.35)] ring-1 ring-white/80 transition-transform duration-150 hover:-translate-y-0.5 ${c.card} ${c.bar}`}
          >

            {/* same minimum height for every state so all problem cards are equally tall */}
            <div className={`flex min-h-[92px] gap-3 ${current && !finished ? "items-center" : "items-start"}`}>
              {current && !finished && (
                <SchoolLogo code={current.school.code} size={52} className="shrink-0 !rounded-xl" />
              )}
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[18px] font-extrabold leading-none text-ink-900">
                    {t("problem_n", { n: problem })}
                  </h3>
                  <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${c.pill}`}>
                    {tone === "live" && (
                      <span className="animate-soft-pulse inline-block h-2 w-2 rounded-full bg-current" />
                    )}
                    {t(tone === "done" ? "done" : tone === "live" ? "in_progress" : "waiting")}
                  </span>
                </div>
                {finished ? (
                  <p className="mt-2 text-sm font-medium text-ink-500">{t("all_schools_graded")}</p>
                ) : current ? (
                  <>
                    <p className="mt-1.5 text-xl font-extrabold leading-none tracking-tight text-[var(--qb-active-fg)]">
                      {current.school.code ?? current.school.name}
                    </p>
                    <p className="mt-1 text-[12px] font-medium leading-snug text-ink-700">
                      {current.school.name}
                    </p>
                    {current.scheduledAt && (
                      <p className="mt-0.5 text-[12px] font-bold tabular-nums text-ink-500">
                        {formatBoardTime(current.scheduledAt)} น.
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <p className="mt-2 text-[12px] font-medium text-ink-500">{t("right_now")}</p>
                    <p className="text-[15px] font-bold leading-snug text-ink-900">
                      {t("waiting_for_judge_check")}
                    </p>
                  </>
                )}
              </div>
            </div>

            <div className="mt-auto rounded-xl bg-[#fff3e6] px-2.5 py-2 ring-1 ring-inset ring-[#ffd9b5]">
              <p className="text-[12px] font-semibold text-[#b8590c]">{t("next_school")}</p>
              {nextList.length === 0 ? (
                <p className="mt-1 text-sm font-semibold text-ink-900">
                  {t("nobody_waiting")}
                </p>
              ) : (
                <ol className="mt-1.5 grid grid-flow-col auto-cols-fr divide-x divide-[#f1d3b2]">
                  {nextList.map((n) => (
                    <li key={n.id} className="flex min-w-0 items-center justify-center gap-1.5 px-1.5 text-[12px] font-bold text-ink-900 first:pl-0 last:pr-0">
                      <SchoolLogo code={n.school.code} size={24} className="shrink-0" />
                      <span
                        className={`min-w-0 whitespace-nowrap leading-tight ${(n.school.code ?? n.school.name).length > 7 ? "text-[9px] tracking-tighter" : (n.school.code ?? n.school.name).length > 5 ? "text-[10.5px] tracking-tighter" : ""}`}
                      >
                        {n.school.code ?? n.school.name}
                        {n.scheduledAt && (
                          <span className="block text-[11px] font-medium tabular-nums text-ink-500">
                            {formatBoardTime(n.scheduledAt)}
                          </span>
                        )}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </article>
        );
      })}
      {showSessionTime && <SessionTimeCard />}
    </div>
  );
}
