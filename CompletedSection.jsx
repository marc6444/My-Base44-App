import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export default function CompletedSection({ tasks, onToggle }) {
  // Folded by default, like every other section.
  const [open, setOpen] = useState(false);

  if (tasks.length === 0) return null;

  return (
    <section className="mt-8">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="mb-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left"
      >
        <h2 className="text-[12px] uppercase tracking-[0.16em] text-muted-foreground/60">Terminée</h2>
        <span className="text-[12px] tabular-nums text-muted-foreground/45">{tasks.length}</span>
        <ChevronDown
          className={cn(
            "ml-auto size-4 shrink-0 text-muted-foreground/50 transition-transform",
            !open && "-rotate-90",
          )}
          strokeWidth={1.8}
        />
      </button>
      {open && (
        <div className="space-y-0.5">
          {tasks.map((task) => (
            <div key={task.id} className="flex items-start gap-2 rounded-xl py-1 pr-2">
              <button
                type="button"
                aria-label="Remettre à faire"
                onClick={() => onToggle(task)}
                className="grid size-11 shrink-0 place-items-center"
              >
                <span className="grid size-6 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-3.5" strokeWidth={3} />
                </span>
              </button>
              <Link
                to="/task/$taskId"
                params={{ taskId: task.id }}
                className="min-w-0 flex-1 pt-2.5 text-[15px] leading-snug text-muted-foreground/70 line-through decoration-1"
              >
                {task.title}
              </Link>
              {task.assignee_name && (
                <span className="shrink-0 pt-2.5 text-[11px] text-muted-foreground/40">
                  {task.assignee_name.split(" ")[0]}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}