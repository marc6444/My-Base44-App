import { Monitor, Moon, Sun } from "lucide-react";
import { useThemeMode } from "@/lib/ThemeModeContext";
import { cn } from "@/lib/utils";

const OPTIONS = [
  { value: "light", label: "Clair", Icon: Sun },
  { value: "dark", label: "Sombre", Icon: Moon },
  { value: "system", label: "Système", Icon: Monitor },
];

export default function ThemeModeSwitch({ className }) {
  const { mode, setMode } = useThemeMode();

  return (
    <div
      role="group"
      aria-label="Mode d'affichage"
      className={cn("grid grid-cols-3 gap-1 rounded-full bg-foreground/[0.05] p-1", className)}
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const active = mode === value;
        return (
          <button
            key={value}
            type="button"
            onClick={() => setMode(value)}
            aria-pressed={active}
            className={cn(
              "flex min-h-11 items-center justify-center gap-1.5 rounded-full px-2 text-[13px] transition-colors active:scale-[0.98]",
              active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-4 shrink-0" strokeWidth={1.7} />
            <span className="truncate">{label}</span>
          </button>
        );
      })}
    </div>
  );
}