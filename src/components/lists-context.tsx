"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { ListSummary } from "@/lib/data/lists";
import { api } from "@/lib/client/api";

type ListsContextValue = {
  lists: ListSummary[];
  createList: (name: string) => Promise<ListSummary>;
  renameList: (id: string, name: string) => Promise<void>;
  deleteList: (id: string) => Promise<void>;
  setCounts: (id: string, openCount: number, totalCount: number) => void;
};

const ListsContext = createContext<ListsContextValue | null>(null);

export function useLists() {
  const ctx = useContext(ListsContext);
  if (!ctx) throw new Error("useLists must be used inside ListsProvider");
  return ctx;
}

/** Holds the user's lists (with open counts) so the sidebar and list page stay in sync. */
export function ListsProvider({ initial, children }: { initial: ListSummary[]; children: React.ReactNode }) {
  const [lists, setLists] = useState(initial);

  const createList = useCallback(async (name: string) => {
    const { list } = await api<{ list: ListSummary }>("/api/lists", { method: "POST", body: { name } });
    setLists((all) => [...all, list]);
    return list;
  }, []);

  const renameList = useCallback(
    async (id: string, name: string) => {
      const previous = lists.find((l) => l.id === id)?.name;
      setLists((all) => all.map((l) => (l.id === id ? { ...l, name } : l)));
      try {
        await api(`/api/lists/${id}`, { method: "PATCH", body: { name } });
      } catch (err) {
        if (previous !== undefined) setLists((all) => all.map((l) => (l.id === id ? { ...l, name: previous } : l)));
        throw err;
      }
    },
    [lists],
  );

  const deleteList = useCallback(async (id: string) => {
    await api(`/api/lists/${id}`, { method: "DELETE" });
    setLists((all) => all.filter((l) => l.id !== id));
  }, []);

  const setCounts = useCallback((id: string, openCount: number, totalCount: number) => {
    setLists((all) =>
      all.map((l) =>
        l.id === id && (l.openCount !== openCount || l.totalCount !== totalCount)
          ? { ...l, openCount, totalCount }
          : l,
      ),
    );
  }, []);

  const value = useMemo(
    () => ({ lists, createList, renameList, deleteList, setCounts }),
    [lists, createList, renameList, deleteList, setCounts],
  );
  return <ListsContext.Provider value={value}>{children}</ListsContext.Provider>;
}
