"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Plus } from "lucide-react";
import { useLists } from "./lists-context";

export function NewListForm({ autoOpen = false, onCreated }: { autoOpen?: boolean; onCreated?: () => void }) {
  const { createList } = useLists();
  const router = useRouter();
  const [open, setOpen] = useState(autoOpen);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError("Give the list a name.");
      inputRef.current?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const list = await createList(trimmed);
      setName("");
      setOpen(autoOpen);
      onCreated?.();
      router.push(`/lists/${list.id}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-semibold text-accent-text hover:bg-accent-soft"
      >
        <Plus size={18} aria-hidden />
        New list
      </button>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="px-1">
      <label htmlFor="new-list-name" className="sr-only">
        List name
      </label>
      <div className="flex gap-2">
        <input
          id="new-list-name"
          ref={inputRef}
          autoFocus
          value={name}
          maxLength={80}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape" && !autoOpen) {
              setOpen(false);
              setName("");
              setError(null);
            }
          }}
          placeholder="List name, e.g. Groceries"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "new-list-error" : undefined}
          className="min-w-0 flex-1 rounded-lg border border-line-strong bg-surface px-3 py-2 text-sm placeholder:text-ink-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25"
        />
        <button
          type="submit"
          disabled={busy}
          className="rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-accent-ink hover:bg-accent-hover disabled:opacity-70"
        >
          {busy ? "Creating…" : "Create"}
        </button>
      </div>
      {error && (
        <p id="new-list-error" className="mt-1.5 text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
    </form>
  );
}

/** A stable colour for each list, by its place in the sidebar. */
const LIST_COLORS = ["#7ac143", "#f5b82e", "#9b9c95", "#5b8def", "#e5735c", "#a77ee0", "#2fb5a8"];
export function listColor(index: number) {
  return LIST_COLORS[index % LIST_COLORS.length];
}

export function ListNav({ large = false }: { large?: boolean }) {
  const { lists } = useLists();
  const pathname = usePathname();

  return (
    <nav aria-label="Your lists">
      {lists.length > 0 && (
        <ul className="space-y-0.5">
          {lists.map((list, index) => {
            const href = `/lists/${list.id}`;
            const active = pathname === href;
            return (
              <li key={list.id}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex items-center gap-3 rounded-lg px-3 ${large ? "py-3.5 text-[16px]" : "py-2.5 text-[15px]"} ${
                    active ? "bg-accent-soft font-semibold text-ink" : "text-ink hover:bg-surface-2"
                  }`}
                >
                  <span
                    aria-hidden
                    className="size-2 shrink-0 rounded-[3px]"
                    style={{ backgroundColor: listColor(index) }}
                  />
                  <span className="min-w-0 flex-1 truncate">{list.name}</span>
                  <span
                    className={`text-sm tabular-nums ${active ? "font-semibold text-ink" : list.openCount ? "text-ink-muted" : "text-ink-faint"}`}
                    aria-label={`${list.openCount} open`}
                  >
                    {list.openCount}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </nav>
  );
}
