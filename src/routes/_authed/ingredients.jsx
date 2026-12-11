import { createFileRoute } from "@tanstack/react-router";
import ApprovedIngredients from "@/components/lists/ApprovedIngredients";

export const Route = createFileRoute("/_authed/ingredients")({
  head: () => ({ meta: [{ title: "Ingrédients approuvés" }] }),
  component: IngredientsPage,
});

function IngredientsPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5">
      <div className="pt-4">
        <p className="text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">Épicerie</p>
        <h1 className="mt-1 font-heading text-[28px] leading-tight tracking-tight text-foreground">
          Ingrédients approuvés
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          Le format retenu pour chaque ingrédient. Supprimez ceux dont vous ne voulez plus.
        </p>
      </div>

      <div className="mt-5">
        <ApprovedIngredients />
      </div>
    </div>
  );
}