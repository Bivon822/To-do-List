import { requireUser } from "@/lib/auth/session";
import { getListsForUser } from "@/lib/data/lists";
import { ListsProvider } from "@/components/lists-context";
import { ToastProvider } from "@/components/toast";
import { ConfirmProvider } from "@/components/confirm-dialog";
import { AppShell } from "@/components/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const lists = await getListsForUser(user.id);

  return (
    <ToastProvider>
      <ConfirmProvider>
        <ListsProvider initial={lists}>
          <AppShell user={user}>{children}</AppShell>
        </ListsProvider>
      </ConfirmProvider>
    </ToastProvider>
  );
}
