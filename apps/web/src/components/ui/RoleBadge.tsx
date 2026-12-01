import type { Role } from "@tmo/contracts";
import { useT } from "@/lib/i18n";

const ROLE_I18N_KEY: Record<Role, string> = {
  ADMIN: "administrator",
  COMMITTEE: "committee",
  STAFF: "staff",
  TEAM_LEADER: "team_leader",
};

const ROLE_TOKEN_CLASSES: Record<Role, string> = {
  ADMIN:
    "bg-[var(--role-admin-bg)] text-[var(--role-admin-fg)] border-[var(--role-admin-border)]",
  COMMITTEE:
    "bg-[var(--role-committee-bg)] text-[var(--role-committee-fg)] border-[var(--role-committee-border)]",
  STAFF:
    "bg-[var(--role-staff-bg)] text-[var(--role-staff-fg)] border-[var(--role-staff-border)]",
  TEAM_LEADER:
    "bg-[var(--role-leader-bg)] text-[var(--role-leader-fg)] border-[var(--role-leader-border)]",
};

/** Tier 2 Core Primitive — Role identity pill backed by Tier 1 `--role-*` tokens. */
export function RoleBadge({ role }: { role: Role | string }) {
  const t = useT();
  const known = role in ROLE_TOKEN_CLASSES;
  const cls = known
    ? ROLE_TOKEN_CLASSES[role as Role]
    : "bg-surface-sunken text-ink-500 border-line";
  const label = known ? t(ROLE_I18N_KEY[role as Role]) : role;

  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      {label}
    </span>
  );
}
