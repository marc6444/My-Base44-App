import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

export default function ListCard({ list, openCount = 0 }) {
  return (
    <Link
      to="/list/$listId"
      params={{ listId: list.id }}
      className="group flex min-h-[68px] items-center gap-3 rounded-2xl border border-border bg-card/60 px-4 py-3.5 backdrop-blur-sm transition-all hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.99] active:bg-foreground/[0.05]"
    >
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="truncate font-heading text-lg tracking-tight text-foreground">{list.title}</p>
          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-0.5 text-[12px] uppercase tracking-[0.1em]",
              list.shared ? "bg-primary/10 text-primary" : "bg-foreground/[0.06] text-muted-foreground",
            )}
          >
            {list.shared ? "Partagée" : "Personnelle"}
          </span>
        </div>
        <p className="mt-0.5 text-[12px] tabular-nums text-muted-foreground/70">
          {openCount === 0 ? "Tout est fait" : `${openCount} à faire`}
          {list.shared && list.members.length > 1 ? ` · ${list.members.length} personnes` : ""}
        </p>
      </div>
      <ChevronRight
        className="size-4 shrink-0 text-muted-foreground/40 transition-colors group-hover:text-primary"
        strokeWidth={1.8}
      />
    </Link>
  );
}