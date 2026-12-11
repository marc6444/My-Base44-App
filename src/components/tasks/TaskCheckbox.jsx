import { Check, Store } from "lucide-react";
import { cn } from "@/lib/utils";
import { avatarClass } from "@/lib/avatars";

export default function TaskCheckbox({ completed, assigneeName, colorId, store = false, size = "sm", onToggle, label }) {
  const dim = size === "lg" ? "size-[24px]" : "size-[20px]";
  const initial = assigneeName?.trim().charAt(0).toUpperCase();
  const marked = store || !!initial;

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onToggle?.();
      }}
      aria-pressed={!!completed}
      aria-label={label ?? (completed ? "Marquer comme non fait" : "Marquer comme fait")}
      className="grid size-11 shrink-0 place-items-center rounded-full"
    >
      <span
        className={cn(
          "grid place-items-center rounded-full border text-[11px] font-medium transition-all duration-200",
          dim,
          completed
            ? "border-primary bg-primary text-primary-foreground"
            : marked
              ? cn("border-transparent", avatarClass(colorId))
              : "border-foreground/25 text-transparent hover:border-primary/70",
        )}
      >
        {completed ? (
          <Check className={size === "lg" ? "size-3.5" : "size-3"} strokeWidth={3.5} />
        ) : store ? (
          <Store className="size-3" strokeWidth={2.2} />
        ) : (
          initial || null
        )}
      </span>
    </button>
  );
}