"use client";

import { useEffect, useRef, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { CalendarDays, CircleAlert, Clock, GripVertical, Pencil, Trash2, X } from "lucide-react";
import { TickBox } from "@/components/tick-box";
import { describeDue, type DueTone } from "@/lib/client/dates";
import type { ItemDTO } from "@/lib/data/items";

export type ClientItem = ItemDTO & { pending?: boolean };

type RowProps = {
  item: ClientItem;
  today: string | null;
  onToggle: (item: ClientItem) => void;
  onSave: (item: ClientItem, patch: { text: string; dueDate: string | null }) => Promise<boolean>;
  onDelete: (item: ClientItem) => void;
};

const toneClass: Record<DueTone, string> = {
  overdue: "bg-danger-soft text-danger",
  today: "bg-warn-soft text-warn",
  soon: "bg-accent-soft text-accent-text",
  later: "bg-surface-2 text-ink-muted",
  done: "text-ink-faint",
};

const toneIcon: Record<DueTone, typeof CalendarDays> = {
  overdue: CircleAlert,
  today: Clock,
  soon: CalendarDays,
  later: CalendarDays,
  done: CalendarDays,
};

export function DueChip({ item, today }: { item: ClientItem; today: string | null }) {
  const due = describeDue(item.dueDate, today, item.done);
  if (!due) return null;
  const Icon = toneIcon[due.tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold ${toneClass[due.tone]}`}
    >
      <Icon size={13} aria-hidden />
      <span aria-hidden>{due.label}</span>
      <span className="sr-only">{due.srLabel}</span>
    </span>
  );
}

function EditForm({
  item,
  onSave,
  onCancel,
}: {
  item: ClientItem;
  onSave: (patch: { text: string; dueDate: string | null }) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [text, setText] = useState(item.text);
  const [dueDate, setDueDate] = useState(item.dueDate ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setError("Write something, or delete the item instead.");
      return;
    }
    setSaving(true);
    const ok = await onSave({ text: trimmed, dueDate: dueDate || null });
    setSaving(false);
    if (ok) onCancel();
  }

  return (
    <form
      onSubmit={submit}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.stopPropagation();
          onCancel();
        }
      }}
      className="min-w-0 flex-1 py-1"
      noValidate
    >
      <label htmlFor={`edit-${item.id}`} className="sr-only">
        Item text
      </label>
      <input
        id={`edit-${item.id}`}
        ref={inputRef}
        value={text}
        maxLength={500}
        onChange={(e) => {
          setText(e.target.value);
          setError(null);
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `edit-${item.id}-error` : undefined}
        className="w-full rounded-lg border border-accent bg-surface px-3 py-2 text-[15px] focus:outline-none focus:ring-2 focus:ring-accent/25"
      />
      {error && (
        <p id={`edit-${item.id}-error`} className="mt-1 text-[13px] font-medium text-danger">
          {error}
        </p>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-2 text-sm text-ink-muted">
          <span>Due</span>
          <input
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="rounded-lg border border-line-strong bg-surface px-2 py-1.5 text-sm text-ink focus:border-accent focus:outline-none"
          />
        </label>
        {dueDate && (
          <button
            type="button"
            onClick={() => setDueDate("")}
            className="text-sm font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline"
          >
            Remove date
          </button>
        )}
        <span className="flex-1" />
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg px-3 py-1.5 text-sm font-semibold text-ink-muted hover:bg-surface-2 hover:text-ink"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-accent-ink hover:bg-accent-hover disabled:opacity-70"
        >
          {saving ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}

function RowBody({
  item,
  today,
  onToggle,
  onSave,
  onDelete,
  handle,
}: RowProps & { handle?: React.ReactNode }) {
  const [editing, setEditing] = useState(false);
  const editButtonRef = useRef<HTMLButtonElement>(null);

  const stopEditing = () => {
    setEditing(false);
    requestAnimationFrame(() => editButtonRef.current?.focus());
  };

  return (
    <div data-done={item.done} className="group relative flex items-center gap-2 px-2 py-2 sm:gap-3 sm:px-4">
      {/* Drag handle: in the row on phones, in the left gutter on larger screens. */}
      <div className="flex w-5 shrink-0 items-center justify-center sm:absolute sm:-left-8 sm:top-1/2 sm:w-6 sm:-translate-y-1/2">
        {handle}
      </div>
      <div className="flex h-10 shrink-0 items-center self-start">
        <TickBox
          checked={item.done}
          onChange={() => onToggle(item)}
          label={item.text}
          disabled={item.pending}
        />
      </div>

      {editing ? (
        <EditForm item={item} onSave={(patch) => onSave(item, patch)} onCancel={stopEditing} />
      ) : (
        <>
          <div className="min-w-0 flex-1 py-2 sm:flex sm:items-center sm:gap-3">
            <button
              type="button"
              disabled={item.pending}
              onClick={() => setEditing(true)}
              className="block min-w-0 flex-1 cursor-text text-left"
              aria-label={`Edit "${item.text}"`}
            >
              <span className="strike break-words text-[15px] leading-6">{item.text}</span>
            </button>
            {item.dueDate && (
              <div className="mt-1 shrink-0 sm:mt-0">
                <DueChip item={item} today={today} />
              </div>
            )}
          </div>
          <div className="flex h-10 shrink-0 items-center gap-0.5 self-start sm:w-0 sm:overflow-hidden sm:opacity-0 sm:transition-opacity sm:group-hover:w-auto sm:group-hover:opacity-100 sm:group-focus-within:w-auto sm:group-focus-within:opacity-100">
            <button
              ref={editButtonRef}
              type="button"
              disabled={item.pending}
              onClick={() => setEditing(true)}
              aria-label={`Edit "${item.text}"`}
              className="flex size-9 items-center justify-center rounded-lg text-ink-muted hover:bg-surface-2 hover:text-ink"
            >
              <Pencil size={16} aria-hidden />
            </button>
            <button
              type="button"
              disabled={item.pending}
              onClick={() => onDelete(item)}
              aria-label={`Delete "${item.text}"`}
              className="flex size-9 items-center justify-center rounded-lg text-ink-muted hover:bg-danger-soft hover:text-danger"
            >
              <Trash2 size={16} aria-hidden />
            </button>
          </div>
        </>
      )}
    </div>
  );
}

export function SortableItemRow(props: RowProps) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: props.item.id, disabled: props.item.pending });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={`relative ${isDragging ? "z-10 rounded-xl bg-surface shadow-lg ring-1 ring-line" : ""}`}
    >
      <RowBody
        {...props}
        handle={
          <button
            type="button"
            ref={setActivatorNodeRef}
            {...attributes}
            {...listeners}
            aria-label={`Reorder "${props.item.text}". Press space to pick up, arrow keys to move.`}
            className="flex h-9 w-6 cursor-grab touch-none items-center justify-center rounded-md text-ink-faint hover:text-ink-muted active:cursor-grabbing sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 [li:hover_&]:opacity-100"
          >
            <GripVertical size={16} aria-hidden />
          </button>
        }
      />
    </li>
  );
}

export function ItemRow(props: RowProps) {
  return (
    <li className="relative">
      <RowBody {...props} />
    </li>
  );
}

export function ClearDateButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Remove due date"
      className="flex size-5 items-center justify-center rounded text-ink-muted hover:text-ink"
    >
      <X size={14} aria-hidden />
    </button>
  );
}
