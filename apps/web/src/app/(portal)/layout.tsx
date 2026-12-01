import { Watermark } from "@/components/layout/Watermark";
import { getSession } from "@/lib/server/session";

/**
 * Shared Authenticated Route Group Layout `(portal)`.
 * Applies the screen attribution Watermark once across all logged-in portals
 * (`/admin`, `/committee`, `/staff`, `/team-leader`) without changing URLs.
 */
export default async function PortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();
  const stamp = new Date().toLocaleString("th-TH", { timeZone: "Asia/Bangkok" });

  return (
    <>
      {session && (
        <Watermark
          displayName={session.displayName}
          role={session.role}
          stamp={stamp}
        />
      )}
      {children}
    </>
  );
}
