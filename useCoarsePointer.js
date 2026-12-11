import { useEffect, useState } from "react";

// True on touch devices only (Android WebView, tablets, phones); false on desktop.
export function useCoarsePointer() {
  const [coarse, setCoarse] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(pointer: coarse)");
    const apply = () => setCoarse(media.matches);
    apply();
    media.addEventListener("change", apply);
    return () => media.removeEventListener("change", apply);
  }, []);

  return coarse;
}