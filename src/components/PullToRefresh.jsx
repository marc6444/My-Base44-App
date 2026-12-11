import { useRef, useState } from "react";
import { ArrowDown, Loader2 } from "lucide-react";

const THRESHOLD = 64;
const MAX = 84;

export default function PullToRefresh({ onRefresh, children }) {
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const startY = useRef(null);

  const reset = () => {
    startY.current = null;
    setPull(0);
  };

  const onTouchStart = (event) => {
    if (busy) return;
    if (window.scrollY > 0) return;
    startY.current = event.touches[0].clientY;
  };

  const onTouchMove = (event) => {
    if (startY.current == null || busy) return;
    const delta = event.touches[0].clientY - startY.current;
    if (delta <= 0) {
      setPull(0);
      return;
    }
    setPull(Math.min(delta * 0.55, MAX));
  };

  const onTouchEnd = async () => {
    if (startY.current == null) return;
    const reached = pull >= THRESHOLD;
    startY.current = null;
    if (!reached) {
      setPull(0);
      return;
    }
    setPull(THRESHOLD);
    setBusy(true);
    try {
      await onRefresh?.();
    } finally {
      setBusy(false);
      reset();
    }
  };

  return (
    <div onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={reset}>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed left-1/2 z-40 -translate-x-1/2 transition-opacity duration-150"
        style={{ top: "calc(env(safe-area-inset-top, 0px) + 64px)", opacity: pull > 10 || busy ? 1 : 0 }}
      >
        <div className="grid size-10 place-items-center rounded-full bg-card shadow-md ring-1 ring-border">
          {busy ? (
            <Loader2 className="size-4 animate-spin text-primary" />
          ) : (
            <ArrowDown
              className="size-4 text-muted-foreground transition-transform"
              style={{ transform: `rotate(${Math.min(pull * 3, 180)}deg)` }}
            />
          )}
        </div>
      </div>
      <div
        style={{
          // No transform while idle: a transformed ancestor would offset dragged items from the cursor.
          transform: pull > 0 ? `translateY(${pull * 0.5}px)` : "none",
          transition: pull === 0 ? "transform 180ms ease-out" : "none",
        }}
      >
        {children}
      </div>
    </div>
  );
}