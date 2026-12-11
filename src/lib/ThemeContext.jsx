import { createContext, useContext, useEffect, useState } from "react";
import { base44 } from "@/api/base44Client";
import { useAuth } from "@/lib/AuthContext";
import { DEFAULT_THEME, THEMES } from "@/lib/themes";
import { useThemeMode } from "@/lib/ThemeModeContext";

const ThemeContext = createContext({ theme: DEFAULT_THEME, setTheme: () => {} });

export function ThemeProvider({ children }) {
  const { user } = useAuth();
  const { mode, isDark } = useThemeMode();
  const [theme, setThemeState] = useState(DEFAULT_THEME);

  useEffect(() => {
    if (user?.theme && THEMES.some((t) => t.id === user.theme)) setThemeState(user.theme);
  }, [user?.theme]);

  useEffect(() => {
    // Nothing chosen by hand + a dark system: the existing midnight palette.
    const auto = !user?.theme && mode === "system" && isDark;
    document.documentElement.dataset.theme = auto ? "midnight" : theme;
  }, [theme, user?.theme, mode, isDark]);

  const setTheme = (id) => {
    setThemeState(id);
    if (user) base44.auth.updateMe({ theme: id }).catch(() => {});
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      <div aria-hidden="true" className="theme-backdrop-veil pointer-events-none fixed inset-0 z-0" />
      <div aria-hidden="true" className="theme-backdrop-image pointer-events-none fixed inset-0 z-0 bg-cover bg-center" />
      <div className="relative z-10">{children}</div>
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}