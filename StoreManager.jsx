import { useState } from "react";
import { Check, ChevronRight, Plus, Store, X } from "lucide-react";
import useGroceryStores from "@/lib/useGroceryStores";
import BottomSheet from "@/components/ui/BottomSheet";
import StoreCategoriesSheet from "@/components/stores/StoreCategoriesSheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// The person's own store list: the chains compared for the grocery deals.
export default function StoreManager() {
  const { stores, usual, available, addStore, removeStore, chooseUsual } = useGroceryStores();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [categoriesOf, setCategoriesOf] = useState(null);

  const submit = () => {
    if (!name.trim()) return;
    addStore(name);
    setName("");
  };

  return (
    <div>
      <ul className="overflow-hidden rounded-2xl border border-border bg-card/70">
        {stores.map((store, index) => (
          <li
            key={store}
            className={cn("flex min-h-12 items-center gap-1 pl-1 pr-2", index > 0 && "border-t border-border/70")}
          >
            <button
              type="button"
              onClick={() => chooseUsual(store)}
              aria-label={`Faire de ${store} mon magasin habituel`}
              className="grid size-11 shrink-0 place-items-center rounded-full active:bg-foreground/[0.06]"
            >
              <span
                className={cn(
                  "grid size-6 place-items-center rounded-full border transition-colors",
                  store === usual
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border text-transparent",
                )}
              >
                <Check className="size-3.5" strokeWidth={3} />
              </span>
            </button>
            <button
              type="button"
              onClick={() => setCategoriesOf(store)}
              className="flex min-h-12 min-w-0 flex-1 items-center gap-2 rounded-xl pr-1 text-left active:bg-foreground/[0.06]"
            >
              <span className="min-w-0 flex-1 truncate text-[15px] text-foreground">{store}</span>
              {store === usual && (
                <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[11px] text-secondary-foreground">
                  Habituel
                </span>
              )}
              <ChevronRight className="size-4 shrink-0 text-muted-foreground/50" strokeWidth={1.9} />
            </button>
            <button
              type="button"
              onClick={() => removeStore(store)}
              disabled={stores.length <= 1}
              aria-label={`Retirer ${store}`}
              className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground/50 transition-colors hover:text-destructive active:bg-foreground/[0.06] disabled:opacity-30"
            >
              <X className="size-4" strokeWidth={1.9} />
            </button>
          </li>
        ))}
      </ul>

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="mt-2 flex min-h-11 w-full items-center gap-2 rounded-xl border border-dashed border-border px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
      >
        <Plus className="size-4" strokeWidth={1.8} />
        Ajouter un magasin
      </button>

      <BottomSheet open={open} onOpenChange={setOpen} title="Ajouter un magasin">
        <div className="flex gap-2 px-1">
          <Input
            value={name}
            onChange={(event) => setName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") submit();
            }}
            placeholder="Nom du magasin"
            aria-label="Nom du magasin"
            maxLength={40}
            className="h-11 rounded-xl"
          />
          <Button type="button" onClick={submit} disabled={!name.trim()} className="h-11 shrink-0 rounded-xl px-4">
            Ajouter
          </Button>
        </div>
        <p className="px-1 pt-2 text-[11.5px] text-muted-foreground/70">
          Les rabais ne sont comparés que pour les chaînes connues.
        </p>

        {available.length > 0 && (
          <div className="mt-4 pb-2">
            <p className="px-1 pb-2 text-[12px] uppercase tracking-[0.14em] text-muted-foreground/70">
              Chaînes connues
            </p>
            <div className="grid grid-cols-2 gap-2">
              {available.map((store) => (
                <button
                  key={store}
                  type="button"
                  onClick={() => addStore(store)}
                  className="flex min-h-11 items-center gap-2 rounded-xl border border-border px-3 text-left text-[14px] text-foreground active:bg-foreground/[0.06]"
                >
                  <Store className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.7} />
                  <span className="min-w-0 flex-1 truncate">{store}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </BottomSheet>

      <StoreCategoriesSheet
        store={categoriesOf ?? ""}
        open={!!categoriesOf}
        onOpenChange={(value) => {
          if (!value) setCategoriesOf(null);
        }}
      />
    </div>
  );
}