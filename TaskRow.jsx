import { Link } from "@tanstack/react-router";
import { Draggable } from "@hello-pangea/dnd";
import { CalendarDays, GripVertical, MoreHorizontal, Trash2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { formatDue } from "@/lib/tasks";
import { splitGroceryTitle } from "@/lib/grocery";
import { categoryIcon } from "@/lib/groceryIcons";
import TaskCheckbox from "@/components/tasks/TaskCheckbox";
import DealList from "@/components/tasks/DealList";
import GroceryCheck from "@/components/tasks/GroceryCheck";

export default function TaskRow({
  task,
  index,
  assigneeName,
  colorId,
  store = false,
  deals,
  simple = false,
  category,
  onToggle,
  onDelete,
  onVerify,
}) {
  // A grocery product shows the confirmed split first, then its quantity underneath.
  const grocery = !store
    ? null
    : task.ingredient
      ? { name: task.ingredient, quantity: task.quantity || "" }
      : splitGroceryTitle(task.title);
  // The note sits on its own line, as plain text even when it was written in the rich editor.
  const note = store
    ? String(task.notes ?? "")
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/\s+/g, " ")
        .trim()
    : "";
  const CategoryIcon = simple ? categoryIcon(category) : null;

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={cn(
            "group flex items-start gap-2 rounded-xl pr-1 transition-colors",
            simple ? "py-0.5 pl-1" : "py-1.5",
            snapshot.isDragging ? "bg-card shadow-xl ring-1 ring-border" : "hover:bg-foreground/[0.035]",
          )}
        >
          <TaskCheckbox
            completed={!!task.completed}
            assigneeName={task.assignee_id ? assigneeName : null}
            colorId={colorId}
            store={store}
            onToggle={() => onToggle(task)}
          />

          <div className={cn("min-w-0 flex-1", simple ? "pt-1.5" : "pt-2")}>
            <div className="flex items-start gap-0.5">
              <Link
                to="/task/$taskId"
                params={{ taskId: task.id }}
                className={cn(
                  "block min-w-0 flex-1 text-[15px] leading-snug transition-colors active:opacity-70",
                  task.completed ? "text-muted-foreground/70 line-through decoration-1" : "text-foreground",
                )}
              >
                {simple ? (
                  <span className="flex min-w-0 items-center gap-2">
                    {CategoryIcon && (
                      <CategoryIcon className="size-4 shrink-0 text-primary/70" strokeWidth={1.8} />
                    )}
                    <span className="min-w-0 truncate">{grocery ? grocery.name : task.title}</span>
                    {grocery?.quantity && (
                      <span className="shrink-0 text-[12px] text-muted-foreground/70">{grocery.quantity}</span>
                    )}
                  </span>
                ) : (
                  <>
                    <span className="block">{grocery ? grocery.name : task.title}</span>
                    {grocery?.quantity && (
                      <span className="mt-0.5 block text-[12px] text-muted-foreground/70">{grocery.quantity}</span>
                    )}
                    {note && (
                      <span className="mt-0.5 block text-[12px] italic text-muted-foreground/60">{note}</span>
                    )}
                  </>
                )}
              </Link>
              {store && !simple && <GroceryCheck task={task} onVerify={onVerify} />}
            </div>
            {task.due_date && (
              <p className="mt-0.5 flex items-center gap-1 text-[12px] tabular-nums text-muted-foreground/70">
                <CalendarDays className="size-3" strokeWidth={1.8} />
                {formatDue(task.due_date)}
              </p>
            )}
            {store && <DealList deals={deals} />}
          </div>

          {!simple && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  aria-label="Options de la tâche"
                  className="hover-reveal mt-1 grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground/50 opacity-0 transition hover:bg-foreground/[0.06] hover:text-foreground group-hover:opacity-100 active:bg-foreground/[0.1]"
                >
                  <MoreHorizontal className="size-4" strokeWidth={1.9} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-44 rounded-2xl">
                <DropdownMenuItem
                  onClick={() => onDelete?.(task)}
                  className="gap-2 py-2.5 text-destructive focus:text-destructive"
                >
                  <Trash2 className="size-4" strokeWidth={1.8} />
                  Supprimer
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <span
            {...provided.dragHandleProps}
            aria-label="Déplacer la tâche"
            className="hover-reveal mt-1 grid size-11 cursor-grab touch-none place-items-center text-muted-foreground/30 opacity-0 transition group-hover:opacity-100 active:cursor-grabbing"
          >
            <GripVertical className="size-4" />
          </span>
        </div>
      )}
    </Draggable>
  );
}