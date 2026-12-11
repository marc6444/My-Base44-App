import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { LogOut, Trash2 } from "lucide-react";
import ThemePicker from "@/components/ThemePicker";
import ThemeModeSwitch from "@/components/ThemeModeSwitch";
import DoneDelaySetting from "@/components/account/DoneDelaySetting";
import DeleteAccountDialog from "@/components/account/DeleteAccountDialog";
import { useAuth } from "@/lib/AuthContext";
import { displayName } from "@/lib/tasks";

export const Route = createFileRoute("/_authed/compte")({
  head: () => ({ meta: [{ title: "Compte" }] }),
  component: AccountPage,
});

function Row({ title, description, children }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-card/60 px-4 py-3 backdrop-blur-sm">
      <div className="min-w-0">
        <p className="text-[15px] text-foreground">{title}</p>
        {description && <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground/70">{description}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-1">{children}</div>
    </div>
  );
}

function AccountPage() {
  const { user, logout } = useAuth();
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <div className="mx-auto w-full max-w-3xl px-5">
      <div className="pt-4">
        <p className="text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">Votre espace</p>
        <h1 className="mt-1 font-heading text-[28px] leading-tight tracking-tight text-foreground">
          {displayName(user)}
        </h1>
        <p className="mt-1 text-[13px] text-muted-foreground">{user?.email}</p>
      </div>

      <div className="mt-5 space-y-2">
        <div className="rounded-2xl border border-border bg-card/60 px-4 py-4 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[15px] text-foreground">Ambiance</p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground/70">
                Choisissez le décor, la police et le mode clair ou sombre
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              <ThemePicker />
            </div>
          </div>
          <div className="mt-4">
            <ThemeModeSwitch />
          </div>
        </div>

        <DoneDelaySetting />

        <Row title="Session" description="Fermer la session sur cet appareil">
          <button
            type="button"
            onClick={() => logout()}
            className="flex min-h-11 items-center gap-2 rounded-full px-3 text-[13px] text-foreground transition-colors hover:bg-foreground/[0.06] active:bg-foreground/[0.1]"
          >
            <LogOut className="size-4" strokeWidth={1.8} />
            Se déconnecter
          </button>
        </Row>

        <Row title="Supprimer mon compte" description="Effacer vos listes, tâches et photos">
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="flex min-h-11 items-center gap-2 rounded-full px-3 text-[13px] text-destructive transition-colors hover:bg-destructive/10 active:bg-destructive/15"
          >
            <Trash2 className="size-4" strokeWidth={1.8} />
            Supprimer
          </button>
        </Row>
      </div>

      <DeleteAccountDialog open={deleteOpen} onOpenChange={setDeleteOpen} />
    </div>
  );
}