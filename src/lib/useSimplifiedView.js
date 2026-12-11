import { useEffect, useState } from "react";

const KEY = "toitmoi:simple-view";

// The compact reading of the grocery list, kept on this device.
export default function useSimplifiedView() {
  const [simple, setSimple] = useState(false);

  useEffect(() => {
    try {
      setSimple(localStorage.getItem(KEY) === "1");
    } catch {
      // No storage: the list simply opens in its full view.
    }
  }, []);

  const change = (value) => {
    setSimple(value);
    try {
      localStorage.setItem(KEY, value ? "1" : "0");
    } catch {
      // Nothing to keep: the choice still applies for this visit.
    }
  };

  return [simple, change];
}