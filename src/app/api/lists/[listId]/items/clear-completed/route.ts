import { NextResponse } from "next/server";
import { notFound, withUser } from "@/lib/api";
import { clearCompleted } from "@/lib/data/items";

type Ctx = { params: Promise<{ listId: string }> };

export const POST = withUser<Ctx>(async (_req, user, { params }) => {
  const { listId } = await params;
  const deleted = await clearCompleted(user.id, listId);
  return deleted === null ? notFound() : NextResponse.json({ deleted });
});
