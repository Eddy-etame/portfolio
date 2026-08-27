"use client";
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { copy, type Lang, type Copy } from "@/lib/i18n";

interface LangCtx {
  lang: Lang;
  t: Copy;
  toggle: () => void;
  setLang: (l: Lang) => void;
}

const Ctx = createContext<LangCtx>({
  lang: "en",
  t: copy.en,
  toggle: () => {},
  setLang: () => {},
});

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const s = typeof window !== "undefined" ? window.localStorage.getItem("lang") : null;
    if (s === "fr" || s === "en") setLangState(s);
  }, []);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    try {
      window.localStorage.setItem("lang", l);
    } catch {}
  }, []);

  const toggle = useCallback(() => {
    setLangState((prev) => {
      const next: Lang = prev === "en" ? "fr" : "en";
      try {
        window.localStorage.setItem("lang", next);
      } catch {}
      return next;
    });
  }, []);

  return <Ctx.Provider value={{ lang, t: copy[lang] as Copy, toggle, setLang }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);
