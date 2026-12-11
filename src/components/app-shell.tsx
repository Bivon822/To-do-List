"use client";

import Link from "next/link";
import { Logo } from "./logo";
import { ListNav, NewListForm } from "./list-nav";
import { UserMenu } from "./user-menu";
import { NavBar } from "./nav-bar";
import type { SessionUser } from "@/lib/auth/session";

export function AppShell({ user, children }: { user: SessionUser; children: React.ReactNode }) {
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[260px_minmax(0,1fr)]">
      <a
        href="#main"
        className="sr-only z-50 rounded-lg bg-accent px-4 py-2 text-accent-ink focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to content
      </a>

      <aside className="sticky top-0 hidden h-dvh flex-col border-r border-line bg-surface md:flex">
        <div className="px-6 pb-6 pt-6">
          <Link href="/lists" aria-label="Tick, all lists">
            <Logo />
          </Link>
        </div>
        <div className="flex items-baseline justify-between px-7 pb-2">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">Lists</h2>
          <span className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">Open</span>
        </div>
        <div className="flex-1 overflow-y-auto px-4 pb-4">
          <ListNav />
          <div className="mt-2">
            <NewListForm />
          </div>
        </div>
        <div className="p-4">
          <UserMenu email={user.email} name={user.name} />
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <NavBar user={user} />
        <main id="main" className="flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
