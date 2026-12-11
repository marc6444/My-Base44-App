import { useState } from "react";
import { Palette } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import ThemeModeSwitch from "@/components/ThemeModeSwitch";
import { useTheme } from "@/lib/ThemeContext";
import { useFont } from "@/lib/FontContext";
import { FONTS } from "@/lib/fonts";
import { THEMES } from "@/lib/themes";
import { cn } from "@/lib/utils";

export default function ThemePicker() {
  const { theme, setTheme } = useTheme();
  const { fontId, setFontId } = useFont();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          type="button"
          aria-label="Changer l'ambiance"
          className="grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground active:bg-foreground/[0.1]"
        >
          <Palette className="size-[18px]" strokeWidth={1.6} />
        </button>
      </DialogTrigger>
      <DialogContent className="scroll-contain max-h-[85dvh] max-w-md overflow-y-auto rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-normal tracking-tight">Choisir une ambiance</DialogTitle>
        </DialogHeader>

        <div className="mt-1 grid grid-cols-2 gap-3">
          {THEMES.map((t) => {
            const active = t.id === theme;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTheme(t.id)}
                className={cn(
                  "group overflow-hidden rounded-2xl border p-3 text-left transition-all duration-200 active:scale-[0.98]",
                  active ? "border-primary ring-1 ring-primary" : "border-border hover:border-foreground/25",
                )}
                style={{ background: t.swatch.bg }}
              >
                <div className="flex items-start justify-between">
                  <span className="text-2xl leading-none" style={{ color: t.swatch.ink, fontFamily: t.heading }}>
                    Aa
                  </span>
                  <span className="mt-1 size-3 rounded-full" style={{ background: t.swatch.accent }} />
                </div>
                <p className="mt-5 text-[13px] font-medium" style={{ color: t.swatch.ink }}>
                  {t.name}
                </p>
                <p className="text-[12px] uppercase tracking-[0.12em]" style={{ color: t.swatch.ink, opacity: 0.55 }}>
                  {t.mood}
                </p>
              </button>
            );
          })}
        </div>

        <div className="mt-5">
          <p className="mb-2 text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">Police</p>
          <div className="grid grid-cols-2 gap-2">
            {FONTS.map((font) => {
              const active = fontId === font.id;
              return (
                <button
                  key={font.id}
                  type="button"
                  onClick={() => setFontId(font.id)}
                  className={cn(
                    "flex min-h-11 items-center gap-2 rounded-xl border px-3 py-2 text-left transition-colors active:bg-foreground/[0.06]",
                    active ? "border-primary ring-1 ring-primary" : "border-border hover:border-foreground/25",
                  )}
                >
                  <span className="text-[15px] leading-none text-foreground" style={{ fontFamily: font.family }}>
                    Aa
                  </span>
                  <span className="truncate text-[13px] text-foreground" style={{ fontFamily: font.family }}>
                    {font.name}
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={() => setFontId(null)}
            className="mt-1 min-h-11 w-full rounded-full text-[12px] text-muted-foreground transition-colors hover:text-foreground"
          >
            Revenir aux polices du thème
          </button>
        </div>

        <div className="mt-3">
          <p className="mb-2 text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">Mode d'affichage</p>
          <ThemeModeSwitch />
        </div>
      </DialogContent>
    </Dialog>
  );
}