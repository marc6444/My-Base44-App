import { useState } from "react";
import { Check, Loader2, RotateCcw } from "lucide-react";
import BottomSheet from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { capitalize, splitGroceryTitle } from "@/lib/grocery";
import { cn } from "@/lib/utils";

// Tapping a word of the description adds it to the field; tapping it again takes it out.
function WordBar({ words, value, onChange }) {
  const parts = String(value ?? "").trim().split(/\s+/).filter(Boolean);
  const toggle = (word) =>
    onChange(parts.includes(word) ? parts.filter((part) => part !== word).join(" ") : [...parts, word].join(" "));

  return (
    <div className="flex flex-wrap gap-1.5 rounded-xl bg-foreground/[0.04] p-2">
      {words.map((word, index) => {
        const selected = parts.includes(word);
        return (
          <button
            key={`${word}-${index}`}
            type="button"
            onClick={() => toggle(word)}
            className={cn(
              "min-h-9 rounded-lg px-2.5 text-[14px] transition-colors",
              selected ? "bg-primary text-primary-foreground" : "bg-card text-foreground/80 ring-1 ring-border",
            )}
          >
            {word}
          </button>
        );
      })}
    </div>
  );
}

export default function GroceryCheck({ task, onVerify }) {
  const title = String(task.title ?? "");
  const words = title.trim().split(/\s+/).filter(Boolean);
  const verified = !!task.verified;

  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [note, setNote] = useState("");

  // The same button approves the ingredient, and unticks it once approved.
  const check = async () => {
    if (busy) return;
    setBusy(true);
    await onVerify?.(task, verified ? { verified: false } : undefined);
    setBusy(false);
  };

  // The ingredient, its quantity and its note are all written by hand, or picked in the description.
  const edit = () => {
    const guess = splitGroceryTitle(title);
    setName(task.ingredient || guess.name);
    setQuantity(task.quantity || guess.quantity);
    setNote(task.notes || "");
    setOpen(true);
  };

  const ingredient = capitalize(name);

  const save = async () => {
    if (!ingredient || busy) return;
    setBusy(true);
    const done = await onVerify?.(task, { ingredient, quantity: quantity.trim(), note: note.trim() });
    setBusy(false);
    if (done !== false) setOpen(false);
  };

  return (
    <>
      <div className="flex shrink-0 items-center">
        <button
          type="button"
          onClick={check}
          disabled={busy}
          aria-label={verified ? "Retirer des ingrédients approuvés" : "Approuver l'ingrédient"}
          className={cn(
            "grid size-9 place-items-center rounded-full transition-colors",
            verified ? "text-success" : "text-muted-foreground/35 hover:text-foreground active:bg-foreground/[0.06]",
          )}
        >
          {busy ? (
            <Loader2 className="size-4 animate-spin" strokeWidth={2} />
          ) : (
            <Check className="size-4" strokeWidth={verified ? 3 : 2} />
          )}
        </button>
        {words.length > 0 && (
          <button
            type="button"
            onClick={edit}
            aria-label="Quel est l'ingrédient ?"
            className="grid size-9 place-items-center rounded-full text-muted-foreground/35 transition-colors hover:text-foreground active:bg-foreground/[0.06]"
          >
            <RotateCcw className="size-3.5" strokeWidth={2} />
          </button>
        )}
      </div>

      <BottomSheet open={open} onOpenChange={setOpen} title="Quel est l'ingrédient ?">
        <div className="space-y-3 px-1 pb-3">
          <div className="space-y-1.5">
            <p className="px-1 text-[12px] uppercase tracking-[0.14em] text-muted-foreground/70">Description</p>
            <p className="selectable rounded-xl bg-foreground/[0.04] px-3 py-2 text-[14px] leading-relaxed text-foreground/85">
              {title}
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="px-1 text-[12px] uppercase tracking-[0.14em] text-muted-foreground/70">Ingrédient</p>
            <Input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Crème 35 %"
              className="min-h-11 rounded-xl text-[15px]"
            />
          </div>

          <div className="space-y-1.5">
            <p className="px-1 text-[12px] uppercase tracking-[0.14em] text-muted-foreground/70">Quantité</p>
            <Input
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              placeholder="430 ml - 1 3/4 tasse"
              className="min-h-11 rounded-xl text-[15px]"
            />
            <WordBar words={words} value={quantity} onChange={setQuantity} />
            <p className="px-1 text-[12px] text-muted-foreground/70">
              Écrivez la quantité, ou touchez ses mots dans la description.
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="px-1 text-[12px] uppercase tracking-[0.14em] text-muted-foreground/70">Note</p>
            <Input
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="haché, tiède…"
              className="min-h-11 rounded-xl text-[15px]"
            />
            <WordBar words={words} value={note} onChange={setNote} />
            <p className="px-1 text-[12px] text-muted-foreground/70">
              Écrivez une note, ou touchez ses mots dans la description.
            </p>
          </div>

          <div className="space-y-1 rounded-xl bg-foreground/[0.03] px-3 py-2 text-[13px]">
            <p>
              <span className="text-muted-foreground/70">Quantité : </span>
              <span className="font-medium text-foreground">{quantity.trim() || "—"}</span>
            </p>
            <p>
              <span className="text-muted-foreground/70">Note : </span>
              <span className="font-medium text-foreground">{note.trim() || "—"}</span>
            </p>
            <p>
              <span className="text-muted-foreground/70">Ingrédient : </span>
              <span className="font-medium text-foreground">{ingredient || "—"}</span>
            </p>
          </div>

          <Button onClick={save} disabled={busy || !ingredient} className="min-h-11 w-full rounded-full">
            {busy && <Loader2 className="mr-2 size-4 animate-spin" />}
            Enregistrer
          </Button>
        </div>
      </BottomSheet>
    </>
  );
}