import { describe, expect, it } from "vitest";
import { createList, deleteList, getListForUser, getListsForUser, renameList } from "@/lib/data/lists";
import {
  clearCompleted,
  createItem,
  deleteItem,
  getItemsForList,
  reorderItems,
  updateItem,
} from "@/lib/data/items";
import { makeUser } from "./helpers";

describe("lists and items", () => {
  it("creates lists and counts open items", async () => {
    const ann = await makeUser("ann@example.com");
    const list = await createList(ann.id, "Groceries");
    await createItem(ann.id, list.id, { text: "Milk" });
    const eggs = await createItem(ann.id, list.id, { text: "Eggs" });
    await updateItem(ann.id, eggs!.id, { done: true });

    const [summary] = await getListsForUser(ann.id);
    expect(summary).toMatchObject({ name: "Groceries", openCount: 1, totalCount: 2 });
  });

  it("appends items in order and reorders them", async () => {
    const ann = await makeUser("ann@example.com");
    const list = await createList(ann.id, "Week");
    const a = await createItem(ann.id, list.id, { text: "A" });
    const b = await createItem(ann.id, list.id, { text: "B" });
    const c = await createItem(ann.id, list.id, { text: "C" });
    expect([a!.position, b!.position, c!.position]).toEqual([0, 1, 2]);

    expect(await reorderItems(ann.id, list.id, [c!.id, a!.id, b!.id])).toBe("ok");
    const items = await getItemsForList(ann.id, list.id);
    expect(items!.map((i) => i.text)).toEqual(["C", "A", "B"]);

    // Missing an id is refused rather than leaving positions half-updated.
    expect(await reorderItems(ann.id, list.id, [a!.id, b!.id])).toBe("mismatch");
  });

  it("clears only completed items", async () => {
    const ann = await makeUser("ann@example.com");
    const list = await createList(ann.id, "Week");
    const a = await createItem(ann.id, list.id, { text: "A" });
    await createItem(ann.id, list.id, { text: "B" });
    await updateItem(ann.id, a!.id, { done: true });
    expect(await clearCompleted(ann.id, list.id)).toBe(1);
    expect((await getItemsForList(ann.id, list.id))!.map((i) => i.text)).toEqual(["B"]);
  });

  it("deleting a list deletes its items", async () => {
    const ann = await makeUser("ann@example.com");
    const list = await createList(ann.id, "Temp");
    await createItem(ann.id, list.id, { text: "x" });
    expect(await deleteList(ann.id, list.id)).toBe(true);
    expect(await getItemsForList(ann.id, list.id)).toBeNull();
  });
});

describe("one user can never touch another user's data", () => {
  async function setup() {
    const ann = await makeUser("ann@example.com");
    const bob = await makeUser("bob@example.com");
    const list = await createList(ann.id, "Ann's private list");
    const item = await createItem(ann.id, list.id, { text: "Ann's secret item" });
    return { ann, bob, list, item: item! };
  }

  it("hides lists from other users", async () => {
    const { bob, list } = await setup();
    expect(await getListsForUser(bob.id)).toEqual([]);
    expect(await getListForUser(bob.id, list.id)).toBeNull();
    expect(await getItemsForList(bob.id, list.id)).toBeNull();
  });

  it("blocks renaming or deleting another user's list", async () => {
    const { ann, bob, list } = await setup();
    expect(await renameList(bob.id, list.id, "Hacked")).toBeNull();
    expect(await deleteList(bob.id, list.id)).toBe(false);
    expect((await getListForUser(ann.id, list.id))!.name).toBe("Ann's private list");
  });

  it("blocks adding, editing or deleting items in another user's list", async () => {
    const { ann, bob, list, item } = await setup();
    expect(await createItem(bob.id, list.id, { text: "Injected" })).toBeNull();
    expect(await updateItem(bob.id, item.id, { text: "Changed", done: true })).toBeNull();
    expect(await deleteItem(bob.id, item.id)).toBe(false);
    expect(await clearCompleted(bob.id, list.id)).toBeNull();
    expect(await reorderItems(bob.id, list.id, [item.id])).toBe("not_found");

    const items = await getItemsForList(ann.id, list.id);
    expect(items).toHaveLength(1);
    expect(items![0]).toMatchObject({ text: "Ann's secret item", done: false });
  });

  it("refuses to reorder with ids from another list", async () => {
    const { bob, item } = await setup();
    const bobList = await createList(bob.id, "Bob");
    const bobItem = await createItem(bob.id, bobList.id, { text: "Bob" });
    expect(await reorderItems(bob.id, bobList.id, [bobItem!.id, item.id])).toBe("mismatch");
  });

  it("treats malformed ids as not found instead of erroring", async () => {
    const { ann } = await setup();
    expect(await getListForUser(ann.id, "not-a-uuid")).toBeNull();
    expect(await updateItem(ann.id, "1 or 1=1", { done: true })).toBeNull();
    expect(await deleteItem(ann.id, "../../etc")).toBe(false);
  });
});
