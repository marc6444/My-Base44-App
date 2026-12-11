import { useEffect, useState } from "react";
import { DragDropContext, Draggable, Droppable } from "@hello-pangea/dnd";
import TaskColumn from "@/components/tasks/TaskColumn";
import UnassignedTasks from "@/components/tasks/UnassignedTasks";
import { sortTasks } from "@/lib/tasks";
import { cn } from "@/lib/utils";

const UNASSIGNED = "__unassigned";
const NO_STORE = "__nostore";
const NO_STORE_LABEL = "Sans magasin";

export default function TaskBoard({
  tasks,
  users,
  colors,
  deals,
  sort,
  simple = false,
  categoryOf,
  categoryOrderFor,
  showUnassigned,
  sectionOrder,
  groupBy = "member",
  onReorderSections,
  onToggle,
  onAdd,
  onMove,
  onDelete,
  onVerify,
}) {
  // Every section starts folded: the list opens on a calm overview.
  const [expanded, setExpanded] = useState({});
  const toggleSection = (id) => setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

  const [order, setOrder] = useState(sectionOrder ?? []);
  const saved = JSON.stringify(sectionOrder ?? []);
  useEffect(() => {
    setOrder(sectionOrder ?? []);
  }, [saved]);

  const openTasks = tasks.filter((task) => !task.completed);
  const byStore = groupBy === "store";

  // A grocery list is split by supermarket instead of by collaborator.
  const available = byStore
    ? [...new Set(openTasks.map((task) => task.store || NO_STORE))]
    : [...(showUnassigned ? [UNASSIGNED] : []), ...users.map((user) => user.id)];

  const ordered = [
    ...order.filter((id) => available.includes(id)),
    ...available.filter((id) => !order.includes(id)),
  ];

  const handleDragEnd = (result) => {
    if (!result.destination) return;

    if (result.type === "section") {
      const next = [...ordered];
      const [moved] = next.splice(result.source.index, 1);
      next.splice(result.destination.index, 0, moved);
      setOrder(next);
      onReorderSections(next);
      return;
    }

    onMove(result.draggableId, result.destination.droppableId);
  };

  const unassigned = sortTasks(openTasks.filter((task) => !task.assignee_id), sort);

  // The products of a store follow the order its sections are walked in, which
  // is what the simplified view reads like.
  const storeTasks = (store) => {
    const rows = sortTasks(
      openTasks.filter((task) => (task.store || NO_STORE) === store),
      sort,
    );
    if (!simple) return rows;
    const sequence = categoryOrderFor?.(store) ?? [];
    const rank = (task) => {
      const index = sequence.indexOf(categoryOf?.(task)?.id);
      return index === -1 ? sequence.length : index;
    };
    return [...rows].sort((a, b) => rank(a) - rank(b));
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <Droppable droppableId="sections" type="section" direction="vertical">
        {(outer) => (
          <div ref={outer.innerRef} {...outer.droppableProps} className="flex flex-col gap-6">
            {ordered.map((id, index) => (
              <Draggable key={id} draggableId={`section-${id}`} index={index} type="section">
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    className={cn(
                      "group min-w-0 w-full rounded-2xl transition-colors",
                      snapshot.isDragging && "bg-card shadow-xl ring-1 ring-border",
                    )}
                  >
                    {byStore ? (
                      <TaskColumn
                        handleProps={provided.dragHandleProps}
                        user={{ id, full_name: id === NO_STORE ? NO_STORE_LABEL : id }}
                        title={id === NO_STORE ? NO_STORE_LABEL : id}
                        colorId={colors?.[id]}
                        isStore
                        simple={simple}
                        categoryOf={categoryOf}
                        deals={deals}
                        collapsed={!expanded[id]}
                        onToggleCollapse={() => toggleSection(id)}
                        tasks={storeTasks(id)}
                        onToggle={onToggle}
                        onAdd={(title) => onAdd(title, "", id === NO_STORE ? "" : id)}
                        onDelete={onDelete}
                        onVerify={onVerify}
                      />
                    ) : id === UNASSIGNED ? (
                      <UnassignedTasks
                        handleProps={provided.dragHandleProps}
                        tasks={unassigned}
                        collapsed={!expanded[UNASSIGNED]}
                        onToggle={() => toggleSection(UNASSIGNED)}
                        onToggleTask={onToggle}
                        onAdd={(title) => onAdd(title, "")}
                        onDelete={onDelete}
                      />
                    ) : (
                      <TaskColumn
                        handleProps={provided.dragHandleProps}
                        user={users.find((user) => user.id === id)}
                        colorId={colors?.[id]}
                        collapsed={!expanded[id]}
                        onToggleCollapse={() => toggleSection(id)}
                        tasks={sortTasks(
                          openTasks.filter((task) => task.assignee_id === id),
                          sort,
                        )}
                        onToggle={onToggle}
                        onAdd={(title) => onAdd(title, id)}
                        onDelete={onDelete}
                        onVerify={onVerify}
                      />
                    )}
                  </div>
                )}
              </Draggable>
            ))}
            {outer.placeholder}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
}