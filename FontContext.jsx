import { createContext, useContext, useEffect, useState } from "react";
import { fontById } from "@/lib/fonts";

const KEY = "twogether:font";
const VARS = ["--font-heading", "--font-display", "--font-body"];
const FontContext = createContext({ fontId: null, setFontId: () => {} });

function apply(font) {
  const root = document.documentElement;
  for (const name of VARS) {
    if (font) root.style.setProperty(name, font.family);
    else root.style.removeProperty(name);
  }
}

export function FontProvider({ children }) {
  const [fontId, setFontIdState] = useState(null);

  useEffect(() => {
    const font = fontById(window.localStorage.getItem(KEY));
    if (!font) return;
    setFontIdState(font.id);
    apply(font);
  }, []);

  const setFontId = (next) => {
    const font = fontById(next);
    setFontIdState(font ? font.id : null);
    if (font) window.localStorage.setItem(KEY, font.id);
    else window.localStorage.removeItem(KEY);
    apply(font);
  };

  return <FontContext.Provider value={{ fontId, setFontId }}>{children}</FontContext.Provider>;
}

export function useFont() {
  return useContext(FontContext);
}