import { createContext, useContext, useEffect, useState } from "react";

const KEY = "twogether:theme-mode";
const ThemeModeContext = createContext({ mode: "system", isDark: false, setMode: () => {} });

const isDarkFor = (mode, media) => {
  if (mode === "dark") return true;
  if (mode === "light") return false;
  return media.matches;
};

export function ThemeModeProvider({ children }) {
  const [mode, setModeState] = useState("system");
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    const stored = window.localStorage.getItem(KEY);
    if (stored === "light" || stored === "dark" || stored === "system") setModeState(stored);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = isDarkFor(mode, media);
      setIsDark(dark);
      document.documentElement.classList.toggle("dark", dark);
    };
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, [mode]);

  const setMode = (next) => {
    setModeState(next);
    window.localStorage.setItem(KEY, next);
  };

  return <ThemeModeContext.Provider value={{ mode, setMode, isDark }}>{children}</ThemeModeContext.Provider>;
}

export function useThemeMode() {
  return useContext(ThemeModeContext);
}