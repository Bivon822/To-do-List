"use client";

type Props = {
  checked: boolean;
  onChange: () => void;
  label: string;
  disabled?: boolean;
  tabIndex?: number;
};

/** Round checkbox whose tick is drawn when checked. A real checkbox for keyboard and screen readers. */
export function TickBox({ checked, onChange, label, disabled, tabIndex }: Props) {
  return (
    <label
      data-done={checked}
      className="relative inline-flex size-7 shrink-0 cursor-pointer items-center justify-center has-[:disabled]:cursor-default"
    >
      <input
        type="checkbox"
        className="peer absolute inset-0 cursor-pointer opacity-0 disabled:cursor-default"
        checked={checked}
        onChange={onChange}
        disabled={disabled}
        tabIndex={tabIndex}
        aria-label={checked ? `Mark "${label}" as not done` : `Mark "${label}" as done`}
      />
      <span
        aria-hidden
        className={`tick-box flex size-[22px] items-center justify-center rounded-full border-[1.5px] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--focus)] ${
          checked
            ? "border-accent bg-accent"
            : "border-line-strong bg-surface peer-hover:border-accent"
        }`}
      >
        <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
          <path
            className="tick-mark"
            d="M2.2 6.3l2.4 2.4 5.2-5.4"
            stroke="var(--accent-ink)"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
    </label>
  );
}
