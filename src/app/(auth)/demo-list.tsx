"use client";

import { useState } from "react";
import { TickBox } from "@/components/tick-box";

const initial = [
  { text: "Book the dentist", done: true },
  { text: "Send rent to landlord", done: false, due: "Due today" },
  { text: "Pick up passport photos", done: false },
  { text: "Call mum back", done: true },
];

/** A small working preview of a list beside the login form. Purely local. */
export function DemoList() {
  const [items, setItems] = useState(initial);
  const open = items.filter((i) => !i.done).length;
  const progress = Math.round(((items.length - open) / items.length) * 100);

  return (
    <div className="w-full max-w-[420px] px-6">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent-text">Try it</p>
      <p className="mt-2 text-[22px] font-semibold tracking-[-0.02em]">Tap a box to tick it off.</p>
      <div className="mt-6 overflow-hidden rounded-2xl bg-surface shadow-[0_24px_48px_-24px_rgb(22_23_20/0.25)]">
        <div className="px-5 pb-3 pt-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[22px] font-bold tracking-[-0.02em]">This Week</h2>
            <span className="text-sm tabular-nums text-ink-muted">{open} open</span>
          </div>
          <div className="mt-4 h-1 overflow-hidden rounded-full bg-line">
            <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${progress}%` }} />
          </div>
        </div>
        <ul className="divide-y divide-line border-t border-line">
          {items.map((item, i) => (
            <li key={item.text} data-done={item.done} className="flex items-center gap-3 px-5 py-3">
              <TickBox
                checked={item.done}
                tabIndex={-1}
                label={item.text}
                onChange={() =>
                  setItems((all) => all.map((x, j) => (j === i ? { ...x, done: !x.done } : x)))
                }
              />
              <span className="strike text-[15px]">{item.text}</span>
              {item.due && !item.done && (
                <span className="ml-auto rounded-md bg-warn-soft px-2 py-0.5 text-xs font-semibold text-warn">
                  {item.due}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
