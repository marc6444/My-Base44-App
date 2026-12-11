import { useState } from "react";
import { Plus, X } from "lucide-react";

export default function IngredientsSection({ items, onChange }) {
  const [value, setValue] = useState("");

  const add = () => {
    const next = value.trim();
    if (!next) return;
    setValue("");
    onChange([...items, next]);
  };

  return (
    <div className="space-y-1">
      {items.length === 0 ? (
        <p className="px-1 py-2 text-[13px] text-muted-foreground/70">Aucun ingrédient pour l'instant.</p>
      ) : (
        <ul className="space-y-0.5">
          {items.map((item, index) => (
            <li key={`${item}-${index}`} className="flex items-center gap-1">
              <span className="min-w-0 flex-1 truncate text-[14px] text-foreground/85">{item}</span>
              <button
                type="button"
                onClick={() => onChange(items.filter((_, i) => i !== index))}
                aria-label={`Retirer ${item}`}
                className="grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground/35 transition-colors hover:text-destructive active:bg-foreground/[0.06]"
              >
                <X className="size-3.5" strokeWidth={2} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-2 flex items-center gap-2 rounded-xl bg-foreground/[0.04] px-3 py-1">
        <Plus className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.8} />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") add();
          }}
          placeholder="Ajouter un ingrédient"
          className="min-h-9 w-full bg-transparent text-[14px] text-foreground outline-none placeholder:text-muted-foreground/60"
        />
      </div>
    </div>
  );
}