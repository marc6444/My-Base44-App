import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Trash2 } from "lucide-react";
import { deleteAccount } from "@/lib/server-fns";
import { useAuth } from "@/lib/AuthContext";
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

export default function DeleteAccountDialog({ open, onOpenChange }) {
  const remove = useServerFn(deleteAccount);
  const { logout } = useAuth();
  const [busy, setBusy] = useState(false);

  const confirm = async () => {
    setBusy(true);
    try {
      await remove();
      onOpenChange(false);
      logout();
    } catch {
      toast.error("La suppression n'a pas pu être terminée.");
      setBusy(false);
    }
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="rounded-3xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-heading text-xl font-normal">Supprimer mon compte ?</AlertDialogTitle>
          <AlertDialogDescription className="space-y-2 text-[13px] leading-relaxed">
            <span className="block">
              Vos listes personnelles, leurs tâches, photos, liens et notes seront définitivement supprimés.
            </span>
            <span className="block">
              Vous serez retiré des listes partagées par d'autres personnes, vos invitations en attente seront annulées
              et vous serez déconnecté. Cette action ne peut pas être annulée.
            </span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="rounded-full" disabled={busy}>
            Annuler
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={(event) => {
              event.preventDefault();
              confirm();
            }}
            disabled={busy}
            className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {busy ? <Loader2 className="mr-2 size-4 animate-spin" /> : <Trash2 className="mr-2 size-4" strokeWidth={1.8} />}
            Supprimer définitivement
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}