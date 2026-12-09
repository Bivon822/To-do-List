import { NextResponse } from "next/server";
import { notFound, parseBody, withUser } from "@/lib/api";
import { deleteItem, updateItem } from "@/lib/data/items";
import { updateItemSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ itemId: string }> };

export const PATCH = withUser<Ctx>(async (req, user, { params }) => {
  const { itemId } = await params;
  const body = await parseBody(req, updateItemSchema);
  if (!body.ok) return body.response;
  const item = await updateItem(user.id, itemId, body.data);
  return item ? NextResponse.json({ item }) : notFound();
});

export const DELETE = withUser<Ctx>(async (_req, user, { params }) => {
  const { itemId } = await params;
  return (await deleteItem(user.id, itemId)) ? new Response(null, { status: 204 }) : notFound();
});
