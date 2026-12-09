export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-2xl px-5 py-8 sm:px-8 md:py-12" aria-busy="true" aria-label="Loading list">
      <div className="h-9 w-48 animate-pulse rounded-lg bg-line" />
      <div className="mt-8 h-12 animate-pulse rounded-xl bg-line/70" />
      <div className="mt-6 space-y-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-11 animate-pulse rounded-lg bg-line/50" />
        ))}
      </div>
    </div>
  );
}
