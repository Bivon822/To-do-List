"use client";

import Link from "next/link";
import { useTransition } from "react";
import { LoaderCircle, LogOut, Moon, Sun } from "lucide-react";
import { logout } from "@/lib/auth/actions";
import { Logo } from "./logo";
import { UserMenu } from "./user-menu";
import { useTheme } from "./theme";
import type { SessionUser } from "@/lib/auth/session";

/** Top bar over the main column: theme switch and log out are always in view. */
export function NavBar({ user }: { user: SessionUser }) {
  const { dark, toggle } = useTheme();
  const [pending, startTransition] = useTransition();
  const themeLabel = dark ? "Switch to light theme" : "Switch to dark theme";

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center gap-1 border-b border-line bg-paper/85 px-4 backdrop-blur-md sm:px-6">
      <Link href="/lists" aria-label="Tick, all lists" className="md:hidden">
        <Logo />
      </Link>
      <span className="flex-1" />

      <button
        type="button"
        onClick={toggle}
        aria-label={themeLabel}
        title={themeLabel}
        className="flex size-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink"
      >
        {dark ? <Sun size={18} aria-hidden /> : <Moon size={18} aria-hidden />}
      </button>

      <span aria-hidden className="mx-2 hidden h-5 w-px bg-line sm:block" />

      <button
        type="button"
        disabled={pending}
        onClick={() => startTransition(() => logout())}
        aria-label="Log out"
        title="Log out"
        className="flex h-9 items-center gap-2 rounded-full px-2.5 text-sm font-medium text-ink-muted transition-colors hover:bg-surface-2 hover:text-ink disabled:cursor-wait disabled:opacity-60 sm:px-3"
      >
        {pending ? (
          <LoaderCircle size={17} className="animate-spin" aria-hidden />
        ) : (
          <LogOut size={17} aria-hidden />
        )}
        <span className="hidden sm:inline">{pending ? "Logging out…" : "Log out"}</span>
      </button>

      <div className="ml-1 md:hidden">
        <UserMenu email={user.email} name={user.name} compact />
      </div>
    </header>
  );
}
