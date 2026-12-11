import Link from "next/link";

export default function ListNotFound() {
  return (
    <div className="px-5 py-16 sm:px-10 md:px-16 md:py-24">
      <h1 className="text-[28px] font-semibold tracking-[-0.03em]">List not found</h1>
      <p className="mt-2 max-w-md text-ink-muted">
        It may have been deleted, or the link points to a list that isn&apos;t yours.
      </p>
      <Link href="/lists" className="mt-6 inline-block font-semibold text-accent-text underline-offset-4 hover:underline">
        Back to your lists
      </Link>
    </div>
  );
}
