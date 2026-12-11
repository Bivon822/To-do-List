"use client";

import { useTransition } from "react";
import { LogOut, Moon, Sun, ChevronsUpDown } from "lucide-react";
import { logout } from "@/lib/auth/actions";
import { Menu } from "./menu";
import { useTheme } from "./theme";

export function UserMenu({ email, name, compact }: { email: string; name: string | null; compact?: boolean }) {
  const { dark, toggle } = useTheme();
  const [pending, startTransition] = useTransition();
  const initial = (name || email).trim().charAt(0).toUpperCase();

  return (
    <Menu
      label="Account and settings"
      align={compact ? "right" : "left"}
      triggerClassName={
        compact
          ? "flex size-10 items-center justify-center rounded-full"
          : "flex w-full items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5 text-left hover:bg-surface-2"
      }
      trigger={
        <>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent-text">
            {initial}
          </span>
          {!compact && (
            <>
              <span className="min-w-0 flex-1">
                {name && <span className="block truncate text-sm font-medium">{name}</span>}
                <span className={`block truncate ${name ? "text-xs text-ink-muted" : "text-sm font-medium"}`}>
                  {email}
                </span>
              </span>
              <ChevronsUpDown size={16} className="text-ink-faint" aria-hidden />
            </>
          )}
        </>
      }
      header={
        compact ? (
          <div className="border-b border-line px-3 pb-2.5 pt-1.5 text-sm">
            {name && <div className="font-medium">{name}</div>}
            <div className="truncate text-ink-muted">{email}</div>
          </div>
        ) : undefined
      }
      items={[
        {
          label: dark ? "Use light theme" : "Use dark theme",
          icon: dark ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />,
          onSelect: toggle,
        },
        {
          label: pending ? "Logging out…" : "Log out",
          icon: <LogOut size={16} aria-hidden />,
          onSelect: () => startTransition(() => logout()),
        },
      ]}
    />
  );
}
