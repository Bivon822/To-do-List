/** Today's date in the browser's own timezone, as YYYY-MM-DD. */
export function localToday(now = new Date()) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function addDays(ymd: string, days: number) {
  const [y, m, d] = ymd.split("-").map(Number);
  return localToday(new Date(y, m - 1, d + days));
}

function formatShort(ymd: string, today: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  const date = new Date(y, m - 1, d);
  const sameYear = ymd.slice(0, 4) === today.slice(0, 4);
  return date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

export type DueTone = "overdue" | "today" | "soon" | "later" | "done";

/** Label and tone for an item's due date. Returns null if there is no due date. */
export function describeDue(dueDate: string | null, today: string | null, done: boolean) {
  if (!dueDate) return null;
  if (!today) return { label: dueDate, tone: "later" as DueTone, srLabel: `Due ${dueDate}` };
  const short = formatShort(dueDate, today);
  if (done) return { label: short, tone: "done" as DueTone, srLabel: `Was due ${short}` };
  if (dueDate < today) return { label: `Overdue, ${short}`, tone: "overdue" as DueTone, srLabel: `Overdue, was due ${short}` };
  if (dueDate === today) return { label: "Due today", tone: "today" as DueTone, srLabel: "Due today" };
  if (dueDate === addDays(today, 1)) return { label: "Tomorrow", tone: "soon" as DueTone, srLabel: "Due tomorrow" };
  return { label: short, tone: "later" as DueTone, srLabel: `Due ${short}` };
}
