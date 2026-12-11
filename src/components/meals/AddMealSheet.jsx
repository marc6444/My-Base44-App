import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, ChevronLeft, ChevronRight, PenLine } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { base44 } from "@/api/base44Client";
import { dayLabel } from "@/lib/days";

function ChoiceRow({ icon: Icon, label, hint, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-16 w-full items-center gap-3 rounded-2xl border border-border bg-card px-3 py-3 text-left transition-colors active:bg-foreground/[0.06]"
    >
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
        <Icon className="size-4" strokeWidth={1.8} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-snug text-foreground">{label}</span>
        <span className="block text-[12px] text-muted-foreground">{hint}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground/40" strokeWidth={1.8} />
    </button>
  );
}

export default function AddMealSheet({ date, open, onOpenChange, onDone }) {
  const [step, setStep] = useState("choice");
  const [busy, setBusy] = useState(false);

  const { data: recipes = [] } = useQuery({
    queryKey: ["recipes"],
    enabled: open && step === "recipes",
    queryFn: async () => {
      const rows = await base44.entities.Recipe.list("-created_date", 100);
      return Array.isArray(rows) ? rows : [];
    },
  });

  const create = async (extra) => {
    setBusy(true);
    try {
      await base44.entities.Meal.create({ date, title: "", notes: "", links: [], images: [], ...extra });
      setStep("choice");
      onOpenChange(false);
      // A recipe only gets planned for that day; a manual meal opens to be filled in.
      onDone(date, !extra.recipe_id);
    } finally {
      setBusy(false);
    }
  };

  const change = (next) => {
    if (!next) setStep("choice");
    onOpenChange(next);
  };

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent className="w-[calc(100vw-1.5rem)] max-w-md gap-0 rounded-3xl border-border bg-card p-4 sm:p-5">
        <DialogTitle className="pr-8 font-heading text-lg font-normal tracking-tight">
          {step === "choice" ? dayLabel(date) : "Choisir un repas"}
        </DialogTitle>

        {step === "choice" ? (
          <div className="mt-3 space-y-2">
            <ChoiceRow
              icon={PenLine}
              label="Ajouter manuellement"
              hint="Un repas vide à remplir"
              onClick={() => create({})}
            />
            <ChoiceRow
              icon={BookOpen}
              label="Choisir à partir de la liste des repas"
              hint="Reprendre une de vos recettes"
              onClick={() => setStep("recipes")}
            />
          </div>
        ) : (
          <div className="mt-2">
            <button
              type="button"
              onClick={() => setStep("choice")}
              className="flex min-h-11 items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-primary active:text-primary"
            >
              <ChevronLeft className="size-4" strokeWidth={1.8} />
              Retour
            </button>

            <div className="scroll-contain mt-1 max-h-[55vh] space-y-2 overflow-y-auto pb-1">
              {recipes.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border px-4 py-6 text-center">
                  <p className="text-[13px] text-muted-foreground">
                    Aucun repas dans votre liste pour l'instant.
                  </p>
                  <Link to="/recettes" className="mt-2 inline-block text-[13px] text-primary">
                    Ajouter un repas
                  </Link>
                </div>
              ) : (
                recipes.map((recipe) => {
                  const count = (recipe.ingredients ?? []).length;
                  return (
                    <button
                      key={recipe.id}
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        create({
                          title: recipe.title || "Sans titre",
                          recipe_id: recipe.id,
                          recipe_title: recipe.title || "Sans titre",
                        })
                      }
                      className="flex min-h-[60px] w-full items-center gap-3 rounded-2xl border border-border bg-card px-3 py-2.5 text-left transition-colors active:bg-foreground/[0.06] disabled:opacity-50"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-primary">
                        <BookOpen className="size-4" strokeWidth={1.8} />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] text-foreground">
                          {recipe.title || "Sans titre"}
                        </span>
                        <span className="block text-[12px] text-muted-foreground">
                          {count} ingrédient{count > 1 ? "s" : ""}
                        </span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground/40" strokeWidth={1.8} />
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}