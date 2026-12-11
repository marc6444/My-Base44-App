import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Check, Copy, Loader2, Share2, UserMinus } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { shareList, removeMember } from "@/lib/server-fns";

export default function ShareListDialog({ list, onChanged, open, onOpenChange, trigger = true }) {
  const [internalOpen, setInternalOpen] = useState(false);
  const controlled = open !== undefined;
  const dialogOpen = controlled ? open : internalOpen;
  const setOpen = (next) => (controlled ? onOpenChange?.(next) : setInternalOpen(next));
  const [code, setCode] = useState(list?.inviteCode ?? null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(null);
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState("");
  const share = useServerFn(shareList);
  const unshare = useServerFn(removeMember);

  const enable = async () => {
    setBusy(true);
    try {
      const result = await share({ data: { id: list.id } });
      if (result?.code) setCode(result.code);
      await onChanged?.();
    } finally {
      setBusy(false);
    }
  };

  const runRemove = async () => {
    if (!confirmRemove) return;
    setRemoving(true);
    setError("");
    try {
      const result = await unshare({ data: { id: list.id, userId: confirmRemove.id } });
      if (result?.error) {
        setError(result.error);
        return;
      }
      setConfirmRemove(null);
      await onChanged?.();
    } finally {
      setRemoving(false);
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Dialog open={dialogOpen} onOpenChange={setOpen}>
      {trigger && (
        <DialogTrigger asChild>
          <button
            type="button"
            className="flex min-h-11 items-center gap-1.5 rounded-full border border-border px-3.5 text-[13px] text-foreground transition-colors hover:border-foreground/25 active:bg-foreground/[0.06]"
          >
            <Share2 className="size-3.5" strokeWidth={1.8} />
            Partager
          </button>
        </DialogTrigger>
      )}
      <DialogContent className="max-w-md rounded-3xl">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl font-normal tracking-tight">
            Partager « {list?.title} »
          </DialogTitle>
        </DialogHeader>

        {code ? (
          <div className="rounded-3xl border border-border bg-card/70 p-6 text-center">
            <p className="text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">Code de la liste</p>
            <div className="mt-3 flex items-center justify-center gap-2">
              <span className="font-mono text-3xl tracking-[0.28em] text-foreground">{code}</span>
              <button
                type="button"
                onClick={copy}
                aria-label="Copier le code"
                className="grid size-8 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground [@media(pointer:coarse)]:size-11"
              >
                {copied ? <Check className="size-4 text-primary" /> : <Copy className="size-4" strokeWidth={1.8} />}
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
              Toute personne qui a ce code peut rejoindre la liste et modifier ses tâches.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-muted-foreground">
              Cette liste est personnelle : seul vous la voyez. En activant le partage, vous pourrez l'envoyer à
              quelqu'un avec un code.
            </p>
            <Button onClick={enable} disabled={busy} className="w-full rounded-full">
              {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
              Activer le partage
            </Button>
          </div>
        )}

        {(list?.members?.length ?? 0) > 1 && (
          <div className="mt-4 space-y-1.5">
            <p className="text-[11px] uppercase tracking-[0.14em] text-muted-foreground/60">Collaborateurs</p>
            {list.members.map((member) => (
              <div
                key={member.id}
                className="flex min-h-11 items-center justify-between gap-2 rounded-2xl border border-border px-3"
              >
                <span className="min-w-0 truncate text-sm text-foreground">
                  {member.name}
                  {member.id === list.viewerId && <span className="text-muted-foreground/70"> (vous)</span>}
                </span>
                {list.canManage && member.id !== list.viewerId && (
                  <button
                    type="button"
                    onClick={() => {
                      setError("");
                      setConfirmRemove(member);
                    }}
                    className="flex min-h-11 shrink-0 items-center gap-1 text-[13px] text-destructive transition-opacity active:opacity-70"
                  >
                    <UserMinus className="size-3.5" strokeWidth={1.9} />
                    Retirer
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {error && <p className="mt-1 text-[12px] text-destructive">{error}</p>}
      </DialogContent>

      <AlertDialog
        open={!!confirmRemove}
        onOpenChange={(open) => {
          if (!open) setConfirmRemove(null);
        }}
      >
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading text-xl font-normal">
              Retirer {confirmRemove?.name} ?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Cette personne ne verra plus la liste. Ses tâches restent ici et passent dans les tâches non assignées.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Garder</AlertDialogCancel>
            <AlertDialogAction
              disabled={removing}
              onClick={runRemove}
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {removing ? "Retrait…" : "Retirer"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Dialog>
  );
}