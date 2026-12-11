import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Tag, Trash2 } from "lucide-react";
import { toast } from "sonner";
import CategoryPicker from "@/components/lists/CategoryPicker";
import { categoryIcon } from "@/lib/groceryIcons";
import useGroceryCategories from "@/lib/useGroceryCategories";
import { getApprovedIngredients, removeApprovedIngredient, setIngredientCategory } from "@/lib/grocery-fns";
import { cn } from "@/lib/utils";

export default function ApprovedIngredients() {
  const list = useServerFn(getApprovedIngredients);
  const remove = useServerFn(removeApprovedIngredient);
  const setCategory = useServerFn(setIngredientCategory);
  const queryClient = useQueryClient();
  const { data } = useQuery({ queryKey: ["approved-ingredients"], queryFn: () => list() });
  const { categories, addCategory } = useGroceryCategories();
  const ingredients = data?.ingredients ?? [];
  const [busyId, setBusyId] = useState(null);
  const [editing, setEditing] = useState(null);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["approved-ingredients"] });

  const drop = async (entry) => {
    if (busyId) return;
    setBusyId(entry.id);
    try {
      const result = await remove({ data: { id: entry.id } });
      if (result?.error) toast.error(result.error);
      else {
        toast.success(`${entry.ingredient} retiré`);
        refresh();
      }
    } catch {
      toast.error("L'ingrédient n'a pas pu être retiré.");
    } finally {
      setBusyId(null);
    }
  };

  // The section of the store the ingredient is picked up in.
  const saveCategory = async (categoryId) => {
    const entry = editing;
    setEditing(null);
    if (!entry) return;
    try {
      const result = await setCategory({ data: { id: entry.id, category: categoryId } });
      if (result?.error) toast.error(result.error);
      else refresh();
    } catch {
      toast.error("La catégorie n'a pas pu être enregistrée.");
    }
  };

  // A category written by hand is kept on the account, with an icon of its own,
  // and is applied to the ingredient straight away.
  const createCategory = (label) => {
    const entry = addCategory(label);
    if (entry) saveCategory(entry.id);
  };

  if (ingredients.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-border px-4 py-3 text-[13px] text-muted-foreground">
        Cochez un article dans la liste d'épicerie pour garder son format.
      </p>
    );
  }

  return (
    <>
      <ul className="overflow-hidden rounded-2xl border border-border bg-card/70">
        {ingredients.map((entry, index) => {
          const CategoryIcon = categoryIcon(categories.find((category) => category.id === entry.category));
          return (
            <li
              key={entry.id}
              className={cn("flex min-h-12 items-center gap-1 pl-4 pr-2", index > 0 && "border-t border-border/70")}
            >
              <span className="min-w-0 flex-1 truncate text-[15px] text-foreground">{entry.ingredient}</span>
              <button
                type="button"
                onClick={() => setEditing(entry)}
                aria-label={`Choisir la catégorie de ${entry.ingredient}`}
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-full transition-colors active:bg-foreground/[0.06]",
                  CategoryIcon ? "text-primary/70" : "text-muted-foreground/40 hover:text-primary/70",
                )}
              >
                {CategoryIcon ? (
                  <CategoryIcon className="size-4" strokeWidth={1.8} />
                ) : (
                  <Tag className="size-4" strokeWidth={1.8} />
                )}
              </button>
              <button
                type="button"
                onClick={() => drop(entry)}
                disabled={!!busyId}
                aria-label={`Supprimer ${entry.ingredient}`}
                className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground/50 transition-colors hover:text-destructive active:bg-foreground/[0.06]"
              >
                {busyId === entry.id ? (
                  <Loader2 className="size-4 animate-spin" strokeWidth={1.9} />
                ) : (
                  <Trash2 className="size-4" strokeWidth={1.8} />
                )}
              </button>
            </li>
          );
        })}
      </ul>

      <CategoryPicker
        open={!!editing}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
        categories={categories}
        value={editing?.category ?? ""}
        onPick={saveCategory}
        onAdd={createCategory}
      />
    </>
  );
}