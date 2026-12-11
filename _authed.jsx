import { useEffect, useRef } from "react";
import { Outlet, createFileRoute, useRouterState } from "@tanstack/react-router";
import AppBar from "@/components/AppBar";
import BottomTabs from "@/components/BottomTabs";
import { AuthGateError, requireSignedIn } from "@/components/auth/AuthGate";
import { ThemeProvider } from "@/lib/ThemeContext";

export const Route = createFileRoute("/_authed")({
  ssr: false,
  beforeLoad: requireSignedIn,
  errorComponent: AuthGateError,
  component: AuthedLayout,
});

function AuthedLayout() {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const depth = pathname.split("/").filter(Boolean).length;
  const previousDepth = useRef(depth);
  const direction = depth >= previousDepth.current ? 1 : -1;

  useEffect(() => {
    previousDepth.current = depth;
  }, [depth]);

  return (
    <ThemeProvider>
      <div className="flex min-h-screen flex-col">
        <AppBar />
        <main className="page-bottom flex-1">
          {/* A CSS animation instead of an inline transform: a persistent transform on this
              wrapper would offset dragged tasks from the cursor. */}
          <div key={pathname} className="page-enter" style={{ "--enter-x": `${direction * 24}px` }}>
            <Outlet />
          </div>
        </main>
        <BottomTabs />
      </div>
    </ThemeProvider>
  );
}