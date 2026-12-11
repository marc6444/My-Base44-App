import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Plus } from "lucide-react";
import HabitualCard from "@/components/habits/HabitualCard";
import PullToRefresh from "@/components/PullToRefresh";
import { createHabitual, getHabituals } from "@/lib/server-fns";

export const Route = createFileRoute("/_authed/habitudes")({
  head: () => ({ meta: [{ title: "Listes habituelles" }] }),
  component: HabitudesPage,
});

function HabitudesPage() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["habituals"],
    queryFn: () => getHabituals(),
    staleTime: 10_000,
  });
  const lists = data?.lists ?? [];
  const create = useServerFn(createHabitual);
  const [value, setValue] = useState("");
  const [open, setOpen] = useState(false);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["habituals"] });

  const commit = async () => {
    const title = value.trim();
    setValue("");
    setOpen(false);
    if (!title) return;
    await create({ data: { title } });
    refresh();
  };

  return (
    <PullToRefresh onRefresh={refresh}>
      <div className="mx-auto w-full max-w-3xl px-5">
        <div className="pt-4">
          <p className="text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">À piocher</p>
          <h1 className="mt-1 font-heading text-[28px] leading-tight tracking-tight text-foreground">
            Listes habituelles
          </h1>
          <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
            Vos listes standards : renommez-les, ajoutez ou retirez des éléments, puis cochez ceux à créer comme tâches.
          </p>
        </div>

        <div className="mt-5 space-y-2">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="size-5 animate-pulse rounded-full bg-primary/40" />
            </div>
          ) : (
            lists.map((entry) => <HabitualCard key={entry.id} entry={entry} onChanged={refresh} />)
          )}

          {open ? (
            <div className="flex items-center gap-2 rounded-2xl border border-border bg-card/60 px-4 py-2.5">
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
                maxLength={80}
                placeholder="Nom de la liste"
                className="w-full bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/60"
              />
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex w-full items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-3.5 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
            >
              <Plus className="size-4" strokeWidth={1.8} />
              Nouvelle liste habituelle
            </button>
          )}
        </div>
      </div>
    </PullToRefresh>
  );
}