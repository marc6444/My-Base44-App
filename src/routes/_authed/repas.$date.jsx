import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { BookOpen, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import RecipePreview from "@/components/meals/RecipePreview";
import LinkSection from "@/components/task-detail/LinkSection";
import NotesSection from "@/components/task-detail/NotesSection";
import PhotoSection from "@/components/task-detail/PhotoSection";
import { dayLabel } from "@/lib/days";
import { cn } from "@/lib/utils";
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

export const Route = createFileRoute("/_authed/repas/$date")({
  head: () => ({ meta: [{ title: "Repas" }] }),
  component: MealPage,
});

function Section({ label, children }) {
  return (
    <section className="mt-9">
      <h2 className="mb-3 text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">{label}</h2>
      {children}
    </section>
  );
}

function MealPage() {
  const { date } = Route.useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const titleRef = useRef(null);

  const { data: meal, isLoading } = useQuery({
    queryKey: ["meal", date],
    queryFn: async () => {
      const rows = await base44.entities.Meal.filter({ date });
      return Array.isArray(rows) ? rows[0] ?? null : null;
    },
  });

  const { data: recipe } = useQuery({
    queryKey: ["recipe", meal?.recipe_id],
    queryFn: () => base44.entities.Recipe.get(meal.recipe_id).catch(() => null),
    enabled: !!meal?.recipe_id,
  });

  useEffect(() => {
    if (!meal) return;
    if (document.activeElement !== titleRef.current) setTitle(meal.title ?? "");
    if (!document.activeElement?.closest?.(".ql-editor")) setNotes(meal.notes ?? "");
  }, [meal?.id, meal?.updated_date]);

  const save = async (patch) => {
    if (!meal) return;
    const previous = queryClient.getQueryData(["meal", date]);
    queryClient.setQueryData(["meal", date], { ...(previous ?? {}), ...patch });
    try {
      const updated = await base44.entities.Meal.update(meal.id, patch);
      queryClient.setQueryData(["meal", date], updated);
      queryClient.invalidateQueries({ queryKey: ["meals"] });
    } catch {
      if (previous) queryClient.setQueryData(["meal", date], previous);
      toast.error("Le changement n'a pas pu être enregistré.");
    }
  };

  useEffect(() => {
    if (!meal || title === (meal.title ?? "")) return;
    const timer = setTimeout(() => save({ title: title.trim() }), 700);
    return () => clearTimeout(timer);
  }, [title]);

  useEffect(() => {
    if (!meal || notes === (meal.notes ?? "")) return;
    const timer = setTimeout(() => save({ notes }), 900);
    return () => clearTimeout(timer);
  }, [notes]);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [title]);

  const createMeal = async () => {
    const created = await base44.entities.Meal.create({
      date,
      title: "",
      notes: "",
      links: [],
      images: [],
    });
    queryClient.setQueryData(["meal", date], created);
    queryClient.invalidateQueries({ queryKey: ["meals"] });
  };

  const remove = async () => {
    if (!meal) return;
    await base44.entities.Meal.delete(meal.id);
    queryClient.removeQueries({ queryKey: ["meal", date] });
    await queryClient.invalidateQueries({ queryKey: ["meals"] });
    navigate({ to: "/repas" });
  };

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 pt-10">
        <div className="h-7 w-2/3 animate-pulse rounded-full bg-foreground/10" />
        <div className="mt-8 h-24 animate-pulse rounded-2xl bg-foreground/[0.05]" />
      </div>
    );
  }

  if (!meal) {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 pt-10">
        <p className="text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">{dayLabel(date)}</p>
        <p className="mt-3 text-sm text-muted-foreground">Aucun repas prévu ce jour.</p>
        <button
          type="button"
          onClick={createMeal}
          className="mt-4 min-h-11 rounded-full bg-primary px-5 text-[13px] text-primary-foreground"
        >
          Ajouter un repas
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-5">
      <div className="flex items-center justify-between gap-2 pt-2">
        <p className="text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">{dayLabel(date)}</p>
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          aria-label="Supprimer ce repas"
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
          placeholder="Repas sans titre"
          className="w-full resize-none bg-transparent font-heading text-[26px] leading-tight tracking-tight outline-none placeholder:text-muted-foreground/40"
        />
      </div>

      {meal.recipe_id && (
        <Link
          to="/recettes/$recipeId"
          params={{ recipeId: meal.recipe_id }}
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card/70 px-4 text-[13px] text-foreground transition-colors active:bg-foreground/[0.06]"
        >
          <BookOpen className="size-4" strokeWidth={1.8} />
          {meal.recipe_title || "Voir la recette"}
        </Link>
      )}

      <RecipePreview recipe={recipe} />

      <Section label="Notes">
        <NotesSection value={notes} onChange={setNotes} />
      </Section>

      <Section label="Photos">
        <PhotoSection images={meal.images ?? []} onChange={(images) => save({ images })} />
      </Section>

      <Section label="Liens">
        <LinkSection links={meal.links ?? []} onChange={(links) => save({ links })} />
      </Section>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading text-xl font-normal">Supprimer ce repas ?</AlertDialogTitle>
            <AlertDialogDescription>
              Ses notes, photos et liens seront aussi supprimés.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Garder</AlertDialogCancel>
            <AlertDialogAction
              onClick={remove}
              className={cn("rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90")}
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}