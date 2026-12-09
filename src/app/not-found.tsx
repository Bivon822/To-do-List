import Link from "next/link";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <Logo />
      <h1 className="mt-10 text-2xl font-semibold tracking-tight">This page doesn&apos;t exist</h1>
      <p className="mt-2 text-ink-muted">
        The link may be wrong, or the list may have been deleted.
      </p>
      <Link
        href="/lists"
        className="mt-6 inline-flex w-fit rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-accent-ink hover:bg-accent-hover"
      >
        Go to my lists
      </Link>
    </main>
  );
}
