interface AlertBannerProps {
  tone?: "error" | "success" | "warning" | "info";
  children: React.ReactNode;
  action?: React.ReactNode;
}

const TONE_CLASSES: Record<NonNullable<AlertBannerProps["tone"]>, string> = {
  error: "bg-state-active-bg text-state-active-fg border-state-active-border",
  success: "bg-state-done-bg text-state-done-fg border-state-done-border",
  warning: "bg-saed-50 text-saed-700 border-saed-200",
  info: "bg-state-progress-bg text-state-progress-fg border-state-progress-border",
};

/** Tier 3 Pattern — Standardized Accessible Feedback Banner. */
export function AlertBanner({ tone = "info", children, action }: AlertBannerProps) {
  return (
    <div
      role={tone === "error" || tone === "warning" ? "alert" : "status"}
      className={`flex flex-wrap items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 text-sm font-medium ${TONE_CLASSES[tone]}`}
    >
      <div className="min-w-0 break-words">{children}</div>
      {action}
    </div>
  );
}
