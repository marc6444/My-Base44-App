import { useEffect, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Newspaper, RefreshCw } from "lucide-react";
import StoreFlyerCard from "@/components/flyers/StoreFlyerCard";
import PullToRefresh from "@/components/PullToRefresh";
import useGroceryStores from "@/lib/useGroceryStores";
import { getFlyers, getLastFlyers } from "@/lib/flyers-fns";

export const Route = createFileRoute("/_authed/circulaires")({
  head: () => ({ meta: [{ title: "Circulaires" }] }),
  component: FlyersPage,
});

const todayISO = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(new Date());

// "8 décembre à 11 h 42" — the moment of the last search.
const whenLabel = (iso) =>
  new Intl.DateTimeFormat("fr-CA", {
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "America/Toronto",
  }).format(new Date(iso));

function FlyersPage() {
  const { stores, ready } = useGroceryStores();
  const [today, setToday] = useState(null);
  const [searched, setSearched] = useState(false);
  useEffect(() => setToday(todayISO()), []);

  const queryClient = useQueryClient();
  const fetchFlyers = useServerFn(getFlyers);
  const fetchLast = useServerFn(getLastFlyers);

  // The last search is kept on the account: it shows before anything is launched.
  const { data: last } = useQuery({ queryKey: ["flyers-last"], queryFn: () => fetchLast() });

  const { data, isFetching, refetch, error } = useQuery({
    queryKey: ["flyers", today, stores.join("|")],
    queryFn: async () => {
      const result = await fetchFlyers({ data: { stores, today } });
      queryClient.invalidateQueries({ queryKey: ["flyers-last"] });
      return result;
    },
    enabled: searched && !!today && ready && stores.length > 0,
    staleTime: 30 * 60 * 1000,
  });

  const shown = data ?? last ?? null;
  const flyers = shown?.flyers ?? [];

  return (
    <div className="mx-auto w-full max-w-3xl px-5">
      <PullToRefresh onRefresh={() => refetch()}>
        <header className="flex items-start justify-between gap-3 pt-4">
          <div className="min-w-0">
            <p className="text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">Aubaines de la semaine</p>
            <h1 className="mt-1 font-heading text-[24px] leading-tight tracking-tight">Circulaires</h1>
            <p className="mt-1 text-[12px] text-muted-foreground/70">
              {shown?.at ? `Dernière recherche : ${whenLabel(shown.at)}` : "Aucune recherche lancée"}
            </p>
            {shown?.week && (
              <p className="mt-0.5 text-[11px] text-muted-foreground/55">
                Semaine du {shown.week.start} au {shown.week.end}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => (searched ? refetch() : setSearched(true))}
            aria-label="Rechercher à nouveau"
            className="grid size-11 shrink-0 place-items-center rounded-full border border-border bg-card/70 text-muted-foreground transition-colors hover:text-primary active:bg-foreground/[0.06]"
          >
            <RefreshCw className={isFetching ? "size-4 animate-spin" : "size-4"} strokeWidth={1.8} />
          </button>
        </header>

        <div className="mt-5 space-y-2">
          {error && (
            <p className="rounded-2xl border border-dashed border-border px-4 py-3.5 text-sm text-muted-foreground">
              La recherche a échoué. Touchez le bouton pour réessayer.
            </p>
          )}

          {!searched && flyers.length === 0 && (
            <button
              type="button"
              onClick={() => setSearched(true)}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-primary/30 bg-primary/[0.06] px-4 py-3 text-sm font-medium text-primary transition-colors active:bg-primary/[0.1]"
            >
              <Newspaper className="size-4" strokeWidth={1.8} />
              Chercher les circulaires de la semaine
            </button>
          )}

          {isFetching && flyers.length === 0 && (
            <div className="space-y-2">
              {stores.map((store) => (
                <div key={store} className="rounded-2xl border border-border bg-card/50 px-4 py-3.5">
                  <div className="h-3 w-24 animate-pulse rounded-full bg-foreground/10" />
                  <div className="mt-2 h-3 w-40 animate-pulse rounded-full bg-foreground/[0.07]" />
                </div>
              ))}
            </div>
          )}

          {flyers.map((flyer) => (
            <StoreFlyerCard key={flyer.store} flyer={flyer} />
          ))}
        </div>
      </PullToRefresh>
    </div>
  );
}