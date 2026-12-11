import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Share2, Users } from "lucide-react";
import JoinList from "@/components/lists/JoinList";
import ShareListDialog from "@/components/lists/ShareListDialog";
import PullToRefresh from "@/components/PullToRefresh";
import { getLists } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/partager")({
  head: () => ({ meta: [{ title: "Partager" }] }),
  component: PartagerPage,
});

function PartagerPage() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data, isLoading } = useQuery({ queryKey: ["lists"], queryFn: () => getLists(), staleTime: 10_000 });
  const lists = data?.lists ?? [];

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["lists"] });

  return (
    <PullToRefresh onRefresh={refresh}>
      <div className="mx-auto w-full max-w-3xl px-5">
      <div className="pt-4">
        <p className="text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">Listes partagées</p>
        <h1 className="mt-1 font-heading text-[28px] leading-tight tracking-tight text-foreground">Partager</h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
          Une liste personnelle reste la vôtre. Partagez-la avec un code : la personne qui le saisit voit la liste et
          peut modifier ses tâches.
        </p>
      </div>

      <div className="mt-5">
        <JoinList
          onJoined={async (listId) => {
            await refresh();
            if (listId) navigate({ to: "/list/$listId", params: { listId } });
          }}
        />
      </div>

      <div className="mt-6 space-y-2">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <div className="size-5 animate-pulse rounded-full bg-primary/40" />
          </div>
        ) : (
          lists.map((list) => (
            <div
              key={list.id}
              className="flex items-center gap-3 rounded-2xl border border-border bg-card/60 px-4 py-3 backdrop-blur-sm"
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-foreground/[0.06] text-muted-foreground">
                {list.shared ? <Users className="size-4" strokeWidth={1.8} /> : <Share2 className="size-4" strokeWidth={1.8} />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-heading text-[17px] tracking-tight text-foreground">{list.title}</p>
                <p className="text-[12px] text-muted-foreground/70">
                  {list.shared
                    ? list.inviteCode
                      ? `Code ${list.inviteCode}`
                      : "Partagée"
                    : "Personnelle"}
                </p>
              </div>
              {list.canManage ? (
                <ShareListDialog list={list} onChanged={refresh} />
              ) : (
                <span className="text-[12px] text-muted-foreground/70">Partagée par d'autres</span>
              )}
            </div>
          ))
        )}
      </div>
      </div>
    </PullToRefresh>
  );
}