import "server-only";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { getDb, schema } from "@/db";
import { uuidSchema } from "@/lib/validation";
import { getListForUser } from "./lists";

/** Items are owned through their list; every query checks that the list belongs to the user. */

export type ItemDTO = {
  id: string;
  listId: string;
  text: string;
  done: boolean;
  dueDate: string | null;
  position: number;
  createdAt: string;
};

const isUuid = (id: string) => uuidSchema.safeParse(id).success;

const itemColumns = {
  id: schema.items.id,
  listId: schema.items.listId,
  text: schema.items.text,
  done: schema.items.done,
  dueDate: schema.items.dueDate,
  position: schema.items.position,
  createdAt: schema.items.createdAt,
};

function toDTO(row: { createdAt: Date } & Omit<ItemDTO, "createdAt">): ItemDTO {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

/** Sub-query: ids of lists owned by the user. */
function ownedListIds(userId: string) {
  return getDb()
    .select({ id: schema.lists.id })
    .from(schema.lists)
    .where(eq(schema.lists.userId, userId));
}

export async function getItemsForList(userId: string, listId: string): Promise<ItemDTO[] | null> {
  const list = await getListForUser(userId, listId);
  if (!list) return null;
  const rows = await getDb()
    .select(itemColumns)
    .from(schema.items)
    .where(eq(schema.items.listId, listId))
    .orderBy(asc(schema.items.position), asc(schema.items.createdAt));
  return rows.map(toDTO);
}

export async function createItem(
  userId: string,
  listId: string,
  input: { text: string; dueDate?: string | null; done?: boolean; position?: number },
): Promise<ItemDTO | null> {
  const list = await getListForUser(userId, listId);
  if (!list) return null;
  const db = getDb();

  let position = input.position;
  if (position === undefined) {
    const [{ next }] = await db
      .select({ next: sql<number>`coalesce(max(${schema.items.position}) + 1, 0)`.mapWith(Number) })
      .from(schema.items)
      .where(eq(schema.items.listId, listId));
    position = next;
  }

  const [row] = await db
    .insert(schema.items)
    .values({
      listId,
      text: input.text,
      dueDate: input.dueDate ?? null,
      done: input.done ?? false,
      position,
    })
    .returning(itemColumns);
  return toDTO(row);
}

export async function updateItem(
  userId: string,
  itemId: string,
  patch: { text?: string; done?: boolean; dueDate?: string | null },
): Promise<ItemDTO | null> {
  if (!isUuid(itemId)) return null;
  const [row] = await getDb()
    .update(schema.items)
    .set(patch)
    .where(and(eq(schema.items.id, itemId), inArray(schema.items.listId, ownedListIds(userId))))
    .returning(itemColumns);
  return row ? toDTO(row) : null;
}

export async function deleteItem(userId: string, itemId: string) {
  if (!isUuid(itemId)) return false;
  const rows = await getDb()
    .delete(schema.items)
    .where(and(eq(schema.items.id, itemId), inArray(schema.items.listId, ownedListIds(userId))))
    .returning({ id: schema.items.id });
  return rows.length > 0;
}

export async function clearCompleted(userId: string, listId: string): Promise<number | null> {
  const list = await getListForUser(userId, listId);
  if (!list) return null;
  const rows = await getDb()
    .delete(schema.items)
    .where(and(eq(schema.items.listId, listId), eq(schema.items.done, true)))
    .returning({ id: schema.items.id });
  return rows.length;
}

/**
 * Saves a new order for a list's items. `orderedIds` must be exactly the list's items;
 * anything else (missing, extra or foreign ids) is rejected.
 */
export async function reorderItems(
  userId: string,
  listId: string,
  orderedIds: string[],
): Promise<"ok" | "not_found" | "mismatch"> {
  const list = await getListForUser(userId, listId);
  if (!list) return "not_found";
  const db = getDb();

  return db.transaction(async (tx) => {
    const current = await tx
      .select({ id: schema.items.id })
      .from(schema.items)
      .where(eq(schema.items.listId, listId))
      .for("update");
    const currentIds = new Set(current.map((r) => r.id));
    const unique = new Set(orderedIds);
    if (
      unique.size !== orderedIds.length ||
      unique.size !== currentIds.size ||
      orderedIds.some((id) => !currentIds.has(id))
    ) {
      return "mismatch";
    }
    if (orderedIds.length === 0) return "ok";

    // One UPDATE using a VALUES list instead of one query per item.
    const values = sql.join(
      orderedIds.map((id, i) => sql`(${id}::uuid, ${i}::int)`),
      sql`, `,
    );
    await tx.execute(sql`
      update ${schema.items} as i
      set position = v.pos, updated_at = now()
      from (values ${values}) as v(id, pos)
      where i.id = v.id and i.list_id = ${listId}
    `);
    return "ok";
  });
}
