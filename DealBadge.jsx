import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { ExternalLink, Loader2, Tag } from "lucide-react";
import BottomSheet from "@/components/ui/BottomSheet";
import { Image } from "@/components/ui/image";
import { base44 } from "@/api/base44Client";
import { getDealShot } from "@/lib/flyers-fns";

export default function DealBadge({ deal }) {
  const [open, setOpen] = useState(false);
  const [shot, setShot] = useState(null);
  const [exact, setExact] = useState(true);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const capture = useServerFn(getDealShot);

  // The crop on the price is taken the first time the deal is opened.
  const openDeal = async () => {
    setOpen(true);
    if (shot || !deal.url) return;
    setBusy(true);
    setFailed(false);
    try {
      const result = await capture({ data: { url: deal.url, price: deal.price, product: deal.product } });
      if (!result?.fileUri) {
        setFailed(true);
        return;
      }
      setExact(result.exact !== false);
      const { signed_url } = await base44.integrations.Core.CreateFileSignedUrl({
        file_uri: result.fileUri,
        expires_in: 3600,
      });
      setShot(signed_url);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={openDeal}
        aria-label={`Voir le rabais chez ${deal.store}`}
        className="flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-card pl-1.5 pr-2.5 transition-transform active:scale-[0.97]"
      >
        {shot ? (
          <Image src={shot} alt="" className="size-6 shrink-0 rounded-full object-cover" />
        ) : (
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/[0.09]">
            <Tag className="size-3 text-primary" strokeWidth={2} />
          </span>
        )}
        <span className="max-w-[7.5rem] truncate text-[11px] text-muted-foreground/80">{deal.store}</span>
        <span className="text-[12px] font-semibold tabular-nums text-primary">{deal.price}</span>
      </button>

      <BottomSheet open={open} onOpenChange={setOpen} title="Prix affiché en circulaire">
        <div className="space-y-2 px-1 pb-3">
          <div className="flex items-baseline justify-between gap-2">
            <p className="min-w-0 flex-1 text-[14px] leading-snug">{deal.product || "Produit en circulaire"}</p>
            <p className="shrink-0 font-heading text-[18px] text-primary">{deal.price}</p>
          </div>
          <p className="text-[12px] text-muted-foreground/80">
            chez {deal.store}
            {deal.validTo ? ` · jusqu'au ${deal.validTo}` : ""}
          </p>

          {busy && (
            <div className="flex aspect-[4/3] w-full flex-col items-center justify-center gap-2 rounded-xl border border-border bg-muted/50 text-[12px] text-muted-foreground">
              <Loader2 className="size-4 animate-spin" strokeWidth={1.8} />
              Capture du prix en cours…
            </div>
          )}

          {!busy && shot && !exact && (
            <p className="text-[12px] text-muted-foreground/70">
              Vue de la circulaire — le prix s'y trouve.
            </p>
          )}

          {!busy && shot && (
            <a href={deal.url} target="_blank" rel="noreferrer noopener" className="block">
              <Image
                src={shot}
                alt={`Prix affiché chez ${deal.store}`}
                className="max-h-[60vh] w-full rounded-xl border border-border bg-card object-contain"
              />
            </a>
          )}

          {!busy && !shot && failed && (
            <p className="rounded-xl border border-dashed border-border px-3 py-2.5 text-[12px] text-muted-foreground">
              La capture du prix n'a pas abouti. Ouvrez la circulaire pour voir le prix.
            </p>
          )}

          {deal.flyerName && <p className="text-[12px] text-muted-foreground/70">{deal.flyerName}</p>}

          {deal.url && (
            <a
              href={deal.url}
              target="_blank"
              rel="noreferrer noopener"
              className="mt-1 flex min-h-11 items-center justify-center gap-2 rounded-xl border border-border bg-background px-3 text-[14px] text-foreground/85 transition-colors active:bg-foreground/[0.06]"
            >
              Ouvrir la circulaire
              <ExternalLink className="size-3.5" strokeWidth={1.8} />
            </a>
          )}
        </div>
      </BottomSheet>
    </>
  );
}