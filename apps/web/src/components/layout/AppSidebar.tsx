"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LocaleSwitcher, useT } from "@/lib/i18n";
import { LogoutButton } from "@/components/layout/LogoutButton";
import { NAV_ICONS, type NavIconName } from "@/components/ui/icons";

export interface NavItem {
  href: string;
  label: string;
  icon?: NavIconName;
}

interface AppSidebarProps {
  title: string;
  nav: NavItem[];
  children: React.ReactNode;
}

function Brand({ title }: { title: string }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/icon.png"
        alt=""
        width={32}
        height={32}
        className="h-8 w-8 shrink-0 rounded-full bg-white object-contain"
      />
      <span className="truncate text-base font-bold tracking-tight text-[var(--sidebar-fg)]">
        {title}
      </span>
    </div>
  );
}

export function AppSidebar({ title, nav, children }: AppSidebarProps) {
  const t = useT();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const activeHref = nav
    .filter((n) => pathname === n.href || pathname.startsWith(`${n.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  const links = (
    <nav
      aria-label={t(title)}
      className="flex flex-1 flex-col gap-1 overflow-y-auto overscroll-contain px-3 py-2"
    >
      {nav.map((item) => {
        const active = item.href === activeHref;
        const Icon = item.icon ? NAV_ICONS[item.icon] : null;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={`touch-target flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-[background-color,color,box-shadow] duration-150 ease-out ${
              active
                ? "nav-active text-[var(--sidebar-fg)]"
                : "text-[var(--sidebar-muted)] hover:bg-white/10 hover:text-[var(--sidebar-fg)]"
            }`}
          >
            {Icon && <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={2} aria-hidden />}
            {t(item.label)}
          </Link>
        );
      })}
    </nav>
  );

  const panel = (
    <>
      <div className="px-5 py-5">
        <Brand title={t(title)} />
      </div>
      {links}
      <div className="border-t border-[var(--sidebar-border)] p-3">
        <div className="mb-2 px-1">
          <LocaleSwitcher tone="dark" />
        </div>
        <div className="[&_button]:w-full [&_button]:text-[var(--sidebar-muted)] [&_button:hover]:bg-white/10 [&_button:hover]:text-[var(--sidebar-fg)]">
          <LogoutButton />
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-dvh bg-background md:flex">
      <aside className="hidden w-60 shrink-0 flex-col bg-[var(--sidebar-bg)] md:sticky md:top-0 md:flex md:h-dvh md:self-start print:hidden">
        {panel}
      </aside>

      <header className="sticky top-0 z-[var(--z-sticky)] flex h-14 items-center justify-between gap-2 bg-[var(--sidebar-bg)] px-4 md:hidden print:hidden">
        <Brand title={t(title)} />
        <button
          type="button"
          aria-label={t("menu")}
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="touch-target shrink-0 rounded-lg px-3 text-xl text-[var(--sidebar-fg)] transition-colors hover:bg-white/10"
        >
          ☰
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-[var(--z-drawer)] md:hidden print:hidden">
          <button
            type="button"
            aria-label={t("close_menu")}
            className="animate-fade-in absolute inset-0 bg-black/50"
            onClick={() => setOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-64 max-w-[82vw] flex-col bg-[var(--sidebar-bg)] shadow-[var(--shadow-pop)]">
            {panel}
          </aside>
        </div>
      )}

      <main className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
