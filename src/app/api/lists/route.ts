import { NextResponse } from "next/server";
import { parseBody, withUser } from "@/lib/api";
import { createList, getListsForUser } from "@/lib/data/lists";
import { createListSchema } from "@/lib/validation";

export const GET = withUser(async (_req, user) => {
  return NextResponse.json({ lists: await getListsForUser(user.id) });
});

export const POST = withUser(async (req, user) => {
  const body = await parseBody(req, createListSchema);
  if (!body.ok) return body.response;
  const list = await createList(user.id, body.data.name);
  return NextResponse.json({ list }, { status: 201 });
});
