import { NextResponse } from "next/server";
import { jsonError, notFound, parseBody, withUser } from "@/lib/api";
import { reorderItems } from "@/lib/data/items";
import { reorderSchema } from "@/lib/validation";

type Ctx = { params: Promise<{ listId: string }> };

export const POST = withUser<Ctx>(async (req, user, { params }) => {
  const { listId } = await params;
  const body = await parseBody(req, reorderSchema);
  if (!body.ok) return body.response;
  const result = await reorderItems(user.id, listId, body.data.orderedIds);
  if (result === "not_found") return notFound();
  if (result === "mismatch") {
    return jsonError(409, "The list changed in another tab. Refresh to see the latest order.");
  }
  return NextResponse.json({ ok: true });
});
