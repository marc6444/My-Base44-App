import { useEffect, useState } from "react";
import { Check, Plus, X } from "lucide-react";
import BottomSheet, { SheetRow } from "@/components/ui/BottomSheet";
import { categoryIcon } from "@/lib/groceryIcons";

export default function CategoryPicker({ open, onOpenChange, categories, value, onPick, onAdd }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  useEffect(() => {
    if (!open) {
      setAdding(false);
      setDraft("");
    }
  }, [open]);

  const create = () => {
    const label = draft.trim();
    if (!label) return;
    onAdd(label);
    setAdding(false);
    setDraft("");
  };

  return (
    <BottomSheet open={open} onOpenChange={onOpenChange} title="Catégorie de l'ingrédient">
      {categories.map((entry) => {
        const Icon = categoryIcon(entry);
        return (
          <SheetRow
            key={entry.id}
            icon={Icon}
            label={entry.label}
            active={entry.id === value}
            onClick={() => onPick(entry.id)}
          >
            {entry.id === value && <Check className="size-4 shrink-0 text-primary" strokeWidth={2.2} />}
          </SheetRow>
        );
      })}

      {adding ? (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            create();
          }}
          className="mt-1 flex items-center gap-2 px-1 py-1"
        >
          <input
            autoFocus
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            placeholder="Ex. Épices et sauces"
            maxLength={40}
            className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3 py-2 text-[15px] outline-none focus:border-primary/50"
          />
          <button
            type="submit"
            disabled={!draft.trim()}
            className="shrink-0 rounded-xl bg-primary px-3 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
          >
            Créer
          </button>
        </form>
      ) : (
        <SheetRow icon={Plus} label="Nouvelle catégorie" onClick={() => setAdding(true)} />
      )}

      {value && !adding && <SheetRow icon={X} label="Sans catégorie" onClick={() => onPick("")} />}
    </BottomSheet>
  );
}