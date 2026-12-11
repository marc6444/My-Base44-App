import { Droppable } from "@hello-pangea/dnd";
import { ChevronDown, CircleDashed, GripVertical } from "lucide-react";
import TaskRow from "@/components/tasks/TaskRow";
import AddTaskRow from "@/components/tasks/AddTaskRow";
import { cn } from "@/lib/utils";

export default function UnassignedTasks({
  tasks,
  collapsed,
  onToggle,
  onToggleTask,
  onAdd,
  onDelete,
  handleProps,
}) {
  const openCount = tasks.filter((task) => !task.completed).length;

  return (
    <section>
      <div className="mb-2 flex items-center gap-1">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={!collapsed}
          className="flex min-h-11 min-w-0 flex-1 items-center justify-between gap-2 rounded-xl px-2 text-left transition-colors active:bg-foreground/[0.05]"
        >
        <div className="flex min-w-0 items-center gap-2">
          <span className="grid size-7 shrink-0 place-items-center rounded-full border border-dashed border-foreground/30 text-muted-foreground/70">
            <CircleDashed className="size-3.5" strokeWidth={1.8} />
          </span>
          <span className="truncate text-sm font-medium text-foreground">Tâches non assignées</span>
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
        <Droppable droppableId="__unassigned">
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
                  assigneeName={null}
                  onToggle={onToggleTask}
                  onDelete={onDelete}
                />
              ))}
              {provided.placeholder}
              {tasks.length === 0 && !snapshot.isDraggingOver && (
                <p className="px-3 py-4 text-[13px] text-muted-foreground/60">Aucune tâche en attente.</p>
              )}
            </div>
          )}
        </Droppable>
      )}

      {!collapsed && <AddTaskRow onAdd={onAdd} placeholder="Ajouter une tâche en attente" />}
    </section>
  );
}