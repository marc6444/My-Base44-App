import { useEffect } from "react";
import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Home, ListChecks, Share2, User } from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = [
  {
    id: "accueil",
    label: "Accueil",
    root: "/",
    icon: Home,
    match: (pathname) =>
      pathname === "/" ||
      pathname.startsWith("/list/") ||
      pathname.startsWith("/task") ||
      pathname.startsWith("/circulaires"),
  },
  {
    id: "listes",
    label: "Listes",
    root: "/listes",
    icon: ListChecks,
    // Repas and Habitudes live under this one button.
    match: (p) =>
      p.startsWith("/listes") ||
      p.startsWith("/repas") ||
      p.startsWith("/recettes") ||
      p.startsWith("/habitudes"),
  },
  { id: "partager", label: "Partager", root: "/partager", icon: Share2, match: (p) => p.startsWith("/partager") },
  { id: "compte", label: "Compte", root: "/compte", icon: User, match: (p) => p.startsWith("/compte") },
];

const memoryKey = (id) => `twogether:tab:${id}`;

export default function BottomTabs() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const navigate = useNavigate();
  const active = TABS.find((tab) => tab.match(pathname));

  // Each tab keeps the last page it showed, so switching back restores it.
  useEffect(() => {
    if (!active) return;
    window.sessionStorage.setItem(memoryKey(active.id), pathname);
  }, [pathname, active]);

  const go = (tab) => {
    if (active?.id === tab.id) {
      navigate({ to: tab.root });
      return;
    }
    const remembered = window.sessionStorage.getItem(memoryKey(tab.id));
    navigate({ to: remembered || tab.root });
  };

  return (
    <nav className="safe-x tabbar no-select fixed inset-x-0 bottom-0 z-50 border-t border-border/70 bg-background/92 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-3xl items-stretch">
        {TABS.map((tab) => {
          const isActive = active?.id === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => go(tab)}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[12px] transition-colors active:bg-foreground/[0.06]",
                isActive ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="size-5" strokeWidth={isActive ? 2.1 : 1.8} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}