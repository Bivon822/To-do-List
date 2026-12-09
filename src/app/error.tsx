"use client";

export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <h1 className="text-2xl font-semibold tracking-tight">Something went wrong</h1>
      <p className="mt-2 text-ink-muted">
        The page couldn&apos;t load. Check your connection and try again.
      </p>
      <button
        onClick={reset}
        className="mt-6 w-fit rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink hover:bg-accent-hover"
      >
        Try again
      </button>
    </main>
  );
}
