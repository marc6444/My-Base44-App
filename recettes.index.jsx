import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ChevronRight, Link2, Plus } from "lucide-react";
import { base44 } from "@/api/base44Client";
import NewRecipeSheet from "@/components/recipes/NewRecipeSheet";
import ImportRecipeSheet from "@/components/recipes/ImportRecipeSheet";

export const Route = createFileRoute("/_authed/recettes/")({
  head: () => ({ meta: [{ title: "Repas" }] }),
  component: RecipesPage,
});

function RecipesPage() {
  const [newOpen, setNewOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);

  const { data: recipes = [] } = useQuery({
    queryKey: ["recipes"],
    queryFn: async () => {
      const rows = await base44.entities.Recipe.list("-created_date", 100);
      return Array.isArray(rows) ? rows : [];
    },
  });

  return (
    <div className="mx-auto w-full max-w-3xl px-5">
      <div className="pt-4">
        <p className="text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">Vos recettes</p>
        <h1 className="mt-1 font-heading text-[28px] leading-tight tracking-tight text-foreground">Repas</h1>
      </div>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row">
        <button
          type="button"
          onClick={() => setNewOpen(true)}
          className="flex min-h-11 flex-1 items-center gap-2 rounded-2xl border border-dashed border-border px-4 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
        >
          <Plus className="size-4" strokeWidth={1.8} />
          Ajouter une recette
        </button>
        <button
          type="button"
          onClick={() => setImportOpen(true)}
          className="flex min-h-11 flex-1 items-center gap-2 rounded-2xl border border-dashed border-border px-4 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
        >
          <Link2 className="size-4" strokeWidth={1.8} />
          Importer depuis un lien
        </button>
      </div>

      <ul className="mt-4 space-y-2">
        {recipes.length === 0 ? (
          <li className="rounded-2xl border border-border bg-card/60 px-4 py-6 text-center text-[13px] text-muted-foreground">
            Aucune recette pour l'instant.
          </li>
        ) : (
          recipes.map((recipe) => (
            <li key={recipe.id}>
              <Link
                to="/recettes/$recipeId"
                params={{ recipeId: recipe.id }}
                className="flex min-h-[62px] items-center gap-3 rounded-2xl border border-border bg-card/60 px-4 py-2.5 backdrop-blur-sm transition-colors active:bg-foreground/[0.06]"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] text-foreground">{recipe.title || "Sans titre"}</p>
                  <p className="text-[12px] text-muted-foreground/60">
                    {(recipe.ingredients ?? []).length} ingrédient{(recipe.ingredients ?? []).length > 1 ? "s" : ""}
                    {recipe.source_url ? " · depuis un lien" : ""}
                  </p>
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground/40" strokeWidth={1.8} />
              </Link>
            </li>
          ))
        )}
      </ul>

      <NewRecipeSheet open={newOpen} onOpenChange={setNewOpen} />
      <ImportRecipeSheet open={importOpen} onOpenChange={setImportOpen} />
    </div>
  );
}