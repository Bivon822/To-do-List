import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { Logo } from "@/components/logo";
import { DemoList } from "./demo-list";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/lists");

  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <main className="flex flex-col bg-surface px-6 py-8 sm:px-12">
        <Logo />
        <div className="flex flex-1 items-center">
          <div className="mx-auto w-full max-w-[400px] py-10">{children}</div>
        </div>
        <p className="max-w-sm text-[13px] leading-relaxed text-ink-muted">
          Your lists are saved to your account, so they&apos;re the same on your phone and your laptop.
        </p>
      </main>
      <aside
        aria-hidden="true"
        className="relative hidden overflow-hidden bg-accent-soft lg:flex lg:items-center lg:justify-center"
      >
        <DemoList />
      </aside>
    </div>
  );
}
