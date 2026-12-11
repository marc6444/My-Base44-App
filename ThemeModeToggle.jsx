import { Moon, Monitor, Sun } from "lucide-react";
import { useThemeMode } from "@/lib/ThemeModeContext";

const NEXT = { system: "light", light: "dark", dark: "system" };
const LABEL = { system: "Thème du système", light: "Thème clair", dark: "Thème sombre" };
const ICON = { system: Monitor, light: Sun, dark: Moon };

export default function ThemeModeToggle() {
  const { mode, setMode } = useThemeMode();
  const Icon = ICON[mode] ?? Monitor;

  return (
    <button
      type="button"
      onClick={() => setMode(NEXT[mode] ?? "system")}
      aria-label={LABEL[mode] ?? "Thème du système"}
      title={LABEL[mode] ?? "Thème du système"}
      className="grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground active:bg-foreground/[0.1]"
    >
      <Icon className="size-[18px]" strokeWidth={1.6} />
    </button>
  );
}