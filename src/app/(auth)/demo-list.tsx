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

  return (
    <div className="w-full max-w-md px-10">
      <p className="text-[15px] text-ink-muted">Try it: tap a box.</p>
      <div className="mt-4 rounded-2xl border border-line bg-surface p-6 shadow-[0_1px_0_var(--line),0_24px_48px_-24px_rgb(23_32_51/0.25)]">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[26px] font-semibold tracking-[-0.03em]">This week</h2>
          <span className="text-sm tabular-nums text-ink-muted">{open} open</span>
        </div>
        <ul className="mt-5 divide-y divide-line">
          {items.map((item, i) => (
            <li key={item.text} data-done={item.done} className="flex items-center gap-3 py-3">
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
                <span className="ml-auto rounded-md bg-warn-soft px-2 py-0.5 text-xs font-medium text-warn">
                  {item.due}
                </span>
              )}
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-6 max-w-xs text-[15px] leading-relaxed text-ink-muted">
        Your lists are saved to your account, so they&apos;re the same on your phone and your laptop.
      </p>
    </div>
  );
}
