import { AppSidebar, type NavItem } from "@/components/layout/AppSidebar";
import { EditRequestAlertBar } from "@/components/domain/EditRequestAlertBar";
import { requireRole } from "@/lib/server/session";

const NAV: NavItem[] = [
  { href: "/committee", label: "grading", icon: "review" },
  { href: "/committee/scoreboard", label: "scoreboard", icon: "scoreboard" },
  { href: "/committee/score-edit-requests", label: "score_edit_requests", icon: "edit" },
];

export default async function CommitteeLayout({ children }: { children: React.ReactNode }) {
  await requireRole("COMMITTEE");
  return (
    <AppSidebar title="committee" nav={NAV}>
      <EditRequestAlertBar href="/committee/score-edit-requests" />
      {children}
    </AppSidebar>
  );
}
