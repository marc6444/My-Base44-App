import { Droppable } from "@hello-pangea/dnd";
import { ChevronDown, GripVertical, Store } from "lucide-react";
import TaskRow from "@/components/tasks/TaskRow";
import AddTaskRow from "@/components/tasks/AddTaskRow";
import { cn } from "@/lib/utils";
import { avatarClass } from "@/lib/avatars";
import { firstName, initial } from "@/lib/tasks";

export default function TaskColumn({
  user,
  title,
  colorId,
  isStore = false,
  simple = false,
  categoryOf,
  tasks,
  collapsed,
  onToggleCollapse,
  onToggle,
  onAdd,
  onDelete,
  onVerify,
  deals,
  handleProps,
}) {
  const openCount = tasks.filter((t) => !t.completed).length;

  return (
    <section className="flex min-w-0 flex-col">
      <div className="mb-2 flex items-center gap-1">
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-expanded={!collapsed}
          className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-2 text-left transition-colors active:bg-foreground/[0.05]"
        >
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={cn(
              "grid size-7 shrink-0 place-items-center rounded-full font-heading text-[12px]",
              colorId ? avatarClass(colorId) : "bg-foreground/[0.07] text-foreground",
            )}
          >
            {isStore ? <Store className="size-3.5" strokeWidth={2} /> : initial(user)}
          </span>
          <span className="truncate text-sm font-medium text-foreground">{title ?? firstName(user)}</span>
        </div>
        <span className="flex shrink-0 items-center gap-1.5">
          <span className="text-[12px] tabular-nums text-muted-foreground/70">{openCount}</span>
          <ChevronDown
            className={cn("size-4 text-muted-foreground/60 transition-transform", collapsed && "-rotate-90")}
            strokeWidth={1.8}
          />
        </span>
        </button>
        <span
          {...handleProps}
          aria-label="Déplacer la section"
          className="hover-reveal grid size-11 shrink-0 cursor-grab touch-none place-items-center text-muted-foreground/40 opacity-0 transition group-hover:opacity-100 active:cursor-grabbing"
        >
          <GripVertical className="size-4" />
        </span>
      </div>

      {!collapsed && (
        <Droppable droppableId={user.id}>
          {(provided, snapshot) => (
            <div
              ref={provided.innerRef}
              {...provided.droppableProps}
              className={cn(
                "min-h-[64px] rounded-2xl p-1 transition-colors duration-200",
                snapshot.isDraggingOver && "bg-primary/[0.07]",
              )}
            >
              {tasks.map((task, index) => (
                <TaskRow
                  key={task.id}
                  task={task}
                  index={index}
                  assigneeName={task.assignee_name || user.full_name}
                  colorId={colorId}
                  store={isStore}
                  simple={simple}
                  category={categoryOf?.(task)}
                  deals={deals?.[task.id]}
                  onToggle={onToggle}
                  onDelete={onDelete}
                  onVerify={onVerify}
                />
              ))}
              {provided.placeholder}
              {tasks.length === 0 && !snapshot.isDraggingOver && (
                <p className="px-3 py-4 text-[13px] text-muted-foreground/60">Rien pour l'instant.</p>
              )}
            </div>
          )}
        </Droppable>
      )}

      {!collapsed && <AddTaskRow onAdd={onAdd} />}
    </section>
  );
}