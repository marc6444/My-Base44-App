import { useEffect, useState } from "react";
import { Pencil } from "lucide-react";

export default function EditableTitle({ value, onSave }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value ?? "");

  useEffect(() => {
    setDraft(value ?? "");
  }, [value]);

  const commit = async () => {
    setEditing(false);
    const next = draft.trim();
    if (!next || next === value) {
      setDraft(value ?? "");
      return;
    }
    await onSave(next);
  };

  if (editing) {
    return (
      <input
        autoFocus
        value={draft}
        maxLength={80}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
          if (e.key === "Escape") {
            setDraft(value ?? "");
            setEditing(false);
          }
        }}
        className="w-full bg-transparent font-heading text-[28px] leading-tight tracking-tight text-foreground outline-none"
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => setEditing(true)}
      aria-label="Renommer la liste"
      className="group flex min-h-11 max-w-full items-center gap-2 text-left"
    >
      <span className="truncate font-heading text-[28px] leading-tight tracking-tight text-foreground">
        {value || "Sans titre"}
      </span>
      <Pencil
        className="size-3.5 shrink-0 text-muted-foreground/40 transition-colors group-hover:text-primary"
        strokeWidth={1.8}
      />
    </button>
  );
}