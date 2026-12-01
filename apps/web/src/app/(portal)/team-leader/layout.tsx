import { AppSidebar, type NavItem } from "@/components/layout/AppSidebar";
import { requireRole } from "@/lib/server/session";
import { MentorShell } from "@/app/(portal)/team-leader/_components/MentorShell";

const NAV: NavItem[] = [
  { href: "/team-leader", label: "student_scores", icon: "scores" },
  { href: "/team-leader/approvals", label: "approve_scores", icon: "approve" },
  { href: "/team-leader/score-edit-requests", label: "score_edit_requests", icon: "edit" },
];

export default async function TeamLeaderLayout({ children }: { children: React.ReactNode }) {
  await requireRole("TEAM_LEADER");
  return (
    <AppSidebar title="team_leader" nav={NAV}>
      <MentorShell>{children}</MentorShell>
    </AppSidebar>
  );
}
