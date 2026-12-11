import { Suspense, lazy } from "react";
import { createFileRoute } from "@tanstack/react-router";

const TaskDetailPage = lazy(() => import("@/components/pages/TaskDetailPage"));

export const Route = createFileRoute("/_authed/task/$taskId")({
  head: () => ({ meta: [{ title: "Tâche" }] }),
  component: TaskDetailRoute,
});

function TaskDetailRoute() {
  const { taskId } = Route.useParams();
  return (
    <Suspense
      fallback={
        <div className="mx-auto w-full max-w-2xl px-5 pt-10">
          <div className="h-7 w-2/3 animate-pulse rounded-full bg-foreground/10" />
          <div className="mt-8 h-24 animate-pulse rounded-2xl bg-foreground/[0.05]" />
        </div>
      }
    >
      <TaskDetailPage taskId={taskId} />
    </Suspense>
  );
}