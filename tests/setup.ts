import { afterAll, beforeAll, beforeEach } from "vitest";
import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/node-postgres/migrator";

// Tests use their own database so they never touch development data.
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL || "postgres://todo:todo@localhost:5432/todo_test";

const { getDb, closeDb } = await import("@/db");

beforeAll(async () => {
  await migrate(getDb(), { migrationsFolder: "./drizzle" });
});

beforeEach(async () => {
  await getDb().execute(
    sql`truncate table items, lists, sessions, password_reset_tokens, users restart identity cascade`,
  );
});

afterAll(async () => {
  await closeDb();
});
