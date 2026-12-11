import { useState } from "react";
import { Link, useRouter, useRouterState } from "@tanstack/react-router";
import { ArrowLeft, LogOut, Trash2 } from "lucide-react";
import ThemePicker from "@/components/ThemePicker";
import ThemeModeToggle from "@/components/ThemeModeToggle";
import DeleteAccountDialog from "@/components/account/DeleteAccountDialog";
import { useAuth } from "@/lib/AuthContext";
import { displayName, initial } from "@/lib/tasks";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const ROOT_PATHS = ["/", "/partager", "/compte", "/repas", "/recettes"];
const ROOT_LABEL = {
  "/": "Page d'accueil",
  "/partager": "Partager",
  "/compte": "Compte",
  "/repas": "Repas de la semaine",
  "/recettes": "Repas",
};

export default function AppBar() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const router = useRouter();
  const { user, logout } = useAuth();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const isRoot = ROOT_PATHS.includes(pathname);

  return (
    <header className="safe-t safe-x no-select sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-2 px-2">
        {isRoot ? (
          <Link to="/" className="flex items-center gap-2.5 px-1">
            <span className="size-2 rounded-full bg-primary" />
            <span className="font-heading text-lg tracking-tight text-foreground">
              {ROOT_LABEL[pathname] ?? "Page d'accueil"}
            </span>
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => router.history.back()}
            aria-label="Retour"
            className="grid size-11 place-items-center rounded-full text-foreground transition-colors hover:bg-foreground/[0.06] active:bg-foreground/[0.1]"
          >
            <ArrowLeft className="size-5" strokeWidth={1.8} />
          </button>
        )}

        <div className="flex items-center gap-0.5">
          <ThemeModeToggle />
          <ThemePicker />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Compte"
                className="grid size-11 place-items-center rounded-full bg-foreground/[0.06] font-heading text-sm text-foreground transition-colors hover:bg-foreground/[0.1] active:bg-foreground/[0.14]"
              >
                {initial(user)}
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60 rounded-2xl">
              <DropdownMenuLabel className="font-normal">
                <p className="truncate text-sm font-medium">{displayName(user)}</p>
                <p className="truncate text-[12px] text-muted-foreground">{user?.email}</p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => logout()} className="gap-2 py-2.5">
                <LogOut className="size-4" strokeWidth={1.7} />
                Se déconnecter
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => setDeleteOpen(true)}
                className="gap-2 py-2.5 text-destructive focus:text-destructive"
              >
                <Trash2 className="size-4" strokeWidth={1.7} />
                Supprimer mon compte
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      <DeleteAccountDialog open={deleteOpen} onOpenChange={setDeleteOpen} />
    </header>
  );
}