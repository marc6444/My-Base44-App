import { useCallback, useEffect, useMemo, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Eye, EyeOff, ListPlus, Loader2, Plus, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import TaskBoard from "@/components/tasks/TaskBoard";
import CompletedSection from "@/components/tasks/CompletedSection";
import HabitualPicker from "@/components/habits/HabitualPicker";
import EditableTitle from "@/components/lists/EditableTitle";
import ListMenu from "@/components/lists/ListMenu";
import PullToRefresh from "@/components/PullToRefresh";
import { base44 } from "@/api/base44Client";
import { getList, renameList, setMemberColor, setSectionOrder, setStoreColor, syncCalendar } from "@/lib/server-fns";
import { addGroceryProduct, getApprovedIngredients, verifyGroceryItem } from "@/lib/grocery-fns";
import { memberColors, storeColors } from "@/lib/avatars";
import useGroceryStores from "@/lib/useGroceryStores";
import useGroceryCategories from "@/lib/useGroceryCategories";
import useSimplifiedView from "@/lib/useSimplifiedView";
import { normalizeIngredient, splitGroceryTitle } from "@/lib/grocery";
import { getBestDeals } from "@/lib/flyers-fns";
import { useAuth } from "@/lib/AuthContext";

const todayISO = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Toronto" }).format(new Date());

export const Route = createFileRoute("/_authed/list/$listId")({
  head: () => ({ meta: [{ title: "Liste" }] }),
  component: ListPage,
});

function ListPage() {
  const { listId } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: list } = useQuery({ queryKey: ["list", listId], queryFn: () => getList({ data: { id: listId } }) });

  const [tasks, setTasks] = useState([]);
  const [sort, setSort] = useState("recent");
  const [pickerOpen, setPickerOpen] = useState(false);
  // The last search is kept on the list: `searched` holds a fresh one, otherwise the saved one shows.
  const [searched, setSearched] = useState(null);
  const [dealsBusy, setDealsBusy] = useState(false);
  const { stores: usualStores } = useGroceryStores();
  const [simple, setSimple] = useSimplifiedView();
  const { categories, orderFor } = useGroceryCategories();
  const approvedList = useServerFn(getApprovedIngredients);
  const { data: approved } = useQuery({ queryKey: ["approved-ingredients"], queryFn: () => approvedList() });

  // Ticked tasks drop out of the board and sit at the bottom for the delay set in the account settings.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);
  const sync = useServerFn(syncCalendar);
  const rename = useServerFn(renameList);
  const saveSectionOrder = useServerFn(setSectionOrder);
  const bestDeals = useServerFn(getBestDeals);
  const verifyItem = useServerFn(verifyGroceryItem);
  const addGrocery = useServerFn(addGroceryProduct);

  const runSync = () => sync({ data: { listId } }).catch(() => {});

  // "Imbattables": one search, launched by hand, that finds the cheapest store for each product.
  const searchBest = async () => {
    const items = tasks
      .filter((task) => !task.completed && (task.ingredient || task.title)?.trim())
      // The confirmed ingredient is what the stores are searched for, not the raw line.
      .map((task) => ({ id: task.id, title: (task.ingredient || task.title).trim() }));
    if (items.length === 0) {
      toast.error("Ajoutez des produits avant de chercher.");
      return;
    }

    // Only the person's own stores — all of them, predefined by the app — are compared.
    const pool = usualStores;
    setDealsBusy(true);
    try {
      const result = await bestDeals({ data: { stores: pool, items, today: todayISO(), listId } });
      // One ingredient, several stores: every deal found is kept, per product.
      const found = {};
      for (const deal of result.deals) (found[deal.id] ??= []).push(deal);
      setSearched(found);
      if (result.deals.length === 0) toast("Aucun rabais trouvé cette semaine.");
    } catch {
      toast.error("La recherche n'a pas abouti.");
    } finally {
      setDealsBusy(false);
    }
  };

  const load = useCallback(async () => {
    if (!listId) return;
    const rows = await base44.entities.Task.filter({ list_id: listId });
    setTasks(Array.isArray(rows) ? rows : []);
  }, [listId]);

  useEffect(() => {
    load();
    runSync();
  }, [load]);

  useEffect(() => {
    const offTasks = base44.entities.Task.subscribe(() => load());
    const offLists = base44.entities.List.subscribe(() =>
      queryClient.invalidateQueries({ queryKey: ["list", listId] }),
    );
    return () => {
      offTasks?.();
      offLists?.();
    };
  }, [load, listId, queryClient]);

  const grocery = list?.kind === "grocery";
  const members = list?.members ?? [];
  const memberIds = members.map((member) => member.id);
  const users = members.map((member) => ({ id: member.id, full_name: member.name }));
  const colors = memberColors(members, list?.memberColors);
  // Grocery sections are supermarkets: each one has its own colour.
  const stores = grocery
    ? [...new Set(tasks.map((task) => task.store).filter(Boolean))].sort((a, b) => a.localeCompare(b, "fr"))
    : [];
  const storeColorMap = storeColors(stores, list?.storeColors);

  // A product's section comes from the format approved for its ingredient.
  const categoryById = new Map(categories.map((entry) => [entry.id, entry]));
  const approvedCategory = {};
  for (const row of approved?.ingredients ?? []) {
    if (row.category) approvedCategory[normalizeIngredient(row.ingredient)] = row.category;
  }
  const categoryOf = (task) => {
    const name = task.ingredient || splitGroceryTitle(task.title).name;
    return categoryById.get(approvedCategory[normalizeIngredient(name)]) ?? null;
  };

  // The rabais found at the last search stay on the list until a new one replaces them.
  const savedDeals = useMemo(() => {
    const found = {};
    for (const deal of list?.deals ?? []) (found[deal.id] ??= []).push(deal);
    return found;
  }, [list?.deals]);
  const deals = searched ?? savedDeals;

  const doneDelay = Number(user?.done_delay_minutes ?? 45) * 60 * 1000;
  const doneAt = (task) => new Date(task.completed_at || task.updated_date || 0).getTime();
  const justDone = tasks
    .filter((task) => task.completed && doneAt(task) > now - doneDelay)
    .sort((a, b) => doneAt(b) - doneAt(a));

  const toggle = async (task) => {
    const completed = !task.completed;
    const completed_at = completed ? new Date().toISOString() : "";
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, completed, completed_at } : t)));
    try {
      await base44.entities.Task.update(task.id, { completed, completed_at });
      runSync();
    } catch {
      setTasks((prev) =>
        prev.map((t) =>
          t.id === task.id ? { ...t, completed: task.completed, completed_at: task.completed_at } : t,
        ),
      );
      toast.error("Le changement n'a pas pu être enregistré.");
    }
  };

  // A confirmed article keeps its ingredient/quantity split for every next transfer.
  const verify = async (task, correction) => {
    try {
      const result = await verifyItem({
        data: {
          taskId: task.id,
          ingredient: correction?.ingredient,
          quantity: correction?.quantity,
          note: correction?.note,
          verified: correction?.verified,
        },
      });
      if (result?.error) {
        toast.error(result.error);
        return false;
      }
      setTasks((prev) =>
        prev.map((entry) =>
          entry.id === task.id
            ? {
                ...entry,
                verified: result.verified !== false,
                ingredient: result.ingredient ?? "",
                quantity: result.quantity ?? "",
                notes: result.note ?? entry.notes,
              }
            : entry,
        ),
      );
      return true;
    } catch {
      toast.error("L'ingrédient n'a pas pu être enregistré.");
      return false;
    }
  };

  const add = async (title, assigneeId, store = "") => {
    // In the grocery list, the approved format of the ingredient is matched on add.
    if (grocery) {
      try {
        const result = await addGrocery({ data: { listId, title, store } });
        if (result?.error) toast.error(result.error);
        else {
          await load();
          runSync();
        }
      } catch {
        toast.error("Le produit n'a pas pu être ajouté.");
      }
      return;
    }

    const assignee = members.find((member) => member.id === assigneeId);
    const tempId = `temp-${Date.now()}`;
    setTasks((prev) => [
      {
        id: tempId,
        title,
        completed: false,
        list_id: listId,
        assignee_id: assigneeId,
        assignee_name: assignee?.name ?? "",
        store,
        created_date: new Date().toISOString(),
      },
      ...prev,
    ]);

    try {
      const created = await base44.entities.Task.create({
        title,
        completed: false,
        list_id: listId,
        assignee_id: assigneeId,
        assignee_name: assignee?.name ?? "",
        store,
        members: memberIds,
        pair_key: listId,
        notes: "",
        links: [],
        images: [],
      });
      setTasks((prev) => prev.map((task) => (task.id === tempId ? created : task)));
      runSync();
    } catch {
      setTasks((prev) => prev.filter((task) => task.id !== tempId));
      toast.error("La tâche n'a pas pu être ajoutée.");
    }
  };

  const move = async (taskId, target) => {
    const assignee = members.find((member) => member.id === target);
    const previous = tasks.find((task) => task.id === taskId);
    // In the grocery list, sections are supermarkets: dragging changes the store.
    const patch = grocery
      ? { store: target === "__nostore" ? "" : target }
      : { assignee_id: assignee?.id ?? "", assignee_name: assignee?.name ?? "" };
    setTasks((prev) => prev.map((task) => (task.id === taskId ? { ...task, ...patch } : task)));
    try {
      await base44.entities.Task.update(taskId, patch);
      runSync();
    } catch {
      if (previous) {
        setTasks((prev) =>
          prev.map((task) =>
            task.id === taskId
              ? grocery
                ? { ...task, store: previous.store ?? "" }
                : { ...task, assignee_id: previous.assignee_id, assignee_name: previous.assignee_name }
              : task,
          ),
        );
      }
      toast.error("La tâche n'a pas pu être déplacée.");
    }
  };

  // A product is a task of the grocery list, opened on its own page.
  const addProduct = async () => {
    try {
      const created = await base44.entities.Task.create({
        title: "",
        completed: false,
        list_id: listId,
        members: memberIds,
        pair_key: listId,
        store: "",
        notes: "",
        links: [],
        images: [],
      });
      queryClient.invalidateQueries({ queryKey: ["list", listId] });
      navigate({ to: "/task/$taskId", params: { taskId: created.id } });
    } catch {
      toast.error("Le produit n'a pas pu être créé.");
    }
  };

  const removeTask = async (task) => {
    const previous = tasks;
    setTasks((prev) => prev.filter((entry) => entry.id !== task.id));
    try {
      await base44.entities.Task.delete(task.id);
      runSync();
    } catch {
      setTasks(previous);
      toast.error("La tâche n'a pas pu être supprimée.");
    }
  };

  const saveTitle = async (title) => {
    await rename({ data: { id: listId, title } });
    queryClient.invalidateQueries({ queryKey: ["list", listId] });
    queryClient.invalidateQueries({ queryKey: ["lists"] });
  };

  const saveColor = async (userId, color) => {
    await setMemberColor({ data: { id: listId, userId, color } });
    queryClient.invalidateQueries({ queryKey: ["list", listId] });
  };

  const saveStoreColor = async (store, color) => {
    await setStoreColor({ data: { id: listId, store, color } });
    queryClient.invalidateQueries({ queryKey: ["list", listId] });
  };

  const reorderSections = async (order) => {
    const res = await saveSectionOrder({ data: { id: listId, order } });
    if (res?.error) toast.error(res.error);
    queryClient.invalidateQueries({ queryKey: ["list", listId] });
  };

  const pullRefresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["list", listId] });
    await load();
  };

  if (!list) {
    return (
      <div className="mx-auto w-full max-w-3xl px-5 pt-16">
        <div className="mx-auto size-5 animate-pulse rounded-full bg-primary/40" />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-3xl px-5">
      <PullToRefresh onRefresh={pullRefresh}>
        <header className="flex items-start justify-between gap-3 pt-4">
          <div className="min-w-0 flex-1">
            <EditableTitle value={list.title} onSave={saveTitle} />
            <p className="mt-1 text-[12px] text-muted-foreground/70">
              {list.shared
                ? `Partagée avec ${
                    members
                      .filter((member) => member.id !== list.viewerId)
                      .map((member) => member.name.split(" ")[0])
                      .join(", ") || "une autre personne"
                  }`
                : "Personnelle — personne d'autre ne la voit"}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1 pt-1">
            {grocery && (
              <button
                type="button"
                onClick={() => setSimple(!simple)}
                aria-pressed={simple}
                aria-label={simple ? "Afficher la vue complète" : "Vue simplifiée"}
                className={cn(
                  "grid size-11 place-items-center rounded-full transition-colors",
                  simple
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground/60 hover:bg-foreground/[0.06] hover:text-foreground active:bg-foreground/[0.1]",
                )}
              >
                {simple ? (
                  <EyeOff className="size-5" strokeWidth={1.8} />
                ) : (
                  <Eye className="size-5" strokeWidth={1.8} />
                )}
              </button>
            )}
            <ListMenu
              list={list}
              listId={listId}
              members={grocery ? stores.map((store) => ({ id: store, name: store, label: store })) : members}
              colors={grocery ? storeColorMap : colors}
              sort={sort}
              onSortChange={setSort}
              onChanged={() => queryClient.invalidateQueries({ queryKey: ["list", listId] })}
              onColorChange={grocery ? saveStoreColor : saveColor}
              onReset={load}
              onDeleted={() => {
                queryClient.invalidateQueries({ queryKey: ["lists"] });
                navigate({ to: "/" });
              }}
            />
          </div>
        </header>

        <div className="mt-5">
          <TaskBoard
            tasks={tasks}
            users={users}
            colors={grocery ? storeColorMap : colors}
            deals={grocery ? deals : undefined}
            sort={sort}
            simple={simple}
            categoryOf={categoryOf}
            categoryOrderFor={orderFor}
            groupBy={grocery ? "store" : "member"}
            showUnassigned={!!list.shared && !grocery}
            sectionOrder={list.sectionOrder}
            onReorderSections={reorderSections}
            onToggle={toggle}
            onAdd={add}
            onMove={move}
            onDelete={removeTask}
            onVerify={verify}
          />

          {grocery && (
            <button
              type="button"
              onClick={searchBest}
              disabled={dealsBusy}
              className="mt-2 flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-primary/30 bg-primary/[0.06] px-3 py-2.5 text-sm font-medium text-primary transition-colors disabled:opacity-60"
            >
              {dealsBusy ? (
                <Loader2 className="size-4 animate-spin" strokeWidth={1.8} />
              ) : (
                <Sparkles className="size-4" strokeWidth={1.8} />
              )}
              {dealsBusy ? "Recherche des rabais…" : "Rabais par ingrédient"}
            </button>
          )}

          {grocery && (
            <button
              type="button"
              onClick={addProduct}
              className="mt-2 flex w-full items-center gap-2 rounded-xl border border-dashed border-border px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
            >
              <Plus className="size-4" strokeWidth={1.8} />
              Ajouter un produit
            </button>
          )}

          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="mt-2 flex w-full items-center gap-2 rounded-xl border border-dashed border-border px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:border-primary/50 hover:text-primary"
          >
            <ListPlus className="size-4" strokeWidth={1.8} />
            Ajouter une liste
          </button>

          <CompletedSection tasks={justDone} onToggle={toggle} />
        </div>
      </PullToRefresh>

      <HabitualPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        lists={[{ id: listId, title: list.title, members }]}
        fixedListId={listId}
        assigneeId={list.viewerId}
        assigneeName={members.find((member) => member.id === list.viewerId)?.name ?? ""}
        onAdded={load}
      />
    </div>
  );
}