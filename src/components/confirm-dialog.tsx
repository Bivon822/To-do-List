"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";

type ConfirmOptions = {
  title: string;
  body?: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
};

const ConfirmContext = createContext<(o: ConfirmOptions) => Promise<boolean>>(async () => false);

/** `const ok = await confirm({...})` — an accessible modal built on the native <dialog>. */
export function useConfirm() {
  return useContext(ConfirmContext);
}

export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const resolver = useRef<((v: boolean) => void) | null>(null);
  const [opts, setOpts] = useState<ConfirmOptions | null>(null);

  const confirm = useCallback((o: ConfirmOptions) => {
    setOpts(o);
    // Open after React has rendered the new content.
    requestAnimationFrame(() => dialogRef.current?.showModal());
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
    });
  }, []);

  const close = (result: boolean) => {
    dialogRef.current?.close();
    resolver.current?.(result);
    resolver.current = null;
  };

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <dialog
        ref={dialogRef}
        aria-labelledby="confirm-title"
        aria-describedby={opts?.body ? "confirm-body" : undefined}
        onCancel={(e) => {
          e.preventDefault();
          close(false);
        }}
        onClick={(e) => {
          if (e.target === dialogRef.current) close(false);
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-line bg-surface p-0 text-ink shadow-2xl"
      >
        {opts && (
          <div className="p-6">
            <h2 id="confirm-title" className="text-lg font-semibold tracking-tight">
              {opts.title}
            </h2>
            {opts.body && (
              <div id="confirm-body" className="mt-2 text-[15px] leading-relaxed text-ink-muted">
                {opts.body}
              </div>
            )}
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                autoFocus
                onClick={() => close(false)}
                className="rounded-lg border border-line-strong px-4 py-2.5 text-sm font-semibold hover:bg-surface-2"
              >
                {opts.cancelLabel ?? "Cancel"}
              </button>
              <button
                onClick={() => close(true)}
                className={`rounded-lg px-4 py-2.5 text-sm font-semibold ${
                  opts.destructive
                    ? "bg-danger text-white hover:opacity-90"
                    : "bg-accent text-accent-ink hover:bg-accent-hover"
                }`}
              >
                {opts.confirmLabel}
              </button>
            </div>
          </div>
        )}
      </dialog>
    </ConfirmContext.Provider>
  );
}
