import { AVATAR_COLORS, avatarClass } from "@/lib/avatars";
import { firstName } from "@/lib/tasks";
import { cn } from "@/lib/utils";

export function ColorSwatchRow({ member, colors, onChange, coarse = false }) {
  const selected = colors?.[member.id];
  const name = member.label ?? firstName({ full_name: member.name });

  return (
    <div className={cn("flex items-center gap-1.5", coarse && "flex-wrap")}>
      {AVATAR_COLORS.map((color) => (
        <button
          key={color.id}
          type="button"
          aria-label={`${color.label} pour ${name}`}
          aria-pressed={selected === color.id}
          onClick={() => onChange?.(member.id, color.id)}
          className={
            coarse
              ? "grid size-11 place-items-center rounded-full transition-colors active:bg-foreground/[0.06]"
              : cn(
                  "relative size-6 rounded-full ring-offset-2 ring-offset-popover transition-transform active:scale-95 after:absolute after:-inset-[10px] after:content-['']",
                  avatarClass(color.id),
                  selected === color.id && "ring-2 ring-foreground/40",
                )
          }
        >
          {coarse && (
            <span
              className={cn(
                "size-6 rounded-full ring-offset-2 ring-offset-popover",
                avatarClass(color.id),
                selected === color.id && "ring-2 ring-foreground/40",
              )}
            />
          )}
        </button>
      ))}
    </div>
  );
}