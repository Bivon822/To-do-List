import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { getListForUser } from "@/lib/data/lists";
import { getItemsForList } from "@/lib/data/items";
import { ListView } from "./list-view";

type Props = { params: Promise<{ listId: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const user = await requireUser();
  const { listId } = await params;
  const list = await getListForUser(user.id, listId);
  return { title: list?.name ?? "List not found" };
}

export default async function ListPage({ params }: Props) {
  const user = await requireUser();
  const { listId } = await params;
  // Both calls are scoped to the logged-in user: another user's list id gives a 404.
  const [list, items] = await Promise.all([getListForUser(user.id, listId), getItemsForList(user.id, listId)]);
  if (!list || !items) notFound();

  return <ListView key={list.id} listId={list.id} initialItems={items} />;
}
