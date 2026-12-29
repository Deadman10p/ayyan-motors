import { useSyncExternalStore } from "react";

/* Favourites and comparison, kept in this browser. */
function createList(key: string, max: number) {
  let ids: string[] = [];
  try { const v = JSON.parse(localStorage.getItem(key) || "[]"); if (Array.isArray(v)) ids = v; } catch { /* storage unavailable */ }
  const listeners = new Set<() => void>();
  const set = (next: string[]) => {
    ids = next;
    try { localStorage.setItem(key, JSON.stringify(ids)); } catch { /* storage unavailable */ }
    listeners.forEach((l) => l());
  };
  const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };
  const toggle = (id: string) => set(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(-max));
  return { use: () => useSyncExternalStore(subscribe, () => ids), toggle, clear: () => set([]) };
}

export const favourites = createList("ayan-favourites", 50);
export const marketplaceComparison = createList("ayan-market-compare", 3);
export const comparison = createList("ayan-compare", 3);
