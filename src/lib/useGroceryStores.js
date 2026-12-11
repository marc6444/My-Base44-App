import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { GROCERY_BANNERS } from "@/lib/grocery";

// Alphabetical, French collation: the list reads the same wherever it appears.
const byName = (list) => [...list].sort((a, b) => a.localeCompare(b, "fr"));

const DEFAULT_STORES = byName(GROCERY_BANNERS);

// The stores are the person's own list, kept on their profile, plus the one they
// usually shop at (the default store for every ingredient).
export default function useGroceryStores() {
  const [stores, setStores] = useState(DEFAULT_STORES);
  const [usual, setUsual] = useState(DEFAULT_STORES[0]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    base44.auth
      .me()
      .then((me) => {
        const saved = Array.isArray(me?.grocery_stores) ? me.grocery_stores.filter(Boolean) : [];
        const list = byName(saved.length > 0 ? saved : GROCERY_BANNERS);
        setStores(list);
        setUsual(me?.usual_store && list.includes(me.usual_store) ? me.usual_store : list[0]);
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const persist = (patch) => base44.auth.updateMe(patch).catch(() => {});

  // A store can be typed by hand: it is kept as written.
  const addStore = (name) => {
    const clean = String(name ?? "").trim().slice(0, 40);
    if (!clean || stores.some((store) => store.toLowerCase() === clean.toLowerCase())) return;
    const next = byName([...stores, clean]);
    setStores(next);
    persist({ grocery_stores: next });
  };

  const removeStore = (name) => {
    const next = stores.filter((store) => store !== name);
    if (next.length === 0) return;
    const nextUsual = usual === name ? next[0] : usual;
    setStores(next);
    setUsual(nextUsual);
    persist({ grocery_stores: next, usual_store: nextUsual });
  };

  const chooseUsual = (name) => {
    setUsual(name);
    persist({ usual_store: name });
  };

  // The chains of the app that are not in the person's list yet.
  const available = byName(GROCERY_BANNERS.filter((name) => !stores.includes(name)));

  return { stores, usual, ready, available, addStore, removeStore, chooseUsual };
}