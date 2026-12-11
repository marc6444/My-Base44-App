import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Check, ChevronLeft, ChevronRight, ListPlus, Loader2, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import BottomSheet from "@/components/ui/BottomSheet";
import { base44 } from "@/api/base44Client";
import { getHabituals } from "@/lib/server-fns";
import { applyApprovedFormat } from "@/lib/grocery-fns";
import { cn } from "@/lib/utils";

export default function HabitualPicker({
  open,
  onOpenChange,
  lists = [],
  fixedListId = null,
  assigneeId = "",
  assigneeName = "",
  onAdded,
}) {
  const [chosenId, setChosenId] = useState(null);
  const [targetId, setTargetId] = useState(null);
  const [selected, setSelected] = useState([]);
  const [quantities, setQuantities] = useState({});
  const [busy, setBusy] = useState(false);
  const applyFormat = useServerFn(applyApprovedFormat);

  const { data: habits } = useQuery({
    queryKey: ["habituals"],
    queryFn: () => getHabituals(),
    enabled: open,
    staleTime: 30_000,
  });
  const catalog = habits?.lists ?? [];
  const chosen = catalog.find((entry) => entry.id === chosenId) ?? null;
  const activeTargetId = fixedListId ?? targetId ?? lists[0]?.id ?? null;
  const target = lists.find((entry) => entry.id === activeTargetId) ?? null;

  const close = () => {
    setChosenId(null);
    setSelected([]);
    setQuantities({});
    setBusy(false);
    onOpenChange(false);
  };

  const toggle = (title) =>
    setSelected((prev) => (prev.includes(title) ? prev.filter((item) => item !== title) : [...prev, title]));

  const qty = (title) => quantities[title] ?? 1;
  const setQty = (title, next) =>
    setQuantities((prev) => ({ ...prev, [title]: Math.max(1, Math.min(99, next)) }));

  const add = async () => {
    if (!target || selected.length === 0 || busy) return;
    setBusy(true);
    const members = (target.members ?? []).map((member) => member.id ?? member);
    try {
      const withQuantity = !!chosen?.withQuantity;
      const created = await base44.entities.Task.bulkCreate(
        selected.map((title) => ({
          title: withQuantity && qty(title) > 1 ? `${title} ×${qty(title)}` : title,
          completed: false,
          list_id: target.id,
          assignee_id: assigneeId,
          assignee_name: assigneeName,
          members,
          pair_key: target.id,
          notes: "",
          links: [],
          images: [],
        })),
      );
      // In a grocery list, the approved format of each ingredient is applied on arrival.
      const ids = (Array.isArray(created) ? created : created?.items ?? []).map((task) => task.id).filter(Boolean);
      if (ids.length > 0) await applyFormat({ data: { taskIds: ids } }).catch(() => {});
      const count = selected.length;
      close();
      toast.success(`${count} tâche${count > 1 ? "s" : ""} ajoutée${count > 1 ? "s" : ""}`);
      await onAdded?.();
    } catch {
      setBusy(false);
      toast.error("Les tâches n'ont pas pu être ajoutées.");
    }
  };

  return (
    <BottomSheet
      open={open}
      onOpenChange={(next) => (next ? onOpenChange(true) : close())}
      title={chosen ? chosen.title : "Listes habituelles"}
    >
      {!chosen ? (
        <div className="pb-2">
          <p className="px-3 pb-2 text-[13px] text-muted-foreground/70">
            Choisissez une liste standard, puis les éléments à ajouter.
          </p>
          <div className="space-y-0.5">
            {catalog.length === 0 && (
              <p className="px-3 py-3 text-[13px] text-muted-foreground/70">
                Aucune liste habituelle pour l'instant.
              </p>
            )}
            {catalog.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => {
                  setChosenId(entry.id);
                  setSelected([]);
                }}
                className="flex min-h-12 w-full items-center gap-3 rounded-2xl px-3 text-left transition-colors active:bg-foreground/[0.08]"
              >
                <span className="min-w-0 flex-1 truncate text-[15px] text-foreground">{entry.title}</span>
                <span className="text-[12px] tabular-nums text-muted-foreground/70">{entry.items.length}</span>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground/50" strokeWidth={1.8} />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="pb-2">
          <button
            type="button"
            onClick={() => {
              setChosenId(null);
              setSelected([]);
            }}
            className="mb-1 flex min-h-11 items-center gap-1 rounded-xl px-3 text-[13px] text-muted-foreground transition-colors active:bg-foreground/[0.06]"
          >
            <ChevronLeft className="size-4" strokeWidth={1.8} />
            Autres listes
          </button>

          {!fixedListId && (
            <div className="pb-3">
              <p className="px-3 pb-1.5 text-[12px] uppercase tracking-[0.14em] text-muted-foreground/60">
                Ajouter à
              </p>
              <div className="flex flex-wrap gap-1.5 px-2">
                {lists.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setTargetId(entry.id)}
                    className={cn(
                      "min-h-9 rounded-full px-3 text-[13px] transition-colors",
                      entry.id === activeTargetId
                        ? "bg-primary text-primary-foreground"
                        : "bg-foreground/[0.06] text-foreground/80",
                    )}
                  >
                    {entry.title}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="space-y-0.5">
            {chosen.items.map((title) => {
              const active = selected.includes(title);
              return (
                <div key={title} className="flex min-h-11 items-center gap-2 rounded-xl px-3">
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggle(title)}
                    className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left transition-colors active:opacity-70"
                  >
                    <span
                      className={cn(
                        "grid size-5 shrink-0 place-items-center rounded-md border transition-colors",
                        active ? "border-primary bg-primary text-primary-foreground" : "border-border",
                      )}
                    >
                      {active && <Check className="size-3.5" strokeWidth={3} />}
                    </span>
                    <span
                      className={cn(
                        "min-w-0 flex-1 truncate text-[15px]",
                        active ? "text-foreground" : "text-foreground/80",
                      )}
                    >
                      {title}
                    </span>
                  </button>

                  {active && chosen.withQuantity && (
                    <span className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        aria-label={`Moins ${title}`}
                        disabled={qty(title) <= 1}
                        onClick={() => setQty(title, qty(title) - 1)}
                        className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors active:bg-foreground/[0.08] disabled:opacity-25"
                      >
                        <Minus className="size-3.5" strokeWidth={2} />
                      </button>
                      <span className="w-5 text-center text-[13px] tabular-nums text-foreground">{qty(title)}</span>
                      <button
                        type="button"
                        aria-label={`Plus ${title}`}
                        onClick={() => setQty(title, qty(title) + 1)}
                        className="grid size-9 place-items-center rounded-full text-muted-foreground transition-colors active:bg-foreground/[0.08]"
                      >
                        <Plus className="size-3.5" strokeWidth={2} />
                      </button>
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2 px-1 pt-3">
            <button
              type="button"
              onClick={() =>
                setSelected(selected.length === chosen.items.length ? [] : chosen.items)
              }
              className="min-h-11 rounded-full px-3 text-[13px] text-muted-foreground transition-colors active:bg-foreground/[0.06]"
            >
              {selected.length === chosen.items.length ? "Aucun" : "Tout"}
            </button>
            <button
              type="button"
              onClick={add}
              disabled={busy || selected.length === 0}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full bg-primary px-4 text-[14px] font-medium text-primary-foreground transition-opacity disabled:opacity-40"
            >
              {busy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <ListPlus className="size-4" strokeWidth={1.9} />
              )}
              {selected.length > 0
                ? `Ajouter ${selected.length} tâche${selected.length > 1 ? "s" : ""}`
                : "Ajouter"}
            </button>
          </div>
        </div>
      )}
    </BottomSheet>
  );
}