"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLists } from "@/components/lists-context";
import { ListNav, NewListForm } from "@/components/list-nav";

const SUGGESTIONS = ["Groceries", "This week", "Work", "Home"];

function FirstList({ firstName }: { firstName: string | null }) {
  const { createList } = useLists();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);

  return (
    <div className="max-w-lg">
      <h1 className="text-[32px] font-semibold leading-tight tracking-[-0.035em] sm:text-[40px]">
        {firstName ? `Welcome, ${firstName}.` : "Welcome."} Start with a list.
      </h1>
      <p className="mt-3 text-[17px] text-ink-muted">
        Name it after where or when you&apos;ll do the work. You can rename it any time.
      </p>
      <div className="mt-8">
        <NewListForm autoOpen />
      </div>
      <div className="mt-5 flex flex-wrap items-center gap-2">
        <span className="text-sm text-ink-muted">Or pick one:</span>
        {SUGGESTIONS.map((name) => (
          <button
            key={name}
            disabled={busy !== null}
            onClick={async () => {
              setBusy(name);
              try {
                const list = await createList(name);
                router.push(`/lists/${list.id}`);
              } catch {
                setBusy(null);
              }
            }}
            className="rounded-full border border-line-strong bg-surface px-3.5 py-1.5 text-sm font-medium hover:border-accent hover:text-accent-text disabled:opacity-60"
          >
            {busy === name ? "Creating…" : name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ListsHome({ firstName }: { firstName: string | null }) {
  const { lists } = useLists();

  if (lists.length === 0) {
    return (
      <div className="px-5 py-10 sm:px-10 md:py-20 lg:px-16">
        <FirstList firstName={firstName} />
      </div>
    );
  }

  return (
    <>
      {/* Phones: the lists themselves are the home screen. */}
      <div className="px-3 py-6 md:hidden">
        <h1 className="px-3 text-[28px] font-semibold tracking-[-0.03em]">Your lists</h1>
        <div className="mt-4">
          <ListNav large />
        </div>
        <div className="mt-3">
          <NewListForm />
        </div>
      </div>
      {/* Larger screens: the sidebar has the lists; nudge toward one. */}
      <div className="hidden px-16 py-24 md:block">
        <h1 className="text-[28px] font-semibold tracking-[-0.03em]">Pick a list to open it</h1>
        <p className="mt-2 max-w-md text-ink-muted">
          You have {lists.length} {lists.length === 1 ? "list" : "lists"} with{" "}
          {lists.reduce((n, l) => n + l.openCount, 0)} open items. Choose one on the left, or make a new one there.
        </p>
      </div>
    </>
  );
}
