/**
 * Creates (or resets) the demo account with sample lists and a mix of open and done items.
 *   npm run db:seed
 * Configure with SEED_EMAIL and SEED_PASSWORD; the defaults are below.
 */
import "dotenv/config";
import { eq } from "drizzle-orm";
import { closeDb, getDb, schema } from "../src/db";
import { hashPassword } from "../src/lib/auth/password";

const email = (process.env.SEED_EMAIL || "demo@tick.app").toLowerCase();
const password = process.env.SEED_PASSWORD || "TickDemo2026!";

function dayOffset(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

const data: { name: string; items: { text: string; done?: boolean; due?: number }[] }[] = [
  {
    name: "This week",
    items: [
      { text: "Renew car insurance", due: -1 },
      { text: "Send invoice to Wanjiru", due: 0 },
      { text: "Book flights for the December trip", due: 3 },
      { text: "Call the plumber about the kitchen tap" },
      { text: "Pay electricity bill", done: true },
      { text: "Return library books", done: true },
    ],
  },
  {
    name: "Groceries",
    items: [
      { text: "Eggs" },
      { text: "Spinach" },
      { text: "Coffee beans" },
      { text: "Milk", done: true },
      { text: "Bread", done: true },
    ],
  },
  {
    name: "Work",
    items: [
      { text: "Prepare slides for Monday stand-up", due: 1 },
      { text: "Review the onboarding doc" },
      { text: "Reply to client feedback", done: true },
    ],
  },
];

async function main() {
  const db = getDb();
  const passwordHash = await hashPassword(password);

  const [existing] = await db.select().from(schema.users).where(eq(schema.users.email, email));
  let userId: string;
  if (existing) {
    userId = existing.id;
    await db.update(schema.users).set({ passwordHash, name: "Demo User" }).where(eq(schema.users.id, userId));
    await db.delete(schema.lists).where(eq(schema.lists.userId, userId));
  } else {
    const [user] = await db
      .insert(schema.users)
      .values({ email, name: "Demo User", passwordHash })
      .returning({ id: schema.users.id });
    userId = user.id;
  }

  for (const list of data) {
    const [row] = await db.insert(schema.lists).values({ userId, name: list.name }).returning();
    await db.insert(schema.items).values(
      list.items.map((item, position) => ({
        listId: row.id,
        text: item.text,
        done: item.done ?? false,
        dueDate: item.due === undefined ? null : dayOffset(item.due),
        position,
      })),
    );
  }

  console.log(`Seeded demo account:\n  email:    ${email}\n  password: ${password}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(closeDb);
