import { useState } from "react";
import { Plus } from "lucide-react";

export default function AddTaskRow({ onAdd, placeholder = "Ajouter une tâche" }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");

  const commit = () => {
    const title = value.trim();
    if (title) onAdd(title);
    setValue("");
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-foreground/[0.04] hover:text-foreground"
      >
        <Plus className="size-4" strokeWidth={1.8} />
        {placeholder}
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-xl bg-foreground/[0.04] px-3 py-2">
      <Plus className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.8} />
      <input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") commit();
          if (e.key === "Escape") {
            setValue("");
            setOpen(false);
          }
        }}
        placeholder="Titre de la tâche"
        className="w-full bg-transparent text-[15px] text-foreground outline-none placeholder:text-muted-foreground/60"
      />
    </div>
  );
}