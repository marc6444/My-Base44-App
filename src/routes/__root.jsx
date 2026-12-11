import { HeadContent, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { DefaultCatchBoundary } from "@/components/DefaultCatchBoundary";
import { NotFound } from "@/components/NotFound";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/AuthContext";
import { FontProvider } from "@/lib/FontContext";
import { ThemeModeProvider } from "@/lib/ThemeModeContext";
import { Base44Scripts } from "base44:document";
import appCss from "@/index.css?url";

export const Route = createRootRoute({
  // Per-page <title>/meta come from each route's head(); this is the shared base.
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1, viewport-fit=cover" },
      { name: "theme-color", content: "#35453C" },
      { name: "theme-color", media: "(prefers-color-scheme: dark)", content: "#0F1626" },
      { title: "Page d'accueil" },
      { name: "description", content: "Les listes de tâches partagées entre deux personnes." },
    ],
    // No icon link: the platform adds the app's logo when serving.
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@400;500;600&family=DM+Sans:wght@400;500;700&family=DM+Serif+Display&family=Fraunces:opsz,wght@9..144,300..700&family=Inter:wght@300..600&family=Karla:wght@400;500;700&family=Lora:wght@400..600&family=Manrope:wght@400..700&family=Playfair+Display:wght@400..700&family=Space+Grotesk:wght@400..700&display=swap",
      },
      { rel: "stylesheet", href: appCss },
    ],
  }),
  errorComponent: DefaultCatchBoundary,
  notFoundComponent: () => <NotFound />,
  shellComponent: RootDocument,
  component: RootComponent,
});

// Blocking, before first paint: an Android WebView paints the stored palette on the
// very first frame. ThemeModeContext / ThemeContext still own the runtime value and
// overwrite this initial state as soon as they mount.
const THEME_BOOT_SCRIPT = `(function(){try{var m=localStorage.getItem("twogether:theme-mode");var dark=m==="dark"||(m!=="light"&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;if(dark){r.classList.add("dark");if(!r.dataset.theme)r.dataset.theme="midnight";}else{r.classList.remove("dark");}}catch(e){}})();`;

function RootComponent() {
  return (
    <ThemeModeProvider>
      <FontProvider>
        <AuthProvider>
          <Outlet />
          <Toaster />
        </AuthProvider>
      </FontProvider>
    </ThemeModeProvider>
  );
}

// The document. There is no index.html: the server renders <html> from here.
function RootDocument({ children }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT }} />
      </head>
      {/* data-react-root: the builder's preview bridge looks for #root and falls back to this. */}
      <body data-react-root="true">
        {children}
        <Base44Scripts />
        <Scripts />
      </body>
    </html>
  );
}