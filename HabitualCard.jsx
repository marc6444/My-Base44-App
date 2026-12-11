import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ChevronDown, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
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
import { Switch } from "@/components/ui/switch";
import { deleteHabitual, saveHabitual } from "@/lib/server-fns";
import { cn } from "@/lib/utils";

export default function HabitualCard({ entry, onChanged }) {
  const save = useServerFn(saveHabitual);
  const remove = useServerFn(deleteHabitual);
  const [title, setTitle] = useState(entry.title);
  const [value, setValue] = useState("");
  const [collapsed, setCollapsed] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const patch = async (data) => {
    const res = await save({ data: { id: entry.id, ...data } });
    if (res?.error) toast.error(res.error);
    await onChanged?.();
  };

  const commitTitle = () => {
    const next = title.trim();
    if (next === entry.title) return;
    if (!next) {
      setTitle(entry.title);
      return;
    }
    patch({ title: next });
  };

  const addItem = () => {
    const next = value.trim();
    if (!next) return;
    setValue("");
    patch({ items: [...entry.items, next] });
  };

  const removeItem = (item) => patch({ items: entry.items.filter((current) => current !== item) });

  const removeList = async () => {
    await remove({ data: { id: entry.id } });
    await onChanged?.();
  };

  return (
    <div className="rounded-2xl border border-border bg-card/60 px-2 py-2.5">
      <div className="flex items-center gap-1">
        <button
          type="button"
          onClick={() => setCollapsed((prev) => !prev)}
          aria-expanded={!collapsed}
          aria-label={collapsed ? "Déplier la liste" : "Replier la liste"}
          className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground/55 transition-colors active:bg-foreground/[0.06]"
        >
          <ChevronDown
            className={cn("size-4 transition-transform", collapsed && "-rotate-90")}
            strokeWidth={1.9}
          />
        </button>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={commitTitle}
          maxLength={80}
          aria-label="Nom de la liste"
          className="min-h-9 min-w-0 flex-1 bg-transparent font-heading text-[17px] tracking-tight text-foreground outline-none"
        />
        {collapsed && (
          <span className="shrink-0 text-[12px] tabular-nums text-muted-foreground/50">
            {entry.items.length}
          </span>
        )}
        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          aria-label="Supprimer cette liste"
          className="grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground/50 transition-colors hover:text-destructive active:bg-foreground/[0.06]"
        >
          <Trash2 className="size-4" strokeWidth={1.8} />
        </button>
      </div>

      {!collapsed && (
        <div className="px-2 pb-1">
          {entry.items.length > 0 && (
            <ul className="space-y-0.5">
              {entry.items.map((item) => (
                <li key={item} className="flex items-center gap-1">
                  <span className="min-w-0 flex-1 truncate text-[14px] text-foreground/85">{item}</span>
                  <button
                    type="button"
                    onClick={() => removeItem(item)}
                    aria-label={`Retirer ${item}`}
                    className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground/35 transition-colors hover:text-destructive active:bg-foreground/[0.06]"
                  >
                    <X className="size-3.5" strokeWidth={2} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl bg-foreground/[0.03] px-3 py-2">
            <div className="min-w-0">
              <p className="text-[13px] text-foreground/85">Quantité</p>
              <p className="text-[11px] leading-snug text-muted-foreground/60">
                Demander une quantité pour chaque élément
              </p>
            </div>
            <Switch
              checked={!!entry.withQuantity}
              onCheckedChange={(next) => patch({ withQuantity: next })}
              aria-label="Quantité pour cette liste"
            />
          </div>

          <div className="mt-2 flex items-center gap-2 rounded-xl bg-foreground/[0.04] px-3 py-1">
            <Plus className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.8} />
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") addItem();
              }}
              placeholder="Ajouter un élément"
              className="min-h-9 w-full bg-transparent text-[14px] text-foreground outline-none placeholder:text-muted-foreground/60"
            />
          </div>
        </div>
      )}

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading text-xl font-normal">
              Supprimer « {entry.title} » ?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Ses éléments standards seront retirés. Les tâches déjà ajoutées ne changent pas.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Garder</AlertDialogCancel>
            <AlertDialogAction
              onClick={removeList}
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}