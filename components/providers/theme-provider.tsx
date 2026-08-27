"use client";
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { setPalette3D } from "@/components/entity/entity-store";

export type Palette = "black" | "luminous";

interface ThemeCtx {
  palette: Palette;
  toggle: () => void;
  setPalette: (p: Palette) => void;
}

const Ctx = createContext<ThemeCtx>({
  palette: "black",
  toggle: () => {},
  setPalette: () => {},
});

function apply(p: Palette) {
  try {
    document.documentElement.dataset.theme = p;
  } catch {}
  setPalette3D(p); // re-light the 3D universe to match
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [palette, setPaletteState] = useState<Palette>("black");

  // hydrate from storage; default stays "black"
  useEffect(() => {
    const s = typeof window !== "undefined" ? window.localStorage.getItem("palette") : null;
    if (s === "black" || s === "luminous") {
      setPaletteState(s);
      apply(s);
    } else {
      apply("black");
    }
  }, []);

  const setPalette = useCallback((p: Palette) => {
    setPaletteState(p);
    apply(p);
    try {
      window.localStorage.setItem("palette", p);
    } catch {}
  }, []);

  const toggle = useCallback(() => {
    setPaletteState((prev) => {
      const next: Palette = prev === "black" ? "luminous" : "black";
      apply(next);
      try {
        window.localStorage.setItem("palette", next);
      } catch {}
      return next;
    });
  }, []);

  return <Ctx.Provider value={{ palette, toggle, setPalette }}>{children}</Ctx.Provider>;
}

export const useTheme = () => useContext(Ctx);
