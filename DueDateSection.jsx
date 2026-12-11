import { useState } from "react";
import { CalendarDays, X } from "lucide-react";
import DueDateChoiceDialog from "@/components/task-detail/DueDateChoiceDialog";
import { cn } from "@/lib/utils";

export default function DueDateSection({ value, onChange, title }) {
  const [pendingDate, setPendingDate] = useState(null);
  const hasDate = !!value;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <label
          className={cn(
            "flex items-center gap-2 rounded-full border px-3.5 py-2 transition-colors",
            hasDate
              ? "border-primary/40 bg-primary/[0.06] text-foreground"
              : "border-border text-muted-foreground hover:border-foreground/25 hover:text-foreground",
          )}
        >
          <CalendarDays className="size-4 shrink-0" strokeWidth={1.7} />
          <input
            type="date"
            value={value || ""}
            onChange={(e) => {
              const next = e.target.value || null;
              onChange(next);
              if (next) setPendingDate(next);
            }}
            aria-label="Échéance"
            className="bg-transparent text-sm tabular-nums outline-none"
          />
        </label>
        {hasDate && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="flex items-center gap-1 rounded-full px-2 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
          >
            <X className="size-3.5" strokeWidth={2} />
            Retirer
          </button>
        )}
      </div>
      <p className="mt-2 text-[12px] text-muted-foreground/70">
        {hasDate
          ? "Échéance enregistrée. Vous pouvez aussi l'ajouter à Google Calendar."
          : "Ajoutez une échéance, puis choisissez si elle doit aussi aller dans Google Calendar."}
      </p>

      <DueDateChoiceDialog
        open={!!pendingDate}
        onOpenChange={(open) => {
          if (!open) setPendingDate(null);
        }}
        date={pendingDate}
        title={title}
      />
    </div>
  );
}