import { Suspense, lazy } from "react";

const RichText = lazy(() => import("@/components/task-detail/RichText"));

export default function NotesSection({ value, onChange }) {
  return (
    <div className="overflow-hidden rounded-2xl">
      <Suspense fallback={<div className="h-[240px] animate-pulse rounded-2xl bg-foreground/[0.05]" />}>
        <RichText value={value} onChange={onChange} />
      </Suspense>
    </div>
  );
}