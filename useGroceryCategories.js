import { useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { GROCERY_CATEGORIES } from "@/lib/grocery";
import { guessCategoryIcon } from "@/lib/groceryIcons";

// The sections of the store: the app's own, plus the ones written by hand on the
// person's profile. Each store keeps the order its sections are found in.
export default function useGroceryCategories() {
  const [custom, setCustom] = useState([]);
  const [orders, setOrders] = useState([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    base44.auth
      .me()
      .then((me) => {
        const saved = Array.isArray(me?.grocery_categories) ? me.grocery_categories : [];
        setCustom(saved.filter((entry) => entry?.id && entry?.label));

        const storeOrders = Array.isArray(me?.store_category_order) ? me.store_category_order : [];
        setOrders(storeOrders.filter((entry) => entry?.store && Array.isArray(entry.order)));
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  const categories = [...GROCERY_CATEGORIES, ...custom];

  const addCategory = (label) => {
    const clean = String(label ?? "").trim().slice(0, 40);
    if (!clean) return null;

    const existing = categories.find((entry) => entry.label.toLowerCase() === clean.toLowerCase());
    if (existing) return existing;

    const entry = { id: `custom-${Date.now().toString(36)}`, label: clean, icon: guessCategoryIcon(clean) };
    const next = [...custom, entry];
    setCustom(next);
    base44.auth.updateMe({ grocery_categories: next }).catch(() => {});
    return entry;
  };

  // The categories of a store, in the order they are found in that store.
  const orderFor = (store) => {
    const saved = orders.find((entry) => entry.store === store)?.order ?? [];
    const ids = categories.map((entry) => entry.id);
    return [...saved.filter((id) => ids.includes(id)), ...ids.filter((id) => !saved.includes(id))];
  };

  const saveOrder = (store, order) => {
    const next = [...orders.filter((entry) => entry.store !== store), { store, order }];
    setOrders(next);
    base44.auth.updateMe({ store_category_order: next }).catch(() => {});
  };

  return { categories, addCategory, orderFor, saveOrder, ready };
}