import { useState } from "react";
import { ArrowUpRight, Link2, Plus, X } from "lucide-react";
import { Input } from "@/components/ui/input";

function normalizeUrl(value) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

// Stored links are user-writable, so only http(s) may ever reach an href.
function safeHref(value) {
  try {
    const parsed = new URL(String(value ?? "").trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? parsed.href : null;
  } catch {
    return null;
  }
}

export default function LinkSection({ links, onChange }) {
  const [adding, setAdding] = useState(false);
  const [url, setUrl] = useState("");
  const [label, setLabel] = useState("");

  const commit = () => {
    const href = safeHref(normalizeUrl(url));
    if (!href) return;
    onChange([...links, { id: crypto.randomUUID(), url: href, label: label.trim() }]);
    setUrl("");
    setLabel("");
    setAdding(false);
  };

  return (
    <div className="space-y-2">
      {links.map((link) => {
        const href = safeHref(link.url);
        return (
          <div
            key={link.id}
            className="group flex items-center gap-3 rounded-2xl border border-border/70 bg-card/60 px-3.5 py-3 backdrop-blur-sm"
          >
            <Link2 className="size-4 shrink-0 text-primary/70" strokeWidth={1.8} />
            {href ? (
              <a href={href} target="_blank" rel="noreferrer noopener" className="min-w-0 flex-1">
                <p className="truncate text-sm text-foreground">{link.label || href}</p>
                {link.label && <p className="truncate text-[12px] text-muted-foreground">{href}</p>}
              </a>
            ) : (
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm text-muted-foreground">{link.label || "Lien non valide"}</p>
              </div>
            )}
            {href && (
              <a
                href={href}
                target="_blank"
                rel="noreferrer noopener"
                aria-label="Ouvrir le lien"
                className="text-muted-foreground/60 transition-colors hover:text-primary [@media(pointer:coarse)]:-my-1.5 [@media(pointer:coarse)]:grid [@media(pointer:coarse)]:size-11 [@media(pointer:coarse)]:place-items-center"
              >
                <ArrowUpRight className="size-4" strokeWidth={1.8} />
              </a>
            )}
            <button
              type="button"
              onClick={() => onChange(links.filter((l) => l.id !== link.id))}
              aria-label="Supprimer le lien"
              className="text-muted-foreground/50 transition-colors hover:text-destructive [@media(pointer:coarse)]:-my-1.5 [@media(pointer:coarse)]:grid [@media(pointer:coarse)]:size-11 [@media(pointer:coarse)]:place-items-center"
            >
              <X className="size-3.5" strokeWidth={2} />
            </button>
          </div>
        );
      })}

      {adding ? (
        <div className="space-y-2 rounded-2xl border border-border/70 bg-card/60 p-3 backdrop-blur-sm">
          <Input
            autoFocus
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && commit()}
            placeholder="https://…"
            className="h-9 rounded-xl text-sm"
          />
          <Input
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && commit()}
            placeholder="Libellé (facultatif)"
            className="h-9 rounded-xl text-sm"
          />
          <div className="flex justify-end gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="rounded-full px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={commit}
              className="rounded-full bg-primary px-3.5 py-1.5 text-xs font-medium text-primary-foreground"
            >
              Ajouter le lien
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setAdding(true)}
          className="flex w-full items-center gap-2 rounded-2xl border border-dashed border-border px-3.5 py-3 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
        >
          <Plus className="size-4" strokeWidth={1.8} />
          Ajouter un lien
        </button>
      )}
    </div>
  );
}