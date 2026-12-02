import { useT } from "@/lib/i18n";
import { plainT, type Tr } from "@/lib/i18n/format";
import { SchoolLogo } from "@/components/domain/SchoolLogo";
import type {
  PublicQueueItem,
  PublicQueueResult,
  QueueSlot,
  QueueSlotCell,
} from "@/lib/types";

const TZ = "Asia/Bangkok";
const SLOT_MINUTES = 15;
/** First-day label of the verification session (matches the printed schedule). */
export const BOARD_SESSION_LABEL = "day_one_verification";

/** "13:30" — en-GB gives a stable HH:mm regardless of the Thai locale's separator. */
export function formatBoardTime(iso: string | Date): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  });
}

/** "17 พฤษภาคม 2569" (Buddhist year). */
export function formatBoardDate(iso: string | Date): string {
  return new Date(iso).toLocaleDateString("th-TH", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TZ,
  });
}


/** "13:30 - 17:30 น.: การทวนสอบวันแรก (17 พฤษภาคม 2569)" from the first/last slot. */
export function boardBanner(slots: QueueSlot[], t: Tr = plainT): string | null {
  if (slots.length === 0) return null;
  const first = slots[0].startsAt;
  const last = new Date(slots[slots.length - 1].startsAt);
  const end = new Date(last.getTime() + SLOT_MINUTES * 60_000);
  return t("from_to_label_date", {
    from: formatBoardTime(first),
    to: formatBoardTime(end),
    label: t(BOARD_SESSION_LABEL),
    date: formatBoardDate(first),
  });
}

export interface BoardRow {
  key: string;
  /** First-column text: the slot time, or "คิวที่ n" for items without a time. */
  label: string;
  /** Time printed under each school code; null for unscheduled rows. */
  time: string | null;
  cells: QueueSlotCell[];
}

const toCell = (item: PublicQueueItem): QueueSlotCell => ({
  id: item.id,
  problemNumber: item.problemNumber,
  school: item.school,
  status: item.status,
});

/**
 * Rows for the board: every scheduled slot (by time), then — so the page is
 * never empty when a queue was created without times (e.g. data migrated from
 * the old system) — the unscheduled items lined up by queue position, the
 * n-th waiting item of each problem forming row "คิวที่ n".
 */
export function buildBoardRows(
  data: Pick<PublicQueueResult, "slots" | "items">,
  t: Tr = plainT,
): BoardRow[] {
  const rows: BoardRow[] = data.slots.map((slot) => {
    const time = formatBoardTime(slot.startsAt);
    return { key: slot.startsAt, label: time, time, cells: slot.cells };
  });

  const byProblem = new Map<number, PublicQueueItem[]>();
  for (const item of data.items.filter((i) => !i.scheduledAt)) {
    byProblem.set(item.problemNumber, [
      ...(byProblem.get(item.problemNumber) ?? []),
      item,
    ]);
  }
  const lists = [...byProblem.values()].map((l) =>
    l.sort((a, b) => a.position - b.position),
  );
  const depth = Math.max(0, ...lists.map((l) => l.length));
  for (let i = 0; i < depth; i++) {
    rows.push({
      key: `unscheduled-${i}`,
      label: t("queue_n", { n: i + 1 }),
      time: null,
      cells: lists.filter((l) => l[i]).map((l) => toCell(l[i])),
    });
  }
  return rows;
}

/**
 * Whole-schedule overview: one row per start slot, one column per problem;
 * each cell shows the school code and its time. The cell being examined right
 * now (IN_PROGRESS) is highlighted; finished cells are muted.
 */
export function QueueBoardTable({
  rows,
  problemNumbers,
  banner,
  updatedAt,
  title,
}: {
  rows: BoardRow[];
  problemNumbers: number[];
  banner?: string | null;
  /** ISO time of the last data refresh; the "last updated" pill is hidden when absent/invalid. */
  updatedAt?: string | null;
  /** Heading shown on the banner's first line, above the session line. */
  title?: string;
}) {
  const t = useT();
  const updatedTime =
    updatedAt && !Number.isNaN(new Date(updatedAt).getTime())
      ? formatBoardTime(updatedAt)
      : null;
  const legend = [
    {
      label: "waiting",
      dot: "bg-white ring-1 ring-inset ring-[#f0cfae]",
      hint: "not_yet_started_waiting_for_a_judge",
    },
    { label: "in_progress", dot: "bg-[#7fdc92]", hint: "a_judge_is_grading_now" },
    { label: "done", dot: "bg-[#8fb4ff]", hint: "grading_finished" },
  ];
  return (
    <div>
      <div className="@container overflow-hidden rounded-[32px] bg-[#fff3e4] p-2 shadow-[0_18px_40px_-14px_rgba(247,140,60,0.45),0_2px_0_rgba(255,255,255,0.9)_inset] ring-1 ring-white/80 sm:p-3">
        <table className="w-full table-fixed border-separate border-spacing-1.5 text-[13px] leading-snug sm:border-spacing-2 sm:text-[15px]">
          <thead>
            <tr>
              <th
                colSpan={problemNumbers.length + 1}
                className="relative p-0 text-left font-bold text-white"
              >
                {/* bleeds over the card padding + cell spacing so the banner sits flush with the card's rounded border */}
                <div className="relative -mx-[14px] -mt-[14px] space-y-3 overflow-hidden rounded-b-[22px] rounded-t-[32px] bg-[linear-gradient(100deg,#f77100_0%,#ff8a1f_42%,#ffc796_72%,#fff1e2_100%)] px-5 py-4 sm:-mx-5 sm:-mt-5 sm:px-7 sm:py-5">
                {/* soft curved highlight, like the poster's swoosh */}
                <svg
                  viewBox="0 0 400 80"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <path d="M0 80 C 120 70, 220 10, 400 0 L400 80 Z" fill="#fff" fillOpacity="0.16" />
                </svg>

                <div className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/30 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.5)] sm:h-12 sm:w-12"
                    >
                      <svg viewBox="0 0 24 24" className="h-5 w-5 sm:h-6 sm:w-6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                        <circle cx="12" cy="12" r="9" />
                        <path d="M12 7v5l3 2" />
                      </svg>
                    </span>
                    <div className="min-w-0">
                      {title && (
                        <h2 className="text-[17px] font-extrabold leading-tight drop-shadow-[0_1px_2px_rgba(150,60,0,0.35)] sm:text-[24px]">
                          {title}
                        </h2>
                      )}
                      <p
                        className={
                          title
                            ? "mt-0.5 text-[12px] font-semibold leading-snug text-white/95 sm:text-[15px]"
                            : "text-[14px] leading-snug drop-shadow-[0_1px_2px_rgba(150,60,0,0.35)] sm:text-[19px]"
                        }
                      >
                        {banner}
                      </p>
                      {updatedTime && (
                        <p className="mt-0.5 text-[12px] font-medium text-white/90 sm:text-[13px]">
                          {t("last_updated_at", { time: updatedTime })}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex max-w-full flex-wrap items-center gap-2 sm:gap-3">
                    <ul
                      className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl bg-white/90 px-3 py-1.5 text-[11px] font-semibold text-ink-900 shadow-[0_6px_16px_-8px_rgba(150,60,0,0.5)] sm:gap-x-5 sm:rounded-full sm:px-5 sm:py-2 sm:text-[12px]"
                      aria-label="legend"
                    >
                      {legend.map((l) => (
                        <li key={l.label} className="flex items-center gap-1.5 whitespace-nowrap" title={t(l.hint)}>
                          <span className={`h-3 w-3 shrink-0 rounded-full shadow-[0_1px_4px_rgba(247,113,0,0.45)] ${l.dot}`} />
                          {t(l.label)}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
                </div>
              </th>
            </tr>
            <tr>
              <th className="sticky left-0 top-0 z-30 w-[16%] rounded-xl bg-gradient-to-b from-[#ff9a33] to-[#ff8412] px-0.5 py-2.5 text-center text-[10px] font-semibold uppercase leading-tight tracking-wide text-white shadow-[0_6px_14px_-6px_rgba(247,113,0,0.6)] sm:w-[14%] sm:px-2 sm:py-3 sm:text-[13px]">
                slot
                <br />
                {t("start")}
              </th>
              {problemNumbers.map((p) => (
                <th
                  key={p}
                  className={`sticky top-0 z-20 rounded-xl px-0.5 py-2.5 text-center text-[11px] font-bold leading-tight sm:px-2 sm:py-3 sm:text-[16px] bg-gradient-to-b from-[#ff9a33] to-[#ff8412] text-white shadow-[0_6px_14px_-6px_rgba(247,113,0,0.6)]`}
                >
                  {t("problem_n", { n: p })}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key} className="group">
                <td
                  className={`sticky left-0 z-10 rounded-2xl bg-white px-0.5 py-2.5 text-center align-middle text-[11px] leading-tight tabular-nums shadow-[0_6px_14px_-8px_rgba(247,140,60,0.5),inset_0_-2px_0_rgba(247,140,60,0.06)] sm:px-2 sm:py-3 sm:text-[17px] ${
                    row.label.endsWith(":00")
                      ? "font-bold text-ink-900"
                      : "font-bold text-ink-900"
                  }`}>
                  {row.label}
                </td>
                {problemNumbers.map((p) => {
                  const cell = row.cells.find((c) => c.problemNumber === p);
                  const active = cell?.status === "IN_PROGRESS";
                  const done = cell?.status === "DONE";
                  return (
                    <td
                      key={p}
                      data-status={cell?.status}
                      className={`overflow-hidden rounded-xl px-1 py-2.5 align-middle shadow-[0_8px_16px_-8px_rgba(247,113,0,0.3)] transition-[background-color,box-shadow,transform] duration-150 hover:-translate-y-px hover:shadow-[0_10px_20px_-8px_rgba(247,113,0,0.45)] sm:px-3 sm:py-3 ${
                        active
                          ? "bg-[var(--qb-active)]"
                          : done
                            ? "bg-[var(--qb-done-bg)]"
                            : cell
                              ? "bg-white hover:bg-[#fff7ef]"
                              : "bg-[#faf5ef]"
                      }`}
                    >
                      {cell ? (
                        <div className="flex min-w-0 items-center justify-start gap-1.5 @[560px]:gap-2.5">
                          <span className="hidden shrink-0 @[560px]:block">
                            <SchoolLogo
                            code={cell.school.code}
                            size={26}
                            className="shrink-0"
                          />
                          </span>
                          <div
                            className={`min-w-0 max-w-full flex-1 ${
                              done ? "text-[var(--qb-done)]" : "text-ink-900"
                            }`}
                          >
                            <div className="[overflow-wrap:anywhere] text-left text-[clamp(9px,2.9cqw,18px)] font-bold leading-tight tracking-tighter @[560px]:text-[18px]">
                              {cell.school.code ?? cell.school.name}
                            </div>
                            {row.time && (
                              <div className="text-left text-[clamp(8px,2.4cqw,13px)] font-medium tabular-nums leading-tight text-ink-500">
                                {row.time}
                              </div>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="block text-center text-ink-300">-</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
