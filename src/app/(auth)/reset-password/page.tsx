import type { Metadata } from "next";
import Link from "next/link";
import { ResetForm } from "./reset-form";

export const metadata: Metadata = { title: "Choose a new password" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await searchParams;
  if (!token || typeof token !== "string") {
    return (
      <>
        <h1 className="text-[30px] font-semibold leading-tight tracking-[-0.03em]">This link is incomplete</h1>
        <p className="mt-2 text-ink-muted">Open the link from your email again, or ask for a new one.</p>
        <Link href="/forgot-password" className="mt-6 inline-block font-medium text-accent-text underline-offset-4 hover:underline">
          Send a new reset link
        </Link>
      </>
    );
  }
  return <ResetForm token={token} />;
}
