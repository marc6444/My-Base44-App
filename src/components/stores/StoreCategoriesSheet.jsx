import { ChevronDown, ChevronUp, ShoppingBasket } from "lucide-react";
import BottomSheet from "@/components/ui/BottomSheet";
import { categoryIcon } from "@/lib/groceryIcons";
import useGroceryCategories from "@/lib/useGroceryCategories";
import { cn } from "@/lib/utils";

// The order in which a store's sections are walked, kept for that store alone.
export default function StoreCategoriesSheet({ store, open, onOpenChange }) {
  const { categories, orderFor, saveOrder } = useGroceryCategories();
  const order = orderFor(store);

  const move = (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[index], next[target]] = [next[target], next[index]];
    saveOrder(store, next);
  };

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title={store}>
      <p className="px-3 pb-2 text-[12.5px] leading-relaxed text-muted-foreground">
        L'ordre dans lequel vous trouvez ces sections chez {store}. La vue simplifiée de la liste suit cet ordre.
      </p>

      <ul className="overflow-hidden rounded-2xl border border-border/70">
        {order.map((id, index) => {
          const category = categories.find((entry) => entry.id === id);
          const Icon = categoryIcon(category) ?? ShoppingBasket;
          return (
            <li
              key={id}
              className={cn("flex min-h-12 items-center gap-3 pl-3 pr-1", index > 0 && "border-t border-border/70")}
            >
              <Icon className="size-4 shrink-0 text-primary/70" strokeWidth={1.8} />
              <span className="min-w-0 flex-1 truncate text-[15px] text-foreground">{category?.label ?? id}</span>
              <button
                type="button"
                onClick={() => move(index, -1)}
                disabled={index === 0}
                aria-label={`Monter ${category?.label ?? ""}`}
                className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground/60 transition-colors active:bg-foreground/[0.06] disabled:opacity-25"
              >
                <ChevronUp className="size-4" strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === order.length - 1}
                aria-label={`Descendre ${category?.label ?? ""}`}
                className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground/60 transition-colors active:bg-foreground/[0.06] disabled:opacity-25"
              >
                <ChevronDown className="size-4" strokeWidth={2} />
              </button>
            </li>
          );
        })}
      </ul>
    </BottomSheet>
  );
}