import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, CheckCircle2, ChevronRight, Store, UtensilsCrossed } from "lucide-react";

export const Route = createFileRoute("/_authed/listes")({
  head: () => ({ meta: [{ title: "Listes" }] }),
  component: ListesPage,
});

const ENTRIES = [
  {
    to: "/repas",
    title: "Repas",
    subtitle: "La semaine, les recettes et les ingrédients",
    icon: UtensilsCrossed,
  },
  {
    to: "/habitudes",
    title: "Habitudes",
    subtitle: "Vos listes à piocher, prêtes à réutiliser",
    icon: BookOpen,
  },
  {
    to: "/ingredients",
    title: "Ingrédients approuvés",
    subtitle: "Le format retenu pour chaque ingrédient",
    icon: CheckCircle2,
  },
  {
    to: "/magasins",
    title: "Magasins",
    subtitle: "Les supermarchés comparés pour vos rabais",
    icon: Store,
  },
];

function ListesPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-5">
      <div className="pt-4">
        <p className="text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">Tout au même endroit</p>
        <h1 className="mt-1 font-heading text-[28px] leading-tight tracking-tight text-foreground">Listes</h1>
      </div>

      <div className="mt-5 space-y-2">
        {ENTRIES.map(({ to, title, subtitle, icon: Icon }) => (
          <Link
            key={to}
            to={to}
            className="flex min-h-[64px] items-center gap-3 rounded-2xl border border-border bg-card/70 px-4 py-3.5 transition-colors hover:border-primary/50 active:bg-foreground/[0.06]"
          >
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-primary">
              <Icon className="size-5" strokeWidth={1.8} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-heading text-[16px] leading-tight tracking-tight text-foreground">
                {title}
              </span>
              <span className="mt-0.5 block truncate text-[12.5px] text-muted-foreground">{subtitle}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground/60" strokeWidth={2} />
          </Link>
        ))}
      </div>
    </div>
  );
}