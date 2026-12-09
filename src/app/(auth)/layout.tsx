import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { Logo } from "@/components/logo";
import { DemoList } from "./demo-list";

export default async function AuthLayout({ children }: { children: React.ReactNode }) {
  if (await getCurrentUser()) redirect("/lists");

  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <main className="flex flex-col px-6 py-8 sm:px-12">
        <Logo />
        <div className="flex flex-1 items-center">
          <div className="mx-auto w-full max-w-sm py-10">{children}</div>
        </div>
      </main>
      <aside
        aria-hidden="true"
        className="relative hidden overflow-hidden border-l border-line bg-surface-2 lg:flex lg:items-center lg:justify-center"
      >
        <DemoList />
      </aside>
    </div>
  );
}
