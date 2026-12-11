import { Store } from "lucide-react";
import useGroceryStores from "@/lib/useGroceryStores";
import { cn } from "@/lib/utils";

// A product lives in a supermarket section instead of a date.
// The store list is the app's own: a name cannot be typed in.
export default function StoreSection({ value, onChange }) {
  const { stores } = useGroceryStores();
  const choice = stores.includes(value) ? value : "";

  return (
    <div>
      <label
        className={cn(
          "flex min-h-11 items-center gap-2 rounded-full border px-3.5 py-2 transition-colors",
          value
            ? "border-primary/40 bg-primary/[0.06] text-foreground"
            : "border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground",
        )}
      >
        <Store className="size-4 shrink-0" strokeWidth={1.7} />
        <select
          value={choice}
          onChange={(e) => onChange(e.target.value)}
          aria-label="Magasin"
          className="min-w-0 flex-1 appearance-none bg-transparent text-sm outline-none"
        >
          <option value="">Aucun magasin</option>
          {stores.map((store) => (
            <option key={store} value={store}>
              {store}
            </option>
          ))}
          {/* A store saved before the list was fixed stays visible. */}
          {value && !choice && <option value={value}>{value}</option>}
        </select>
      </label>

      <p className="mt-2 text-[12px] text-muted-foreground/70">
        {value
          ? "Le produit apparaîtra dans la section de ce magasin."
          : "Choisissez un magasin : le produit sera rangé dans sa section."}
      </p>
    </div>
  );
}