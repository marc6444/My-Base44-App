import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Plus } from "lucide-react";
import { createList } from "@/lib/server-fns";

export default function NewList({ onCreated }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const create = useServerFn(createList);

  const commit = async () => {
    const title = value.trim();
    if (!title) {
      setOpen(false);
      setValue("");
      return;
    }
    setBusy(true);
    try {
      await create({ data: { title } });
      setValue("");
      setOpen(false);
      await onCreated?.();
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-3.5 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
      >
        <Plus className="size-4" strokeWidth={1.8} />
        Nouvelle liste
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2 rounded-2xl border border-border bg-card/60 px-4 py-2.5">
      {busy ? (
        <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />
      ) : (
        <Plus className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.8} />
      )}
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
        maxLength={80}
        placeholder="Nom de la liste"
        className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/60"
      />
    </div>
  );
}