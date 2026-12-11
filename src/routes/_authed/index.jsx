import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ListChecks, ListPlus, Newspaper, UtensilsCrossed } from "lucide-react";
import HabitualPicker from "@/components/habits/HabitualPicker";
import ListCard from "@/components/lists/ListCard";
import NewList from "@/components/lists/NewList";
import JoinList from "@/components/lists/JoinList";
import PullToRefresh from "@/components/PullToRefresh";
import { base44 } from "@/api/base44Client";
import { getLists } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/")({
  head: () => ({ meta: [{ title: "Page d'accueil" }] }),
  component: ListsPage,
});

function ListsPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({ queryKey: ["lists"], queryFn: () => getLists(), staleTime: 10_000 });
  const me = data?.me;
  const lists = data?.lists ?? [];
  const [pickerOpen, setPickerOpen] = useState(false);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["lists"] });

  useEffect(() => {
    const offLists = base44.entities.List.subscribe(() => refresh());
    const offTasks = base44.entities.Task.subscribe(() => refresh());
    return () => {
      offLists?.();
      offTasks?.();
    };
  }, [queryClient]);

  const pullRefresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["lists"] });
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-5">
      <PullToRefresh onRefresh={pullRefresh}>
        {isLoading || !me ? (
          <div className="mt-16 flex justify-center">
            <div className="size-5 animate-pulse rounded-full bg-primary/40" />
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-end gap-2 pt-4">
              <div className="min-w-0">
                <p className="truncate text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">
                  Les vôtres et celles qu'on partage
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2">
                  <Link
                    to="/"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary px-4 font-heading text-[15px] tracking-tight text-primary-foreground"
                  >
                    <ListChecks className="size-4" strokeWidth={1.9} />
                    Mes listes
                  </Link>
                  <Link
                    to="/repas"
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-card/70 px-4 font-heading text-[15px] tracking-tight text-foreground/80 transition-colors hover:text-primary active:bg-foreground/[0.06]"
                  >
                    <UtensilsCrossed className="size-3.5" strokeWidth={1.8} />
                    Repas de la semaine
                  </Link>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {lists.map((list) => (
                <ListCard key={list.id} list={list} openCount={list.openCount ?? 0} />
              ))}
              <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                <div className="flex-1">
                  <NewList onCreated={refresh} />
                </div>
                <div className="flex-1">
                  <JoinList
                    onJoined={async (listId) => {
                      await refresh();
                      if (listId) navigate({ to: "/list/$listId", params: { listId } });
                    }}
                  />
                </div>
                <div className="flex-1">
                  <button
                    type="button"
                    onClick={() => setPickerOpen(true)}
                    className="flex w-full items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-3.5 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
                  >
                    <ListPlus className="size-4" strokeWidth={1.8} />
                    Listes habituelles
                  </button>
                </div>
              </div>

              <Link
                to="/circulaires"
                className="mt-2 flex w-full items-center justify-between gap-3 rounded-2xl border border-border bg-card/70 px-4 py-3.5 text-sm text-foreground/80 transition-colors hover:text-primary active:bg-foreground/[0.06]"
              >
                <span className="flex items-center gap-2">
                  <Newspaper className="size-4" strokeWidth={1.8} />
                  Circulaires
                </span>
                <span className="text-[12px] text-muted-foreground/60">Les aubaines de la semaine</span>
              </Link>
            </div>
          </>
        )}
      </PullToRefresh>

      <HabitualPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        lists={lists}
        assigneeId={me?.id}
        assigneeName={me?.name ?? ""}
        onAdded={async () => {
          await refresh();
        }}
      />
    </div>
  );
}