import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Users } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { joinList } from "@/lib/server-fns";

export default function JoinList({ onJoined }) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const join = useServerFn(joinList);

  const submit = async (event) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const result = await join({ data: { code } });
      if (result?.error) setError(result.error);
      else {
        setCode("");
        setOpen(false);
        await onJoined?.(result.listId);
      }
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
        <Users className="size-4" strokeWidth={1.8} />
        Rejoindre une liste
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-border bg-card/60 px-4 py-3">
      <div className="flex items-center gap-2">
        <Input
          autoFocus
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Le code reçu"
          maxLength={8}
          className="h-10 rounded-full text-center font-mono uppercase tracking-[0.24em]"
        />
        <Button type="submit" disabled={busy || !code.trim()} className="h-10 shrink-0 rounded-full px-5">
          {busy ? <Loader2 className="size-4 animate-spin" /> : "Rejoindre"}
        </Button>
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setError("");
          }}
          className="shrink-0 px-1 text-xs text-muted-foreground hover:text-foreground"
        >
          Annuler
        </button>
      </div>
      {error && <p className="mt-2 text-xs text-destructive">{error}</p>}
    </form>
  );
}