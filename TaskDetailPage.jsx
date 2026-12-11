import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { MoreHorizontal, Trash2 } from "lucide-react";
import { base44 } from "@/api/base44Client";
import { getList, setMemberColor, syncCalendar } from "@/lib/server-fns";
import { applyApprovedFormat } from "@/lib/grocery-fns";
import ColorSubmenu from "@/components/lists/ColorSubmenu";
import PhotoSection from "@/components/task-detail/PhotoSection";
import LinkSection from "@/components/task-detail/LinkSection";
import DueDateSection from "@/components/task-detail/DueDateSection";
import StoreSection from "@/components/task-detail/StoreSection";
import NotesSection from "@/components/task-detail/NotesSection";
import TaskCheckbox from "@/components/tasks/TaskCheckbox";
import { memberColors } from "@/lib/avatars";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

function Section({ label, children }) {
  return (
    <section className="mt-9">
      <h2 className="mb-3 text-[12px] uppercase tracking-[0.16em] text-muted-foreground/70">{label}</h2>
      {children}
    </section>
  );
}

export default function TaskDetailPage({ taskId }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const sync = useServerFn(syncCalendar);
  const applyFormat = useServerFn(applyApprovedFormat);
  const { data: task, isLoading } = useQuery({
    queryKey: ["task", taskId],
    queryFn: () => base44.entities.Task.get(taskId),
  });
  const { data: list } = useQuery({
    queryKey: ["list", task?.list_id],
    enabled: !!task?.list_id,
    queryFn: () => getList({ data: { id: task.list_id } }),
  });
  const runSync = () => {
    if (task?.list_id) sync({ data: { listId: task.list_id } }).catch(() => {});
  };

  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const titleRef = useRef(null);

  useEffect(() => {
    if (!task) return;
    const typingTitle = document.activeElement === titleRef.current;
    if (!typingTitle) setTitle(task.title ?? "");
    const typingNotes = document.activeElement?.closest?.(".ql-editor");
    if (!typingNotes) setNotes(task.notes ?? "");
  }, [task?.id, task?.updated_date]);

  // Optimistic: the screen updates at once, and rolls back with a toast if the save fails.
  const save = async (patch) => {
    const previous = queryClient.getQueryData(["task", taskId]);
    queryClient.setQueryData(["task", taskId], (current) => ({ ...(current ?? {}), ...patch }));
    try {
      const updated = await base44.entities.Task.update(taskId, patch);
      queryClient.setQueryData(["task", taskId], updated);
      return updated;
    } catch {
      if (previous) queryClient.setQueryData(["task", taskId], previous);
      toast.error("Le changement n'a pas pu être enregistré.");
      return null;
    }
  };

  useEffect(() => {
    if (!task || title === (task.title ?? "")) return;
    const timer = setTimeout(
      () => save({ title: title.trim() || (isGrocery ? "Produit sans titre" : "Tâche sans titre") }),
      700,
    );
    return () => clearTimeout(timer);
  }, [title]);

  useEffect(() => {
    if (!task || notes === (task.notes ?? "")) return;
    const timer = setTimeout(() => save({ notes }), 900);
    return () => clearTimeout(timer);
  }, [notes]);

  useEffect(() => {
    const off = base44.entities.Task.subscribe((event) => {
      if (event?.data?.id === taskId) queryClient.invalidateQueries({ queryKey: ["task", taskId] });
    });
    return () => off?.();
  }, [taskId, queryClient]);

  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  }, [title]);

  // A grocery list holds products: a supermarket replaces the deadline.
  const isGrocery = list?.kind === "grocery";
  const users = list?.members ?? [];
  const colors = memberColors(users, list?.memberColors);
  const assignee = users.find((member) => member.id === task?.assignee_id);

  // A product named in the grocery list takes the approved format of its ingredient:
  // the green check appears by itself once the name is saved.
  useEffect(() => {
    if (!isGrocery || !task || task.verified) return;
    if (!title.trim() || title !== task.title) return;
    applyFormat({ data: { taskIds: [taskId] } })
      .then(() => queryClient.invalidateQueries({ queryKey: ["task", taskId] }))
      .catch(() => {});
  }, [isGrocery, task?.id, task?.title, task?.verified, title, taskId, queryClient]);

  const saveColor = async (userId, color) => {
    if (!task?.list_id) return;
    await setMemberColor({ data: { id: task.list_id, userId, color } });
    queryClient.invalidateQueries({ queryKey: ["list", task.list_id] });
  };

  const remove = async () => {
    await base44.entities.Task.delete(taskId);
    queryClient.removeQueries({ queryKey: ["task", taskId] });
    runSync();
    if (task?.list_id) navigate({ to: "/list/$listId", params: { listId: task.list_id } });
    else navigate({ to: "/" });
  };

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 pt-10">
        <div className="h-7 w-2/3 animate-pulse rounded-full bg-foreground/10" />
        <div className="mt-8 h-24 animate-pulse rounded-2xl bg-foreground/[0.05]" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="mx-auto w-full max-w-2xl px-5 pt-16 text-center">
        <p className="text-sm text-muted-foreground">Cette tâche n'existe plus.</p>
        <Link to="/" className="mt-4 inline-block text-sm text-primary">
          Retour aux listes
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-5">
      <header className="flex items-center justify-end pt-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label="Options de la tâche"
              className="grid size-11 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground active:bg-foreground/[0.1]"
            >
              <MoreHorizontal className="size-5" strokeWidth={1.8} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52 rounded-2xl">
            <ColorSubmenu members={users} colors={colors} onChange={saveColor} />
            {users.length > 0 && <DropdownMenuSeparator />}
            <DropdownMenuItem
              onClick={() => setConfirmOpen(true)}
              className="gap-2 py-2.5 text-destructive focus:text-destructive"
            >
              <Trash2 className="size-4" strokeWidth={1.8} />
              Supprimer la tâche
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>

      <div className="mt-4 flex items-start gap-2">
        <TaskCheckbox
          completed={!!task.completed}
          assigneeName={task.assignee_id ? task.assignee_name || assignee?.name : null}
          colorId={colors[task.assignee_id]}
          size="lg"
          onToggle={() =>
            save({
              completed: !task.completed,
              completed_at: !task.completed ? new Date().toISOString() : "",
            })
          }
        />
        <textarea
          ref={titleRef}
          value={title}
          rows={1}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={isGrocery ? "Produit sans titre" : "Tâche sans titre"}
          className={cn(
            "w-full resize-none bg-transparent pt-2 font-heading text-[26px] leading-tight tracking-tight outline-none placeholder:text-muted-foreground/40",
            task.completed && "text-muted-foreground line-through decoration-1",
          )}
        />
      </div>

      {users.length > 1 && (
        <div className="mt-4 flex items-center gap-2">
          <span className="text-[12px] uppercase tracking-[0.14em] text-muted-foreground/60">Pour</span>
          <div className="flex rounded-full bg-foreground/[0.05] p-0.5">
            {users.map((user) => (
              <button
                key={user.id}
                type="button"
                onClick={() => save({ assignee_id: user.id, assignee_name: user.name })}
                className={cn(
                  "min-h-11 rounded-full px-3.5 text-[13px] transition-colors",
                  task.assignee_id === user.id
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {user.name.split(" ")[0]}
              </button>
            ))}
          </div>
        </div>
      )}

      {isGrocery ? (
        <Section label="Magasin">
          <StoreSection value={task.store ?? ""} onChange={(store) => save({ store })} />
        </Section>
      ) : (
        <Section label="Quand">
          <DueDateSection
            value={task.due_date ?? null}
            title={title || task.title}
            onChange={(due_date) => save({ due_date })}
          />
        </Section>
      )}

      <Section label="Notes">
        <NotesSection value={notes} onChange={setNotes} />
      </Section>

      <Section label="Photos">
        <PhotoSection images={task.images ?? []} onChange={(images) => save({ images })} />
      </Section>

      <Section label="Liens">
        <LinkSection links={task.links ?? []} onChange={(links) => save({ links })} />
      </Section>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="rounded-3xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-heading text-xl font-normal">Supprimer cette tâche ?</AlertDialogTitle>
            <AlertDialogDescription>
              Ses photos, liens et notes disparaîtront pour toutes les personnes de la liste. C'est définitif.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-full">Garder</AlertDialogCancel>
            <AlertDialogAction
              onClick={remove}
              className="rounded-full bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}