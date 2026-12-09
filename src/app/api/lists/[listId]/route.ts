import { NextResponse } from "next/server";
import { notFound, parseBody, withUser } from "@/lib/api";
import { deleteList, getListForUser, renameList } from "@/lib/data/lists";
import { renameListSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ listId: string }> };

export const GET = withUser<Ctx>(async (_req, user, { params }) => {
  const { listId } = await params;
  const list = await getListForUser(user.id, listId);
  return list ? NextResponse.json({ list }) : notFound();
});

export const PATCH = withUser<Ctx>(async (req, user, { params }) => {
  const { listId } = await params;
  const body = await parseBody(req, renameListSchema);
  if (!body.ok) return body.response;
  const list = await renameList(user.id, listId, body.data.name);
  return list ? NextResponse.json({ list }) : notFound();
});

export const DELETE = withUser<Ctx>(async (_req, user, { params }) => {
  const { listId } = await params;
  return (await deleteList(user.id, listId)) ? new Response(null, { status: 204 }) : notFound();
});
