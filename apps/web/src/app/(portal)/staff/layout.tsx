import { AppSidebar, type NavItem } from "@/components/layout/AppSidebar";
import { EditRequestAlertBar } from "@/components/domain/EditRequestAlertBar";
import { requireRole } from "@/lib/server/session";

const STAFF_NAV: NavItem[] = [
  { href: "/staff", label: "manage_queue", icon: "queue" },
  { href: "/staff/scoreboard", label: "scoreboard", icon: "scoreboard" },
  { href: "/staff/score-edit-requests", label: "score_edit_requests", icon: "edit" },
];
const ADMIN_NAV: NavItem[] = [{ href: "/admin/queue", label: "back_to_queue", icon: "queue" }];

export default async function StaffLayout({ children }: { children: React.ReactNode }) {
  const session = await requireRole(["STAFF", "ADMIN"]);
  const isAdmin = session.role === "ADMIN";
  return (
    <AppSidebar title={isAdmin ? "administrator" : "staff"} nav={isAdmin ? ADMIN_NAV : STAFF_NAV}>
      {!isAdmin && <EditRequestAlertBar href="/staff/score-edit-requests" />}
      {children}
    </AppSidebar>
  );
}
