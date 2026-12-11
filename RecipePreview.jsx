import { ArrowUpRight, ChefHat } from "lucide-react";

// The recipe a planned meal comes from, shown right on the day: ingredients and
// the websites it was taken from, exactly like the standard meal page.
export default function RecipePreview({ recipe }) {
  if (!recipe) return null;
  const ingredients = recipe.ingredients ?? [];

  return (
    <>
      <section className="mt-8">
        <h2 className="mb-3 text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">
          Ingrédients
        </h2>
        {ingredients.length === 0 ? (
          <p className="text-[13px] text-muted-foreground/70">Aucun ingrédient pour l'instant.</p>
        ) : (
          <ul className="space-y-0.5">
            {ingredients.map((item, index) => (
              <li key={`${item}-${index}`} className="text-[14px] text-foreground/85">
                {item}
              </li>
            ))}
          </ul>
        )}
      </section>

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
    </>
  );
}