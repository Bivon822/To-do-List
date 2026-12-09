import { NextResponse } from "next/server";
import { notFound, parseBody, withUser } from "@/lib/api";
import { createItem, getItemsForList } from "@/lib/data/items";
import { createItemSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ listId: string }> };

export const GET = withUser<Ctx>(async (_req, user, { params }) => {
  const { listId } = await params;
  const items = await getItemsForList(user.id, listId);
  return items ? NextResponse.json({ items }) : notFound();
});

export const POST = withUser<Ctx>(async (req, user, { params }) => {
  const { listId } = await params;
  const body = await parseBody(req, createItemSchema);
  if (!body.ok) return body.response;
  const item = await createItem(user.id, listId, body.data);
  return item ? NextResponse.json({ item }, { status: 201 }) : notFound();
});
