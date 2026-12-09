import { getDb, schema } from "@/db";

export async function makeUser(email: string) {
  const [user] = await getDb()
    .insert(schema.users)
    .values({ email, passwordHash: "x" })
    .returning({ id: schema.users.id, email: schema.users.email, name: schema.users.name });
  return user;
}
