import { useState } from "react";
import { ChevronDown, ExternalLink, Newspaper } from "lucide-react";
import { cn } from "@/lib/utils";

function dates(from, to) {
  if (!from && !to) return null;
  if (from && to) return `Du ${from} au ${to}`;
  return from ? `À partir du ${from}` : `Jusqu'au ${to}`;
}

// Folded by default: only the store name and its link show, the deals wait to be opened.
export default function StoreFlyerCard({ flyer }) {
  const [open, setOpen] = useState(false);
  const hasFlyer = !!flyer.url || flyer.deals.length > 0;
  const validity = dates(flyer.validFrom, flyer.validTo);

  return (
    <section className="rounded-2xl border border-border bg-card/70">
      <div className="flex items-center gap-2 px-2 py-2">
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 rounded-xl px-2 text-left active:bg-foreground/[0.06]"
        >
          <ChevronDown
            className={cn(
              "size-4 shrink-0 text-muted-foreground/60 transition-transform",
              open && "rotate-180",
            )}
            strokeWidth={2}
          />
          <span className="min-w-0 flex-1 truncate font-heading text-[17px] tracking-tight">{flyer.store}</span>
        </button>

        {flyer.url && (
          <a
            href={flyer.url}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-3 py-2 text-[12px] text-foreground/80 transition-colors hover:text-primary active:bg-foreground/[0.06]"
          >
            Ouvrir
            <ExternalLink className="size-3.5" strokeWidth={1.8} />
          </a>
        )}
      </div>

      {open && (
        <div className="px-4 pb-3.5">
          <p className="truncate text-[12px] text-muted-foreground/70">
            {hasFlyer ? flyer.flyerName || "Circulaire de la semaine" : "Aucune circulaire trouvée cette semaine"}
          </p>
          {hasFlyer && validity && <p className="mt-0.5 text-[11px] text-muted-foreground/55">{validity}</p>}

          {flyer.deals.length > 0 ? (
            <ul className="mt-2.5 space-y-1">
              {flyer.deals.map((deal) => (
                <li
                  key={`${deal.item}-${deal.price}`}
                  className="flex items-baseline justify-between gap-3 border-t border-border/60 pt-1 first:border-0 first:pt-0"
                >
                  <span className="min-w-0 flex-1 text-[14px] leading-snug">{deal.item}</span>
                  <span className="shrink-0 font-heading text-[14px] text-primary">{deal.price}</span>
                </li>
              ))}
            </ul>
          ) : (
            hasFlyer && (
              <p className="mt-2 flex items-center gap-1.5 text-[12px] text-muted-foreground/60">
                <Newspaper className="size-3.5" strokeWidth={1.7} />
                Aubaines non détaillées
              </p>
            )
          )}
        </div>
      )}
    </section>
  );
}