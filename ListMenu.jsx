import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ArrowUpDown, Check, MoreHorizontal, RotateCcw, Share2, Trash2 } from "lucide-react";
import ShareListDialog from "@/components/lists/ShareListDialog";
import ColorSubmenu from "@/components/lists/ColorSubmenu";
import { ColorSwatchRow } from "@/components/lists/MemberColors";
import BottomSheet, { SheetRow } from "@/components/ui/BottomSheet";
import { deleteList, resetList } from "@/lib/server-fns";
import { SORT_OPTIONS, firstName } from "@/lib/tasks";
import { useCoarsePointer } from "@/hooks/useCoarsePointer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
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

function MenuTrigger(props) {
  return (
    <button
      type="button"
      aria-label="Options de la liste"
      className="grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground active:bg-foreground/[0.1]"
      {...props}
    >
      <MoreHorizontal className="size-5" strokeWidth={1.8} />
    </button>
  );
}

export default function ListMenu({
  list,
  listId,
  members,
  colors,
  sort,
  onSortChange,
  onChanged,
  onColorChange,
  onDeleted,
  onReset,
}) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const coarse = useCoarsePointer();
  const remove = useServerFn(deleteList);
  const empty = useServerFn(resetList);
  // Emptying only makes sense in the grocery list, where products carry their sections.
  const canReset = list?.kind === "grocery";

  const runReset = async () => {
    setBusy(true);
    try {
      await empty({ data: { id: listId } });
      setResetOpen(false);
      await onReset?.();
    } finally {
      setBusy(false);
    }
  };

  const run = async () => {
    setBusy(true);
    try {
      await remove({ data: { id: listId } });
      setConfirmOpen(false);
      await onDeleted?.();
    } finally {
      setBusy(false);
    }
  };

  const dialogs = (
    <>
      {list?.canManage && (
        <ShareListDialog
          list={list}
          onChanged={onChanged}
          open={shareOpen}
          onOpenChange={setShareOpen}
          trigger={false}
        />
      )}

      <AlertDialog open={resetOpen} onOpenChange={setResetOpen}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading text-xl font-normal">Réinitialiser la liste ?</AlertDialogTitle>
            <AlertDialogDescription>
              Tous les produits et leurs catégories seront retirés. La liste elle-même reste en place.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Annuler</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={runReset}
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Réinitialiser
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading text-xl font-normal">Supprimer cette liste ?</AlertDialogTitle>
            <AlertDialogDescription>
              Ses tâches, photos, liens et notes disparaîtront pour vous deux. C'est définitif.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Garder</AlertDialogCancel>
            <AlertDialogAction
              disabled={busy}
              onClick={run}
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );

  // Touch devices: the same options, as full-width rows in a bottom sheet.
  if (coarse) {
    return (
      <>
        <MenuTrigger onClick={() => setSheetOpen(true)} />
        <BottomSheet open={sheetOpen} onOpenChange={setSheetOpen} title="Options de la liste">
          <p className="px-3 pb-1 pt-1 text-[11px] uppercase tracking-[0.14em] text-muted-foreground/60">Trier par</p>
          {SORT_OPTIONS.map((option) => (
            <SheetRow
              key={option.id}
              label={option.label}
              active={sort === option.id}
              onClick={() => onSortChange?.(option.id)}
            >
              {sort === option.id && <Check className="size-4 shrink-0 text-primary" strokeWidth={2.4} />}
            </SheetRow>
          ))}

          {members?.length > 0 && (
            <>
              <p className="px-3 pb-1 pt-4 text-[11px] uppercase tracking-[0.14em] text-muted-foreground/60">
                Couleurs
              </p>
              <div className="space-y-2">
                {members.map((member) => (
                  <div key={member.id} className="rounded-2xl border border-border/70 bg-background/40 px-3 py-2.5">
                    <p className="mb-1.5 truncate text-[13px] text-muted-foreground">
                      {member.label ?? firstName({ full_name: member.name })}
                    </p>
                    <ColorSwatchRow member={member} colors={colors} onChange={onColorChange} coarse />
                  </div>
                ))}
              </div>
            </>
          )}

          {canReset && (
            <>
              <div className="my-2 h-px bg-border" />
              <SheetRow
                icon={RotateCcw}
                label="Réinitialiser la liste"
                onClick={() => {
                  setSheetOpen(false);
                  setResetOpen(true);
                }}
              />
            </>
          )}

          {list?.canManage && (
            <>
              <div className="my-2 h-px bg-border" />
              <SheetRow
                icon={Share2}
                label="Partager"
                onClick={() => {
                  setSheetOpen(false);
                  setShareOpen(true);
                }}
              />
              <SheetRow
                icon={Trash2}
                label="Supprimer la liste"
                destructive
                onClick={() => {
                  setSheetOpen(false);
                  setConfirmOpen(true);
                }}
              />
            </>
          )}
        </BottomSheet>
        {dialogs}
      </>
    );
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <MenuTrigger />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56 rounded-2xl">
          <DropdownMenuSub>
            <DropdownMenuSubTrigger className="gap-2 py-2.5 text-sm">
              <ArrowUpDown className="size-4" strokeWidth={1.8} />
              Trier par
            </DropdownMenuSubTrigger>
            <DropdownMenuSubContent className="w-44 rounded-2xl">
              <DropdownMenuRadioGroup value={sort} onValueChange={onSortChange}>
                {SORT_OPTIONS.map((option) => (
                  <DropdownMenuRadioItem key={option.id} value={option.id} className="text-sm">
                    {option.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            </DropdownMenuSubContent>
          </DropdownMenuSub>

          <ColorSubmenu members={members} colors={colors} onChange={onColorChange} />

          {canReset && (
            <DropdownMenuItem onClick={() => setResetOpen(true)} className="gap-2 py-2.5 text-sm">
              <RotateCcw className="size-4" strokeWidth={1.8} />
              Réinitialiser la liste
            </DropdownMenuItem>
          )}

          {list?.canManage && (
            <DropdownMenuItem onClick={() => setShareOpen(true)} className="gap-2 py-2.5 text-sm">
              <Share2 className="size-4" strokeWidth={1.8} />
              Partager
            </DropdownMenuItem>
          )}

          {list?.canManage && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => setConfirmOpen(true)}
                className="gap-2 py-2.5 text-sm text-destructive focus:text-destructive"
              >
                <Trash2 className="size-4" strokeWidth={1.8} />
                Supprimer la liste
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {dialogs}
    </>
  );
}