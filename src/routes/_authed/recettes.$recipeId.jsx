import { useEffect, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowUpRight, ChefHat, ShoppingBasket, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { Button } from "@/components/ui/button";
import IngredientsSection from "@/components/recipes/IngredientsSection";
import GrocerySheet from "@/components/recipes/GrocerySheet";
import { addToGrocery } from "@/lib/meal-fns";
import useGroceryStores from "@/lib/useGroceryStores";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export const Route = createFileRoute("/_authed/recettes/$recipeId")({
  head: () => ({ meta: [{ title: "Recette" }] }),
  component: RecipePage,
});

function RecipePage() {
  const { recipeId } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [groceryOpen, setGroceryOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const titleRef = useRef(null);
  const add = useServerFn(addToGrocery);
  const { usual } = useGroceryStores();

  const { data: recipe, isLoading } = useQuery({
    queryKey: ["recipe", recipeId],
    queryFn: () => base44.entities.Recipe.get(recipeId),
  });

  useEffect(() => {
    if (!recipe) return;
    if (document.activeElement !== titleRef.current) setTitle(recipe.title ?? "");
  }, [recipe?.id, recipe?.updated_date]);

  const save = async (patch) => {
    const previous = queryClient.getQueryData(["recipe", recipeId]);
    queryClient.setQueryData(["recipe", recipeId], { ...(previous ?? {}), ...patch });
    try {
      const updated = await base44.entities.Recipe.update(recipeId, patch);
      queryClient.setQueryData(["recipe", recipeId], updated);
      queryClient.invalidateQueries({ queryKey: ["recipes"] });
    } catch {
      if (previous) queryClient.setQueryData(["recipe", recipeId], previous);
      toast.error("Le changement n'a pas pu être enregistré.");
    }
  };

  useEffect(() => {
    if (!recipe || title === (recipe.title ?? "")) return;
    const timer = setTimeout(() => save({ title: title.trim() || "Sans titre" }), 700);
    return () => clearTimeout(timer);
  }, [title]);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [title]);

  const addAll = async () => {
    // Base ingredients go to the usual supermarket.
    const items = (recipe?.ingredients ?? []).map((name) => ({ name, store: usual }));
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
    } catch {
      toast.error("L'ajout n'a pas pu être terminé.");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    await base44.entities.Recipe.delete(recipeId);
    queryClient.removeQueries({ queryKey: ["recipe", recipeId] });
    await queryClient.invalidateQueries({ queryKey: ["recipes"] });
    navigate({ to: "/recettes" });
  };

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 pt-10">
        <div className="h-7 w-2/3 animate-pulse rounded-full bg-foreground/10" />
        <div className="mt-8 h-24 animate-pulse rounded-2xl bg-foreground/[0.05]" />
      </div>
    );
  }

  if (!recipe) {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 pt-16 text-center">
        <p className="text-sm text-muted-foreground">Cette recette n'existe plus.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-5">
      <div className="flex items-center justify-between gap-2 pt-2">
        <p className="text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">Recette</p>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          aria-label="Supprimer cette recette"
          className="grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:text-destructive active:bg-foreground/[0.06]"
        >
          <Trash2 className="size-4" strokeWidth={1.8} />
        </button>
      </div>

      <div className="mt-2">
        <textarea
          ref={titleRef}
          value={title}
          rows={1}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Recette sans titre"
          className="w-full resize-none bg-transparent font-heading text-[26px] leading-tight tracking-tight outline-none placeholder:text-muted-foreground/40"
        />
      </div>

      <section className="mt-8">
        <h2 className="mb-3 text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">Ingrédients</h2>
        <IngredientsSection
          items={recipe.ingredients ?? []}
          onChange={(ingredients) => save({ ingredients })}
        />

        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={addAll}
            disabled={busy || (recipe.ingredients ?? []).length === 0}
            className="min-h-11 rounded-full"
          >
            <ShoppingBasket className="mr-1.5 size-4" strokeWidth={1.8} />
            + Épicerie
          </Button>
          <Button
            variant="outline"
            onClick={() => setGroceryOpen(true)}
            disabled={(recipe.ingredients ?? []).length === 0}
            className="min-h-11 rounded-full"
          >
            Choisir les ingrédients
          </Button>
        </div>
      </section>

      {groceryOpen && (
        <GrocerySheet
          open={groceryOpen}
          onOpenChange={setGroceryOpen}
          ingredients={recipe.ingredients ?? []}
        />
      )}

      {recipe.source_url && (
        <section className="mt-8 space-y-2">
          <a
            href={recipe.source_url}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-11 items-center gap-2 rounded-2xl border border-border bg-card/70 px-4 text-[14px] text-foreground transition-colors active:bg-foreground/[0.06]"
          >
            <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.8} />
            <span className="min-w-0 flex-1 truncate">Ouvrir la recette d'origine</span>
          </a>
          <a
            href={`https://justtherecipe.com/?url=${encodeURIComponent(recipe.source_url)}`}
            target="_blank"
            rel="noreferrer"
            className="flex min-h-11 items-center gap-2 rounded-2xl border border-border bg-card/70 px-4 text-[14px] text-foreground transition-colors active:bg-foreground/[0.06]"
          >
            <ChefHat className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.8} />
            <span className="min-w-0 flex-1 truncate">Ouvrir sur Just the Recipe</span>
          </a>
        </section>
      )}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading text-xl font-normal">Supprimer cette recette ?</AlertDialogTitle>
            <AlertDialogDescription>
              Elle sera retirée de votre liste. Les repas déjà planifiés gardent leur nom.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Garder</AlertDialogCancel>
            <AlertDialogAction
              onClick={remove}
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}