"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { restrictToParentElement, restrictToVerticalAxis } from "@dnd-kit/modifiers";
import { CalendarDays, ChevronLeft, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { useLists } from "@/components/lists-context";
import { useToast } from "@/components/toast";
import { useConfirm } from "@/components/confirm-dialog";
import { Menu } from "@/components/menu";
import { api } from "@/lib/client/api";
import { describeDue, localToday } from "@/lib/client/dates";
import type { ItemDTO } from "@/lib/data/items";
import { ClearDateButton, ItemRow, SortableItemRow, type ClientItem } from "./item-row";

type Filter = "all" | "open" | "done";

/** Open items are shown in these groups, in this order. Manual order is kept inside each group. */
type GroupKey = "overdue" | "today" | "upcoming" | "anytime";
const GROUPS: { key: GroupKey; label: string }[] = [
  { key: "overdue", label: "Overdue" },
  { key: "today", label: "Today" },
  { key: "upcoming", label: "Coming up" },
  { key: "anytime", label: "Anytime" },
];

function groupFor(item: ClientItem, today: string | null): GroupKey {
  if (!item.dueDate) return "anytime";
  if (!today) return "upcoming";
  if (item.dueDate < today) return "overdue";
  if (item.dueDate === today) return "today";
  return "upcoming";
}

/** "Friday, 11 December" for the page eyebrow. */
function longDate(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" });
}

const sectionHeading = "mb-2 px-1 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted";
const card = "divide-y divide-line rounded-xl border border-line bg-surface shadow-[0_1px_2px_rgb(0_0_0/0.03)]";

let tempCounter = 0;

/* ------------------------------ List title ------------------------------ */

/** Inline-editable list title. Returns the node plus a `start` function for the menu. */
function useListTitle({ listId, name }: { listId: string; name: string }) {
  const { renameList } = useLists();
  const toast = useToast();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  const [error, setError] = useState<string | null>(null);
  const titleButtonRef = useRef<HTMLButtonElement>(null);

  const start = () => {
    setValue(name);
    setError(null);
    setEditing(true);
  };
  const stop = () => {
    setEditing(false);
    requestAnimationFrame(() => titleButtonRef.current?.focus());
  };

  async function save() {
    const trimmed = value.trim();
    if (!trimmed) {
      setError("Give the list a name.");
      return;
    }
    if (trimmed === name) return stop();
    stop();
    try {
      await renameList(listId, trimmed);
      toast({ message: "List renamed." });
    } catch (err) {
      toast({ message: (err as Error).message, tone: "error" });
    }
  }

  return { start, node: editing ? (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save();
      }}
      className="flex-1"
      noValidate
    >
      <label htmlFor="list-name" className="sr-only">
        List name
      </label>
      <input
        id="list-name"
        autoFocus
        value={value}
        maxLength={80}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          setValue(e.target.value);
          setError(null);
        }}
        onBlur={save}
        onKeyDown={(e) => {
          if (e.key === "Escape") stop();
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "list-name-error" : "list-name-hint"}
        className="-ml-2 w-full rounded-lg border border-accent bg-surface px-2 py-0.5 text-[30px] font-bold tracking-[-0.03em] focus:outline-none focus:ring-2 focus:ring-accent/25 sm:text-[40px]"
      />
      {error ? (
        <p id="list-name-error" className="mt-1 text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : (
        <p id="list-name-hint" className="mt-1 text-[13px] text-ink-muted">
          Press Enter to save, Escape to cancel.
        </p>
      )}
    </form>
  ) : (
    <h1 className="min-w-0 flex-1">
      <button
        ref={titleButtonRef}
        onClick={start}
        title="Rename list"
        className="group/title -ml-2 flex max-w-full items-center gap-2 rounded-lg px-2 py-0.5 text-left hover:bg-surface-2"
      >
        <span className="break-words text-[30px] font-bold leading-tight tracking-[-0.03em] sm:text-[40px]">
          {name}
        </span>
        <Pencil
          size={16}
          aria-hidden
          className="shrink-0 text-ink-faint opacity-0 transition-opacity group-hover/title:opacity-100"
        />
        <span className="sr-only">(rename)</span>
      </button>
    </h1>
  ) };
}

/* ------------------------------ Add item ------------------------------ */

function AddItemForm({ onAdd }: { onAdd: (text: string, dueDate: string | null) => Promise<boolean> }) {
  const [text, setText] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [showDate, setShowDate] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const dateRef = useRef<HTMLInputElement>(null);
  const [today, setToday] = useState<string | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setToday(localToday()), []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setError("Type what you need to do, then press Enter.");
      inputRef.current?.focus();
      return;
    }
    setText("");
    setDueDate("");
    setShowDate(false);
    setError(null);
    inputRef.current?.focus();
    const ok = await onAdd(trimmed, dueDate || null);
    if (!ok) setText(trimmed);
  }

  const due = describeDue(dueDate || null, today, false);

  return (
    <form onSubmit={submit} noValidate>
      <div
        className={`flex items-center gap-2 rounded-xl border bg-surface py-2 pl-4 pr-2 shadow-[0_1px_3px_rgb(0_0_0/0.05)] transition-colors focus-within:ring-2 ${
          error ? "border-danger focus-within:ring-danger/25" : "border-line-strong focus-within:border-accent focus-within:ring-accent/20"
        }`}
      >
        <Plus size={20} className="shrink-0 text-ink-faint" aria-hidden />
        <label htmlFor="new-item" className="sr-only">
          New item
        </label>
        <input
          id="new-item"
          ref={inputRef}
          value={text}
          maxLength={500}
          autoComplete="off"
          onChange={(e) => {
            setText(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Add an item, e.g. Pay school fees Friday"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "new-item-error" : undefined}
          className="min-w-0 flex-1 bg-transparent py-1.5 text-[16px] placeholder:text-ink-muted focus:outline-none"
        />
        {showDate ? (
          <span className="flex items-center gap-1">
            <label htmlFor="new-item-date" className="sr-only">
              Due date
            </label>
            <input
              id="new-item-date"
              ref={dateRef}
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-[8.5rem] rounded-lg border border-line-strong bg-surface px-2 py-1.5 text-sm focus:border-accent focus:outline-none"
            />
            <ClearDateButton
              onClick={() => {
                setDueDate("");
                setShowDate(false);
                inputRef.current?.focus();
              }}
            />
          </span>
        ) : (
          <button
            type="button"
            onClick={() => {
              setShowDate(true);
              requestAnimationFrame(() => {
                dateRef.current?.focus();
                try {
                  dateRef.current?.showPicker();
                } catch {}
              });
            }}
            aria-label="Add a due date"
            title="Add a due date"
            className="flex h-10 shrink-0 items-center gap-2 rounded-lg border border-line px-3 text-sm font-medium text-ink hover:bg-surface-2"
          >
            <CalendarDays size={16} aria-hidden />
            <span className="hidden sm:inline">Due date</span>
          </button>
        )}
        <button
          type="submit"
          className="h-10 shrink-0 rounded-lg bg-accent px-5 text-[15px] font-bold text-accent-ink hover:bg-accent-hover"
        >
          Add
        </button>
      </div>
      {error ? (
        <p id="new-item-error" className="mt-1.5 px-1 text-[13px] font-medium text-danger">
          {error}
        </p>
      ) : due ? (
        <p className="mt-1.5 px-1 text-[13px] text-ink-muted">Will be due: {due.srLabel.replace(/^Due /, "")}</p>
      ) : null}
    </form>
  );
}

/* ------------------------------ Filters ------------------------------ */

function FilterTabs({
  filter,
  setFilter,
  counts,
}: {
  filter: Filter;
  setFilter: (f: Filter) => void;
  counts: Record<Filter, number>;
}) {
  const options: { value: Filter; label: string }[] = [
    { value: "all", label: "All" },
    { value: "open", label: "Open" },
    { value: "done", label: "Done" },
  ];
  return (
    <div role="group" aria-label="Show items" className="inline-flex rounded-xl bg-line/60 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          aria-pressed={filter === o.value}
          onClick={() => setFilter(o.value)}
          className={`rounded-lg px-4 py-1.5 text-sm transition-colors ${
            filter === o.value ? "bg-surface font-semibold text-ink shadow-sm" : "font-medium text-ink-muted hover:text-ink"
          }`}
        >
          {o.label} <span className="font-normal tabular-nums text-ink-muted">{counts[o.value]}</span>
        </button>
      ))}
    </div>
  );
}

/* ------------------------------ List view ------------------------------ */

export function ListView({ listId, initialItems }: { listId: string; initialItems: ItemDTO[] }) {
  const { lists, setCounts, deleteList } = useLists();
  const toast = useToast();
  const confirm = useConfirm();
  const router = useRouter();
  const list = lists.find((l) => l.id === listId);
  const name = list?.name ?? "";

  const [items, setItems] = useState<ClientItem[]>(initialItems);
  const [filter, setFilter] = useState<Filter>("all");
  const [today, setToday] = useState<string | null>(null);
  // Dates are judged in the browser's timezone, so compute "today" after mount.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setToday(localToday()), []);

  const openItems = useMemo(() => items.filter((i) => !i.done), [items]);
  const doneItems = useMemo(() => items.filter((i) => i.done), [items]);
  const overdueCount = today ? openItems.filter((i) => i.dueDate && i.dueDate < today).length : 0;
  const groups = useMemo(() => {
    const byKey = new Map<GroupKey, ClientItem[]>(GROUPS.map((g) => [g.key, []]));
    for (const item of openItems) byKey.get(groupFor(item, today))!.push(item);
    return GROUPS.map((g) => ({ ...g, items: byKey.get(g.key)! })).filter((g) => g.items.length > 0);
  }, [openItems, today]);
  function groupItemsOf(id: string | number) {
    return groups.find((g) => g.items.some((i) => i.id === id))?.items ?? [];
  }
  function groupOfId(id: string | number) {
    return groups.find((g) => g.items.some((i) => i.id === id))?.key;
  }
  function positionOf(id: string | number) {
    return groupItemsOf(id).findIndex((i) => i.id === id) + 1;
  }
  function groupSize(id: string | number) {
    return groupItemsOf(id).length;
  }

  useEffect(() => {
    setCounts(listId, openItems.length, items.length);
  }, [listId, openItems.length, items.length, setCounts]);

  const title = useListTitle({ listId, name });

  const fail = (err: unknown) => toast({ message: (err as Error).message, tone: "error" });
  const patchLocal = (id: string, patch: Partial<ClientItem>) =>
    setItems((all) => all.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  /* ---- mutations (optimistic, rolled back on failure) ---- */

  async function addItem(text: string, dueDate: string | null) {
    const tempId = `temp-${++tempCounter}`;
    const position = items.reduce((m, i) => Math.max(m, i.position), -1) + 1;
    const temp: ClientItem = {
      id: tempId,
      listId,
      text,
      dueDate,
      done: false,
      position,
      createdAt: new Date().toISOString(),
      pending: true,
    };
    setItems((all) => [...all, temp]);
    if (filter === "done") setFilter("all");
    try {
      const { item } = await api<{ item: ItemDTO }>(`/api/lists/${listId}/items`, {
        method: "POST",
        body: { text, dueDate },
      });
      setItems((all) => all.map((i) => (i.id === tempId ? item : i)));
      return true;
    } catch (err) {
      setItems((all) => all.filter((i) => i.id !== tempId));
      fail(err);
      return false;
    }
  }

  async function toggle(item: ClientItem) {
    const done = !item.done;
    patchLocal(item.id, { done });
    try {
      await api(`/api/items/${item.id}`, { method: "PATCH", body: { done } });
    } catch (err) {
      patchLocal(item.id, { done: item.done });
      fail(err);
    }
  }

  async function save(item: ClientItem, patch: { text: string; dueDate: string | null }) {
    patchLocal(item.id, patch);
    try {
      await api(`/api/items/${item.id}`, { method: "PATCH", body: patch });
      return true;
    } catch (err) {
      patchLocal(item.id, { text: item.text, dueDate: item.dueDate });
      fail(err);
      return false;
    }
  }

  async function restore(item: ClientItem) {
    try {
      const { item: restored } = await api<{ item: ItemDTO }>(`/api/lists/${listId}/items`, {
        method: "POST",
        body: { text: item.text, dueDate: item.dueDate, done: item.done, position: item.position },
      });
      setItems((all) => [...all, restored].sort((a, b) => a.position - b.position));
    } catch (err) {
      fail(err);
    }
  }

  async function remove(item: ClientItem) {
    const snapshot = items;
    setItems((all) => all.filter((i) => i.id !== item.id));
    try {
      await api(`/api/items/${item.id}`, { method: "DELETE" });
      toast({ message: "Item deleted.", action: { label: "Undo", onClick: () => restore(item) } });
    } catch (err) {
      setItems(snapshot);
      fail(err);
    }
  }

  async function clearCompleted() {
    const n = doneItems.length;
    const ok = await confirm({
      title: `Clear ${n} completed ${n === 1 ? "item" : "items"}?`,
      body: "They'll be deleted from this list. Open items stay as they are.",
      confirmLabel: "Clear completed",
      destructive: true,
    });
    if (!ok) return;
    const snapshot = items;
    setItems((all) => all.filter((i) => !i.done));
    try {
      await api(`/api/lists/${listId}/items/clear-completed`, { method: "POST" });
      toast({ message: `Cleared ${n} completed ${n === 1 ? "item" : "items"}.` });
      if (filter === "done") setFilter("all");
    } catch (err) {
      setItems(snapshot);
      fail(err);
    }
  }

  async function removeList() {
    const total = items.length;
    const ok = await confirm({
      title: `Delete "${name}"?`,
      body:
        total > 0
          ? `This deletes the list and its ${total} ${total === 1 ? "item" : "items"}. You can't undo this.`
          : "This deletes the list. You can't undo this.",
      confirmLabel: "Delete list",
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteList(listId);
      toast({ message: `Deleted "${name}".` });
      router.replace("/lists");
    } catch (err) {
      fail(err);
    }
  }

  /* ---- drag and drop (open items only) ---- */

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  async function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    // Items can only be reordered within their own group.
    if (groupOfId(active.id) !== groupOfId(over.id)) return;
    const from = openItems.findIndex((i) => i.id === active.id);
    const to = openItems.findIndex((i) => i.id === over.id);
    if (from < 0 || to < 0) return;

    const snapshot = items;
    const reorderedOpen = arrayMove(openItems, from, to);
    const next = [...reorderedOpen, ...doneItems].map((item, position) => ({ ...item, position }));
    setItems(next);
    if (next.some((i) => i.pending)) return;
    try {
      await api(`/api/lists/${listId}/items/reorder`, {
        method: "POST",
        body: { orderedIds: next.map((i) => i.id) },
      });
    } catch (err) {
      setItems(snapshot);
      fail(err);
    }
  }

  const rowProps = { today, onToggle: toggle, onSave: save, onDelete: remove };
  const canDrag = openItems.length > 1 && !openItems.some((i) => i.pending);
  const showOpen = filter !== "done";
  const showDone = filter !== "open";

  const groupSections = groups.map((g) => {
    const sortable = canDrag && g.items.length > 1;
    const list = (
      <ul aria-label={`${g.label} items`} className={card}>
        {g.items.map((item) =>
          sortable ? (
            <SortableItemRow key={item.id} item={item} {...rowProps} />
          ) : (
            <ItemRow key={item.id} item={item} {...rowProps} />
          ),
        )}
      </ul>
    );
    return (
      <section key={g.key} aria-labelledby={`group-${g.key}`} className="mt-6 first:mt-0">
        <h2 id={`group-${g.key}`} className={sectionHeading}>
          {g.label} <span className="ml-1.5 tabular-nums">{g.items.length}</span>
        </h2>
        {sortable ? (
          <SortableContext items={g.items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
            {list}
          </SortableContext>
        ) : (
          list
        )}
      </section>
    );
  });

  const openSection =
    groups.length === 0 ? null : canDrag ? (
      <DndContext
        id={`dnd-${listId}`}
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis, restrictToParentElement]}
        onDragEnd={onDragEnd}
        accessibility={{
          announcements: {
            onDragStart: ({ active }) => `Picked up ${itemName(active.id)}.`,
            onDragOver: ({ active, over }) =>
              over && groupOfId(active.id) === groupOfId(over.id)
                ? `${itemName(active.id)} is now at position ${positionOf(over.id)} of ${groupSize(over.id)}.`
                : "",
            onDragEnd: ({ active, over }) =>
              over && groupOfId(active.id) === groupOfId(over.id)
                ? `Dropped ${itemName(active.id)} at position ${positionOf(over.id)}.`
                : "Reorder cancelled.",
            onDragCancel: () => "Reorder cancelled.",
          },
        }}
      >
        {groupSections}
      </DndContext>
    ) : (
      groupSections
    );

  function itemName(id: string | number) {
    const it = items.find((i) => i.id === id);
    return it ? `"${it.text}"` : "item";
  }

  const progress = items.length ? Math.round((doneItems.length / items.length) * 100) : 0;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-28 pt-6 sm:px-10 md:pt-12">
      <Link
        href="/lists"
        className="-ml-1 mb-3 inline-flex items-center gap-0.5 rounded-md py-1 pr-2 text-sm font-medium text-accent-text md:hidden"
      >
        <ChevronLeft size={18} aria-hidden />
        Lists
      </Link>

      <div className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="mb-1 min-h-4 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
            {today ? longDate(today) : ""}
          </p>
          <div className="flex">{title.node}</div>
        </div>
        <Menu
          label="List options"
          triggerClassName="flex size-10 items-center justify-center rounded-lg border border-line bg-surface text-ink-muted hover:bg-surface-2 hover:text-ink"
          trigger={<MoreHorizontal size={20} aria-hidden />}
          items={[
            { label: "Rename list", icon: <Pencil size={16} aria-hidden />, onSelect: title.start },
            { label: "Delete list", icon: <Trash2 size={16} aria-hidden />, onSelect: removeList, destructive: true },
          ]}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-muted">
        <p aria-live="polite" className="flex gap-4">
          <span>
            <span className="font-bold text-ink tabular-nums">{openItems.length}</span> open
          </span>
          <span>
            <span className="font-bold text-ink tabular-nums">{doneItems.length}</span> done
          </span>
          {overdueCount > 0 && (
            <span className="text-danger">
              <span className="font-bold tabular-nums">{overdueCount}</span> overdue
            </span>
          )}
        </p>
        {items.length > 0 && (
          <div className="flex min-w-40 flex-1 items-center gap-3">
            <div
              className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"
              role="progressbar"
              aria-label="Items done"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="h-full rounded-full bg-accent transition-[width] duration-300" style={{ width: `${progress}%` }} />
            </div>
            <span aria-hidden className="w-9 text-right font-medium tabular-nums text-ink">
              {progress}%
            </span>
          </div>
        )}
      </div>

      <div className="mt-6">
        <AddItemForm onAdd={addItem} />
      </div>

      {items.length === 0 ? (
        <div className={`mt-10 px-6 py-12 text-center ${card}`}>
          <p className="text-[17px] font-semibold">Nothing on this list yet</p>
          <p className="mt-1 text-ink-muted">Add your first item above. Tick it off when it&apos;s done.</p>
        </div>
      ) : (
        <>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
            <FilterTabs
              filter={filter}
              setFilter={setFilter}
              counts={{ all: items.length, open: openItems.length, done: doneItems.length }}
            />
            {doneItems.length > 0 && (
              <button
                onClick={clearCompleted}
                className="rounded-lg px-2 py-1.5 text-sm font-medium text-ink underline underline-offset-4 hover:text-danger"
              >
                Clear completed
              </button>
            )}
          </div>

          <div className="mt-6">
            {showOpen &&
              (openItems.length > 0 ? (
                openSection
              ) : filter === "open" ? (
                <p className="py-8 text-center text-ink-muted">Everything here is done. Nice work.</p>
              ) : null)}

            {showDone && doneItems.length > 0 && (
              <section
                aria-labelledby="done-heading"
                className={filter === "all" && openItems.length > 0 ? "mt-8" : ""}
              >
                <h2 id="done-heading" className={sectionHeading}>
                  Completed <span className="ml-1.5 tabular-nums">{doneItems.length}</span>
                </h2>
                <ul aria-label="Completed items" className={card}>
                  {doneItems.map((item) => (
                    <ItemRow key={item.id} item={item} {...rowProps} />
                  ))}
                </ul>
              </section>
            )}

            {filter === "done" && doneItems.length === 0 && (
              <p className="py-8 text-center text-ink-muted">Nothing ticked off yet.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
