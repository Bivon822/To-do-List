import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { uuidSchema } from "@/lib/validation";

/**
 * Every function here takes the current user's id and scopes its query to it.
 * That is what guarantees one user can never read or change another user's lists,
 * however the URL or API request is edited.
 */

export type ListSummary = {
  id: string;
  name: string;
  openCount: number;
  totalCount: number;
  createdAt: string;
};

const isUuid = (id: string) => uuidSchema.safeParse(id).success;

export async function getListsForUser(userId: string): Promise<ListSummary[]> {
  const { lists, items } = schema;
  const rows = await getDb()
    .select({
      id: lists.id,
      name: lists.name,
      createdAt: lists.createdAt,
      openCount: sql<number>`count(${items.id}) filter (where ${items.done} = false)`.mapWith(Number),
      totalCount: sql<number>`count(${items.id})`.mapWith(Number),
    })
    .from(lists)
    .leftJoin(items, eq(items.listId, lists.id))
    .where(eq(lists.userId, userId))
    .groupBy(lists.id)
    .orderBy(asc(lists.createdAt), asc(lists.id));

  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }));
}

export async function getListForUser(userId: string, listId: string) {
  if (!isUuid(listId)) return null;
  const rows = await getDb()
    .select({ id: schema.lists.id, name: schema.lists.name })
    .from(schema.lists)
    .where(and(eq(schema.lists.id, listId), eq(schema.lists.userId, userId)))
    .limit(1);
  return rows[0] ?? null;
}

export async function createList(userId: string, name: string): Promise<ListSummary> {
  const [row] = await getDb()
    .insert(schema.lists)
    .values({ userId, name })
    .returning({ id: schema.lists.id, name: schema.lists.name, createdAt: schema.lists.createdAt });
  return { ...row, createdAt: row.createdAt.toISOString(), openCount: 0, totalCount: 0 };
}

export async function renameList(userId: string, listId: string, name: string) {
  if (!isUuid(listId)) return null;
  const [row] = await getDb()
    .update(schema.lists)
    .set({ name })
    .where(and(eq(schema.lists.id, listId), eq(schema.lists.userId, userId)))
    .returning({ id: schema.lists.id, name: schema.lists.name });
  return row ?? null;
}

export async function deleteList(userId: string, listId: string) {
  if (!isUuid(listId)) return false;
  const rows = await getDb()
    .delete(schema.lists)
    .where(and(eq(schema.lists.id, listId), eq(schema.lists.userId, userId)))
    .returning({ id: schema.lists.id });
  return rows.length > 0;
}
