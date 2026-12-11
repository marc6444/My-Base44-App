import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Pencil, Plus, ShoppingBasket, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { base44 } from "@/api/base44Client";
import AddMealSheet from "@/components/meals/AddMealSheet";
import GrocerySheet from "@/components/recipes/GrocerySheet";
import { upcomingDays } from "@/lib/days";

export const Route = createFileRoute("/_authed/repas/")({
  head: () => ({ meta: [{ title: "Repas de la semaine" }] }),
  component: WeekPage,
});

function WeekPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const days = upcomingDays(10);
  const [picking, setPicking] = useState(null);
  const [grocery, setGrocery] = useState(null);
  const [loadingMeal, setLoadingMeal] = useState(null);

  const { data: meals = [] } = useQuery({
    queryKey: ["meals"],
    queryFn: async () => {
      const rows = await base44.entities.Meal.list("-date", 200);
      return Array.isArray(rows) ? rows : [];
    },
  });

  const byDate = Object.fromEntries(meals.map((meal) => [meal.date, meal]));
  const open = (date) => navigate({ to: "/repas/$date", params: { date } });

  // A planned meal opens the same page as its recipe in the Repas tab.
  const openMeal = (meal, date) =>
    meal?.recipe_id
      ? navigate({ to: "/recettes/$recipeId", params: { recipeId: meal.recipe_id } })
      : open(date);

  const remove = async (meal) => {
    await base44.entities.Meal.delete(meal.id);
    await queryClient.invalidateQueries({ queryKey: ["meals"] });
    toast.success("Repas supprimé");
  };

  // The ingredients live on the recipe attached to the meal.
  const openGrocery = async (meal) => {
    if (!meal.recipe_id) {
      toast.error("Ce repas n'a pas de recette avec des ingrédients.");
      return;
    }
    setLoadingMeal(meal.id);
    try {
      const recipe = await base44.entities.Recipe.get(meal.recipe_id);
      const ingredients = recipe?.ingredients ?? [];
      if (ingredients.length === 0) {
        toast.error("Cette recette n'a pas d'ingrédient.");
        return;
      }
      setGrocery(ingredients);
    } catch {
      toast.error("Les ingrédients ne sont pas accessibles.");
    } finally {
      setLoadingMeal(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-5">
      <div className="pt-4">
        <p className="text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">Les dix prochains jours</p>
        <h1 className="mt-1 font-heading text-[28px] leading-tight tracking-tight text-foreground">
          Repas de la semaine
        </h1>
      </div>

      <ul className="mt-5 space-y-2">
        {days.map((day) => {
          const meal = byDate[day.date];
          return (
            <li
              key={day.date}
              className="flex items-center rounded-2xl border border-border bg-card/60 backdrop-blur-sm"
            >
              <button
                type="button"
                onClick={() => (meal ? openMeal(meal, day.date) : setPicking(day.date))}
                className="flex min-h-[62px] flex-1 items-center gap-2.5 py-2.5 pl-3 pr-1 text-left transition-colors active:bg-foreground/[0.06]"
              >
                <div className="w-[70px] shrink-0 sm:w-[92px]">
                  <p className="truncate text-[13px] capitalize text-foreground/85">{day.label}</p>
                  <p className="text-[12px] tabular-nums text-muted-foreground/60">{day.short}</p>
                </div>
                <div className="min-w-0 flex-1">
                  {meal ? (
                    <p className="truncate text-[15px] text-foreground">{meal.title || "Repas sans titre"}</p>
                  ) : (
                    <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground/60">
                      <Plus className="size-3.5" strokeWidth={2} />
                      Ajouter un repas
                    </p>
                  )}
                </div>
                {!meal && (
                  <ChevronRight className="mr-2 size-4 shrink-0 text-muted-foreground/40" strokeWidth={1.8} />
                )}
              </button>
              {meal && (
                <button
                  type="button"
                  onClick={() => openGrocery(meal)}
                  disabled={loadingMeal === meal.id}
                  aria-label={`Ajouter les ingrédients du ${day.label} à la liste d'épicerie`}
                  className="flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground/60 transition-colors hover:text-primary active:bg-foreground/[0.06] disabled:opacity-40"
                >
                  <ShoppingBasket className="size-4" strokeWidth={1.8} />
                </button>
              )}
              {meal && (
                <button
                  type="button"
                  onClick={() => open(day.date)}
                  aria-label={`Modifier le repas du ${day.label}`}
                  className="flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground/60 transition-colors hover:text-primary active:bg-foreground/[0.06]"
                >
                  <Pencil className="size-4" strokeWidth={1.8} />
                </button>
              )}
              {meal && (
                <button
                  type="button"
                  onClick={() => remove(meal)}
                  aria-label={`Supprimer le repas du ${day.label}`}
                  className="mr-2 flex size-10 shrink-0 items-center justify-center rounded-full text-muted-foreground/60 transition-colors hover:text-destructive active:bg-foreground/[0.06]"
                >
                  <Trash2 className="size-4" strokeWidth={1.8} />
                </button>
              )}
            </li>
          );
        })}
      </ul>

      {grocery && (
        <GrocerySheet
          open={!!grocery}
          onOpenChange={(next) => {
            if (!next) setGrocery(null);
          }}
          ingredients={grocery}
        />
      )}

      {picking && (
        <AddMealSheet
          key={picking}
          date={picking}
          open={!!picking}
          onOpenChange={(next) => {
            if (!next) setPicking(null);
          }}
          onDone={async (date, shouldOpen) => {
            // A chosen recipe is only planned for that day: the week stays open.
            await queryClient.invalidateQueries({ queryKey: ["meals"] });
            if (shouldOpen) open(date);
          }}
        />
      )}
    </div>
  );
}