"use client";
import { useEffect } from "react";
import Lenis from "lenis";

export default function SmoothScroll() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({
      duration: 1.5,
      smoothWheel: true,
      easing: (t: number) => 1 - Math.pow(1 - t, 3), // ease-out cubic → buttery
      wheelMultiplier: 0.9,
    });

    let raf = 0;
    const loop = (time: number) => {
      lenis.raf(time);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);

    // gentle scroll-jack: once the wheel settles, ease to the nearest full-screen beat (home only)
    let snapTimer: ReturnType<typeof setTimeout> | undefined;
    lenis.on("scroll", () => {
      if (window.location.pathname !== "/") return;
      clearTimeout(snapTimer);
      snapTimer = setTimeout(() => {
        if (Math.abs((lenis as unknown as { velocity: number }).velocity ?? 0) > 0.06) return;
        const h = window.innerHeight;
        const scroll = lenis.scroll;
        const maxI = Math.max(0, Math.round((document.documentElement.scrollHeight - h) / h));
        const i = Math.min(maxI, Math.max(0, Math.round(scroll / h)));
        const target = i * h;
        if (Math.abs(target - scroll) > 6) lenis.scrollTo(target, { duration: 1.2 });
      }, 170);
    });

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(snapTimer);
      lenis.destroy();
    };
  }, []);
  return null;
}
