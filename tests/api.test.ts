import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SessionUser } from "@/lib/auth/session";
import { makeUser } from "./helpers";

// Stand-in for the cookie session: each test decides who is "logged in".
let currentUser: SessionUser | null = null;
vi.mock("@/lib/auth/session", () => ({ getCurrentUser: async () => currentUser }));

const listsRoute = await import("@/app/api/lists/route");
const listRoute = await import("@/app/api/lists/[listId]/route");
const itemsRoute = await import("@/app/api/lists/[listId]/items/route");
const itemRoute = await import("@/app/api/items/[itemId]/route");

const json = (body: unknown) => ({
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify(body),
});
const ctx = <T extends object>(params: T) => ({ params: Promise.resolve(params) });

beforeEach(() => {
  currentUser = null;
});

describe("API", () => {
  it("returns 401 to signed-out requests", async () => {
    const res = await listsRoute.GET(new Request("http://t/api/lists"), undefined as never);
    expect(res.status).toBe(401);
  });

  it("validates input with a clear message", async () => {
    currentUser = await makeUser("ann@example.com");
    const res = await listsRoute.POST(new Request("http://t/api/lists", json({ name: "  " })), undefined as never);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toBe("Give the list a name.");
  });

  it("gives 404 for another user's list and items, even with a valid id", async () => {
    const ann = await makeUser("ann@example.com");
    const bob = await makeUser("bob@example.com");

    currentUser = ann;
    const created = await listsRoute.POST(new Request("http://t/api/lists", json({ name: "Mine" })), undefined as never);
    const { list } = await created.json();
    const itemRes = await itemsRoute.POST(
      new Request("http://t", json({ text: "secret" })),
      ctx({ listId: list.id }),
    );
    const { item } = await itemRes.json();

    currentUser = bob;
    expect((await itemsRoute.GET(new Request("http://t"), ctx({ listId: list.id }))).status).toBe(404);
    expect(
      (await listRoute.PATCH(new Request("http://t", { ...json({ name: "x" }), method: "PATCH" }), ctx({ listId: list.id })))
        .status,
    ).toBe(404);
    expect((await listRoute.DELETE(new Request("http://t"), ctx({ listId: list.id }))).status).toBe(404);
    expect(
      (await itemRoute.PATCH(new Request("http://t", { ...json({ done: true }), method: "PATCH" }), ctx({ itemId: item.id })))
        .status,
    ).toBe(404);
    expect((await itemRoute.DELETE(new Request("http://t"), ctx({ itemId: item.id }))).status).toBe(404);

    const bobLists = await (await listsRoute.GET(new Request("http://t/api/lists"), undefined as never)).json();
    expect(bobLists.lists).toEqual([]);
  });
});
