import type { Metadata } from "next";
import { requireUser } from "@/lib/auth/session";
import { Flash } from "@/components/flash";
import { ListsHome } from "./lists-home";

export const metadata: Metadata = { title: "Your lists" };

export default async function ListsPage({
  searchParams,
}: {
  searchParams: Promise<{ reset?: string; welcome?: string }>;
}) {
  const user = await requireUser();
  const { reset } = await searchParams;
  const firstName = user.name ? user.name.split(/\s+/)[0] : null;

  return (
    <>
      <Flash message={reset ? "Password updated. You're logged in." : null} />
      <ListsHome firstName={firstName} />
    </>
  );
}
