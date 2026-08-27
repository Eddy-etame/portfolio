"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/providers/lang-provider";
import { useEntityState, entityStore, entityRuntime } from "@/components/entity/entity-store";

const EntityCanvas = dynamic(() => import("@/components/entity/entity-canvas"), { ssr: false });

const SECTIONS = 5;

// bilingual bits that only live on the immersive hero (kept out of the shared i18n for now)
const HERO = {
  en: {
    lookingFor: "WHAT ARE YOU LOOKING FOR?",
    cats: [
      { label: "Websites", href: "/work" },
      { label: "Apps", href: "/work" },
      { label: "Platforms", href: "/work" },
      { label: "Products", href: "/work" },
    ],
    ask: "Ask my second brain…",
    enter: "Enter",
  },
  fr: {
    lookingFor: "QUE CHERCHES-TU ?",
    cats: [
      { label: "Sites", href: "/work" },
      { label: "Applications", href: "/work" },
      { label: "Plateformes", href: "/work" },
      { label: "Produits", href: "/work" },
    ],
    ask: "Demande à mon second cerveau…",
    enter: "Entrer",
  },
};

function useSections() {
  const refs = useRef<(HTMLElement | null)[]>([]);
  const reached = useRef(0);
  const [active, setActive] = useState(0);
  const [rev, setRev] = useState(0);

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const i = Number((e.target as HTMLElement).dataset.i);
          setActive(i);
          if (i > reached.current) {
            reached.current = i;
            setRev(i);
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: 0 }
    );
    refs.current.forEach((el) => el && obs.observe(el));
    return () => obs.disconnect();
  }, []);

  const setRef = (i: number) => (el: HTMLElement | null) => {
    refs.current[i] = el;
    if (el) el.dataset.i = String(i);
  };
  return { setRef, active, rev };
}

export default function HomeClient() {
  const { t, lang } = useLang();
  const { form, auto } = useEntityState();
  const { setRef, active, rev } = useSections();
  const [ready, setReady] = useState(false);
  const [q, setQ] = useState("");
  const router = useRouter();
  const h = HERO[lang];
  const stateLabels = lang === "fr" ? ["Bleu", "Nuages", "Nébuleuse", "Mix"] : ["Blue", "Clouds", "Nebula", "Mix"];

  useEffect(() => {
    const id = setTimeout(() => setReady(true), 1700);
    return () => clearTimeout(id);
  }, []);

  // bridge smoothed scroll → the R3F sim (camera dolly + entity morph = the one flying space)
  useEffect(() => {
    entityRuntime.onScrollHome = true;
    let raf = 0;
    let last = 0;
    const loop = () => {
      const H = document.documentElement.scrollHeight - window.innerHeight;
      const p = H > 0 ? Math.min(1, Math.max(0, window.scrollY / H)) : 0;
      entityRuntime.scrollVel = Math.min(1, Math.abs(p - last) * 34);
      last = p;
      entityRuntime.scroll = p;
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      entityRuntime.onScrollHome = false;
      entityRuntime.scroll = 0;
      entityRuntime.scrollVel = 0;
      entityRuntime.scrollWork = 0;
    };
  }, []);

  const shown = (i: number) => i <= rev;
  const submitAsk = (e: React.FormEvent) => {
    e.preventDefault();
    // brain wiring lands next; for now the query routes into the work index
    router.push(q.trim() ? `/work?q=${encodeURIComponent(q.trim())}` : "/work");
  };

  return (
    <main className="relative w-full">
      {/* the living universe — fixed, threads through every beat as you fly down */}
      <div className="fixed inset-0 z-0">
        <EntityCanvas />
      </div>

      {/* per-beat legibility veil — themed (rgba var), follows the copy side */}
      <div
        className="pointer-events-none fixed inset-0 z-10 transition-[background] duration-700"
        style={{
          background:
            active === 0
              ? "radial-gradient(115% 95% at 12% 78%, rgba(var(--veil-rgb),0.9) 0%, rgba(var(--veil-rgb),0.42) 38%, rgba(var(--veil-rgb),0) 68%)"
              : active === 1
                ? "radial-gradient(120% 90% at 85% 50%, rgba(var(--veil-rgb),0.86) 0%, rgba(var(--veil-rgb),0.34) 40%, rgba(var(--veil-rgb),0) 66%)"
                : active === 2
                  ? "linear-gradient(180deg, rgba(var(--veil-rgb),0.78) 0%, rgba(var(--veil-rgb),0.12) 26%, rgba(var(--veil-rgb),0.12) 74%, rgba(var(--veil-rgb),0.82) 100%)"
                  : active === 3
                    ? "radial-gradient(120% 90% at 16% 50%, rgba(var(--veil-rgb),0.86) 0%, rgba(var(--veil-rgb),0.34) 40%, rgba(var(--veil-rgb),0) 66%)"
                    : "radial-gradient(120% 100% at 50% 60%, rgba(var(--veil-rgb),0.9) 0%, rgba(var(--veil-rgb),0.5) 45%, rgba(var(--veil-rgb),0.15) 75%)",
        }}
      />

      {/* progress spine */}
      <nav className="pointer-events-none fixed right-6 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex">
        {Array.from({ length: SECTIONS }).map((_, i) => (
          <span
            key={i}
            className="h-1.5 w-1.5 rounded-full transition-all duration-500"
            style={{
              background: i === active ? "var(--color-accent-soft)" : "var(--color-graphite)",
              opacity: i === active ? 1 : 0.35,
              transform: i === active ? "scale(1.5)" : "scale(1)",
            }}
          />
        ))}
      </nav>

      {/* ===================== FLY-THROUGH CONTENT ===================== */}
      <div className="relative z-20">
        {/* 0 — HERO / immersive universe (AT pattern: statement + ask + category list) */}
        <section ref={setRef(0)} className="pointer-events-none relative min-h-[100svh]">
          <div className="mx-auto flex h-[100svh] w-full max-w-[1500px] flex-col justify-between px-6 py-[calc(var(--nav-h)+18px)] md:px-10">
            {/* top — statement */}
            <div className="max-w-[820px]">
              <p className="hud mb-5 flex items-center gap-3 rise" style={{ animationDelay: "0.1s" }}>
                <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
                {t.entity.eyebrow}
              </p>
              <h1 className="font-display font-medium tracking-[-0.035em] leading-[0.92] text-[clamp(2.7rem,8vw,6.6rem)]">
                <span className="block rise" style={{ animationDelay: "0.18s" }}>
                  {t.entity.title1}
                </span>
                <span
                  className="block rise bg-clip-text text-transparent"
                  style={{
                    animationDelay: "0.3s",
                    backgroundImage: "linear-gradient(92deg, var(--color-ink) 0%, var(--color-accent-soft) 55%, var(--color-accent) 100%)",
                  }}
                >
                  {t.entity.title2}
                </span>
              </h1>
            </div>

            {/* bottom-left cluster — the AT signature: "what are you looking for" + ask */}
            <div className="pointer-events-auto max-w-[560px]">
              <p className="hud mb-3 text-graphite/80 rise" style={{ animationDelay: "0.5s" }}>
                {h.lookingFor}
              </p>
              <div className="mb-6 flex flex-wrap gap-x-6 gap-y-2 rise" style={{ animationDelay: "0.58s" }}>
                {h.cats.map((c) => (
                  <Link
                    key={c.label}
                    href={c.href}
                    className="group inline-flex items-center gap-1.5 text-[17px] font-medium text-ink-dim transition-colors hover:text-ink"
                  >
                    <span className="text-accent-soft/70 transition-transform group-hover:translate-x-0.5">→</span>
                    {c.label}
                  </Link>
                ))}
              </div>

              {/* the always-visible brain input */}
              <form
                onSubmit={submitAsk}
                className="rise group flex items-center gap-3 rounded-full border border-line bg-white/[0.03] px-5 py-3 backdrop-blur-md transition-colors focus-within:border-accent/60 hover:border-graphite/50"
                style={{ animationDelay: "0.66s" }}
              >
                <span className="inline-block h-2 w-2 shrink-0 rounded-full bg-accent-soft animate-pulse" />
                <input
                  suppressHydrationWarning
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder={h.ask}
                  aria-label={h.ask}
                  className="min-w-0 flex-1 bg-transparent text-[15px] text-ink placeholder:text-graphite focus:outline-none"
                />
                <button
                  type="submit"
                  suppressHydrationWarning
                  className="hud shrink-0 rounded-full bg-ink px-3.5 py-1.5 text-[10px] text-void transition-colors hover:bg-accent hover:text-white"
                  style={{ color: "var(--color-void)" }}
                >
                  {h.enter} ↵
                </button>
              </form>
            </div>
          </div>

          {/* scroll cue */}
          <div className="pointer-events-none absolute inset-x-0 bottom-6 flex flex-col items-center gap-2">
            <span className="hud text-[9.5px] text-graphite/70">{t.home.scrollCue}</span>
            <span className="scroll-cue block h-9 w-px bg-gradient-to-b from-accent-soft/80 to-transparent" />
          </div>
        </section>

        {/* 1 — HOW I THINK */}
        <section ref={setRef(1)} className="pointer-events-none relative flex min-h-[100svh] items-center">
          <div className="mx-auto flex w-full max-w-[1500px] justify-end px-6 md:px-10">
            <div className={`reveal ${shown(1) ? "in" : ""} max-w-[560px]`}>
              <p className="hud mb-4">{t.home.how.kicker}</p>
              <h2 className="font-display font-medium tracking-[-0.03em] leading-[0.98] text-[clamp(2.2rem,5.2vw,4rem)]">
                {t.home.how.title}
              </h2>
              <p className="mt-6 max-w-[440px] text-[16.5px] leading-relaxed text-ink-dim">{t.home.how.body}</p>
              <div className="mt-10 space-y-5">
                {t.home.how.principles.map((p, i) => (
                  <div
                    key={p.n}
                    className={`reveal ${shown(1) ? "in" : ""} flex gap-4 border-t border-line pt-4`}
                    style={{ transitionDelay: `${0.12 + i * 0.1}s` }}
                  >
                    <span className="hud pt-0.5 text-[10px] text-accent-soft/70">{p.n}</span>
                    <div>
                      <h3 className="text-[15.5px] font-medium text-ink">{p.t}</h3>
                      <p className="mt-1 max-w-[360px] text-[14px] leading-relaxed text-graphite">{p.d}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 2 — THE WORK / dissolve (cards live in the canvas) */}
        <section ref={setRef(2)} className="pointer-events-none relative flex min-h-[100svh] flex-col justify-between py-24">
          <div className="mx-auto w-full max-w-[1500px] px-6 text-center md:px-10">
            <div className={`reveal ${shown(2) ? "in" : ""} mx-auto max-w-[640px]`}>
              <p className="hud mb-4">{t.home.work.kicker}</p>
              <h2 className="font-display font-medium tracking-[-0.03em] leading-[1] text-[clamp(2.2rem,5.4vw,4.2rem)]">
                {t.home.work.title}
              </h2>
            </div>
          </div>
          <div className="mx-auto w-full max-w-[1500px] px-6 text-center md:px-10">
            <div className={`reveal ${shown(2) ? "in" : ""} mx-auto max-w-[560px]`} style={{ transitionDelay: "0.1s" }}>
              <p className="mx-auto mb-6 max-w-[440px] text-[15px] leading-relaxed text-ink-dim">{t.home.work.body}</p>
              <Link
                href="/work"
                style={{ color: "var(--color-void)" }}
                className="pointer-events-auto group inline-flex items-center gap-2 rounded-full bg-ink px-5 py-2.5 text-[13.5px] font-medium transition-colors hover:bg-accent hover:!text-white"
              >
                {t.home.work.cta}
                <span className="transition-transform group-hover:translate-x-0.5">→</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 3 — ABOUT teaser */}
        <section ref={setRef(3)} className="pointer-events-none relative flex min-h-[100svh] items-center">
          <div className="mx-auto flex w-full max-w-[1500px] px-6 md:px-10">
            <div className={`reveal ${shown(3) ? "in" : ""} max-w-[560px]`}>
              <p className="hud mb-4">{t.home.about.kicker}</p>
              <h2 className="font-display font-medium tracking-[-0.03em] leading-[1] text-[clamp(2.2rem,5.2vw,4rem)]">
                {t.home.about.title}
              </h2>
              <p className="mt-6 max-w-[440px] text-[16.5px] leading-relaxed text-ink-dim">{t.home.about.body}</p>
              <Link
                href="/about"
                className="pointer-events-auto group mt-8 inline-flex items-center gap-2 rounded-full border border-line px-5 py-2.5 text-[13.5px] font-medium text-ink transition-colors hover:border-accent hover:text-accent-soft"
              >
                {t.home.about.cta}
                <span className="transition-transform group-hover:translate-x-0.5">→</span>
              </Link>
            </div>
          </div>
        </section>

        {/* 4 — CONTACT / resolve */}
        <section ref={setRef(4)} className="pointer-events-none relative flex min-h-[100svh] items-center justify-center">
          <div className={`reveal ${shown(4) ? "in" : ""} mx-auto max-w-[720px] px-6 text-center md:px-10`}>
            <p className="hud mb-5">{t.home.contact.kicker}</p>
            <h2 className="font-display font-medium tracking-[-0.03em] leading-[0.98] text-[clamp(2.8rem,7vw,5.6rem)]">
              {t.home.contact.title}
            </h2>
            <p className="mx-auto mt-7 max-w-[460px] text-[16.5px] leading-relaxed text-ink-dim">{t.home.contact.body}</p>
            <Link
              href="/contact"
              style={{ color: "var(--color-void)" }}
              className="pointer-events-auto group mt-10 inline-flex items-center gap-2.5 rounded-full bg-ink px-7 py-3.5 text-[14.5px] font-medium transition-colors hover:bg-accent hover:!text-white"
            >
              {t.home.contact.cta}
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
          </div>
        </section>
      </div>

      {/* entity state — Auto (ride the scroll journey) + the 4 looks to preview */}
      <div
        className="pointer-events-auto fixed bottom-5 right-5 z-40 hidden items-center gap-1 rounded-full border border-line bg-white/[0.03] px-1.5 py-1.5 backdrop-blur-md transition-opacity duration-500 md:flex"
        style={{ opacity: active === 0 ? 1 : 0 }}
      >
        <button
          suppressHydrationWarning
          onClick={() => entityStore.setAuto()}
          className={`rounded-full px-3 py-1 text-[11px] tracking-tight transition-colors ${
            auto ? "bg-accent/15 text-ink" : "text-graphite hover:text-ink"
          }`}
        >
          Auto
        </button>
        <span className="mx-0.5 h-3.5 w-px bg-line" />
        {stateLabels.map((label, i) => (
          <button
            key={label}
            suppressHydrationWarning
            onClick={() => entityStore.setForm(i as 0 | 1 | 2 | 3)}
            className={`rounded-full px-3 py-1 text-[11px] tracking-tight transition-colors ${
              !auto && form === i ? "bg-accent/15 text-ink" : "text-graphite hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* intro veil */}
      <div
        className={`fixed inset-0 z-[70] flex items-center justify-center bg-void transition-opacity duration-700 ${
          ready ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <div className="text-center">
          <div className="mb-3 text-[15px] font-medium tracking-tight">
            EDDY <span className="text-graphite">/ SECOND BRAIN</span>
          </div>
          <div className="hud text-[10px] text-accent-soft/80">INITIALIZING UNIVERSE…</div>
        </div>
      </div>
    </main>
  );
}
