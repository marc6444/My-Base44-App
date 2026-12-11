import { useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ChevronDown, ChevronRight, ListPlus, Loader2, X } from "lucide-react";
import BottomSheet from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import useGroceryStores from "@/lib/useGroceryStores";
import { parseIngredient } from "@/lib/grocery";
import { addToGrocery } from "@/lib/meal-fns";

// The store list is the app's own: a name cannot be typed in.
function StoreSelect({ value, onChange, stores, disabled, label }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        aria-label={label}
        className="h-9 w-full appearance-none rounded-lg bg-card px-2.5 pr-8 text-[12px] text-foreground/80 outline-none ring-1 ring-border disabled:opacity-40"
      >
        {stores.map((store) => (
          <option key={store} value={store}>
            {store}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground/60"
        strokeWidth={2}
      />
    </div>
  );
}

export default function GrocerySheet({ open, onOpenChange, ingredients }) {
  const queryClient = useQueryClient();
  const add = useServerFn(addToGrocery);
  const { stores, usual, available, addStore, removeStore, chooseUsual } = useGroceryStores();
  const [view, setView] = useState("items");
  // The quantity is read from the recipe line: "500 g de farine" → "500 g" + "farine".
  const parsed = useMemo(() => ingredients.map(parseIngredient), [ingredients]);
  const [checked, setChecked] = useState(() => ingredients.map(() => true));
  const [quantities, setQuantities] = useState(() => parsed.map((item) => item.quantity));
  // null means "the usual supermarket".
  const [overrides, setOverrides] = useState(() => ingredients.map(() => null));
  const [busy, setBusy] = useState(false);

  const count = checked.filter(Boolean).length;
  const storeOf = (index) => overrides[index] || usual;

  const submit = async () => {
    const items = parsed
      .map((item, index) => ({
        name: item.name,
        quantity: quantities[index].trim(),
        store: storeOf(index),
      }))
      .filter((_, index) => checked[index]);
    if (items.length === 0) return;

    setBusy(true);
    try {
      const result = await add({ data: { items } });
      if (result?.error) {
        toast.error(result.error);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["lists"] });
      toast.success(`Ajouté à « ${result.title} »`);
      onOpenChange(false);
    } catch {
      toast.error("L'ajout n'a pas pu être terminé.");
    } finally {
      setBusy(false);
    }
  };

  if (view === "stores") {
    return (
      <BottomSheet open={open} onOpenChange={onOpenChange} title="Liste des magasins">
        <div className="space-y-2 px-1 pb-3">
          <p className="px-1 text-[12px] text-muted-foreground/70">
            Les magasins proposés pour chaque ingrédient.
          </p>

          {available.length > 0 && (
            <div className="relative">
              <select
                value=""
                onChange={(e) => e.target.value && addStore(e.target.value)}
                aria-label="Ajouter un magasin"
                className="h-10 w-full appearance-none rounded-xl bg-foreground/[0.04] px-3 pr-8 text-[14px] text-foreground/85 outline-none"
              >
                <option value="">Ajouter un magasin…</option>
                {available.map((store) => (
                  <option key={store} value={store}>
                    {store}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground/60"
                strokeWidth={2}
              />
            </div>
          )}

          <ul className="space-y-0.5">
            {stores.map((store) => (
              <li key={store} className="flex items-center gap-1 rounded-xl px-2">
                <span className="min-w-0 flex-1 truncate text-[14px] text-foreground/85">{store}</span>
                {store === usual && (
                  <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] text-primary">
                    Habituel
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => removeStore(store)}
                  aria-label={`Retirer ${store}`}
                  className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground/40 transition-colors hover:text-destructive active:bg-foreground/[0.06]"
                >
                  <X className="size-4" strokeWidth={2} />
                </button>
              </li>
            ))}
          </ul>

          <Button variant="outline" onClick={() => setView("items")} className="min-h-11 w-full rounded-full">
            Retour aux ingrédients
          </Button>
        </div>
      </BottomSheet>
    );
  }

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="Liste d'épicerie">
      <div className="space-y-2 px-1 pb-3">
        <button
          type="button"
          onClick={() => setView("stores")}
          className="flex min-h-11 w-full items-center gap-2 rounded-xl bg-foreground/[0.04] px-3 text-left text-[14px] text-foreground/85 transition-colors active:bg-foreground/[0.08]"
        >
          <ListPlus className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.8} />
          <span className="min-w-0 flex-1 truncate">Liste des magasins</span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground/40" strokeWidth={1.8} />
        </button>

        <div>
          <p className="mb-1.5 px-1 text-[12px] uppercase tracking-[0.14em] text-muted-foreground/70">
            Supermarché habituel
          </p>
          <StoreSelect value={usual} onChange={chooseUsual} stores={stores} label="Supermarché habituel" />
        </div>

        <ul className="space-y-1">
          {parsed.map(({ name }, index) => (
            <li key={`${name}-${index}`} className="rounded-xl bg-foreground/[0.03] px-3 py-2">
              <div className="flex items-center gap-2">
                <Checkbox
                  checked={checked[index]}
                  onCheckedChange={(next) =>
                    setChecked((prev) => prev.map((value, i) => (i === index ? !!next : value)))
                  }
                  aria-label={`Choisir ${name}`}
                />
                <span className="min-w-0 flex-1 truncate text-[14px] text-foreground/85">{name}</span>
                <Input
                  value={quantities[index]}
                  onChange={(e) =>
                    setQuantities((prev) => prev.map((value, i) => (i === index ? e.target.value : value)))
                  }
                  placeholder="Qté"
                  maxLength={40}
                  className="h-9 w-[72px] shrink-0 rounded-lg text-center text-[13px]"
                />
              </div>

              <div className="mt-1.5 pl-6">
                <StoreSelect
                  value={overrides[index] ?? usual}
                  onChange={(store) =>
                    setOverrides((prev) => prev.map((value, i) => (i === index ? store : value)))
                  }
                  stores={stores}
                  disabled={!checked[index]}
                  label={`Magasin pour ${name}`}
                />
              </div>
            </li>
          ))}
        </ul>

        <Button onClick={submit} disabled={busy || count === 0} className="min-h-11 w-full rounded-full">
          {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
          Ajouter{count > 0 ? ` (${count})` : ""}
        </Button>
      </div>
    </BottomSheet>
  );
}