"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLang } from "@/components/providers/lang-provider";
import { useTheme } from "@/components/providers/theme-provider";

export default function Nav() {
  const { t, lang, toggle } = useLang();
  const { palette, toggle: togglePalette } = useTheme();
  const pathname = usePathname();

  const links = [
    { href: "/", label: t.nav.home },
    { href: "/work", label: t.nav.work },
    { href: "/about", label: t.nav.about },
    { href: "/contact", label: t.nav.contact },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 pointer-events-none">
      <div className="mx-auto max-w-[1500px] px-6 md:px-10 h-[68px] flex items-center justify-between">
        {/* brand */}
        <Link href="/" className="pointer-events-auto group flex items-baseline gap-2">
          <span className="text-[15px] font-medium tracking-tight text-ink">EDDY</span>
          <span className="hud text-[10px] hidden sm:inline group-hover:text-accent-soft transition-colors">
            / SECOND BRAIN
          </span>
        </Link>

        {/* links */}
        <nav className="pointer-events-auto flex items-center gap-1 md:gap-2">
          {links.map((l) => {
            const active = l.href === "/" ? pathname === "/" : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`relative px-3 py-2 text-[13px] tracking-tight transition-colors ${
                  active ? "text-ink" : "text-graphite hover:text-ink"
                }`}
              >
                {l.label}
                <span
                  className={`absolute left-3 right-3 -bottom-0.5 h-px bg-accent transition-transform origin-left duration-300 ${
                    active ? "scale-x-100" : "scale-x-0"
                  }`}
                />
              </Link>
            );
          })}
          {/* palette toggle — black ⇄ luminous (both legible) */}
          <button
            onClick={togglePalette}
            suppressHydrationWarning
            aria-label="Toggle palette"
            title={palette === "black" ? "Palette — Black" : "Palette — Luminous"}
            className="pointer-events-auto ml-2 md:ml-3 group flex items-center gap-1.5 hud text-[11px] px-2.5 py-1.5 rounded-full border border-line hover:border-accent hover:text-ink transition-colors"
          >
            <span
              className="inline-block h-2.5 w-2.5 rounded-full border border-line transition-colors"
              style={{
                background:
                  palette === "black"
                    ? "radial-gradient(circle at 35% 30%, #2a2b34, #050507 70%)"
                    : "radial-gradient(circle at 35% 30%, #b9aaff, #7d5cff 70%)",
              }}
            />
            {palette === "black" ? "BLACK" : "LUMEN"}
          </button>

          <button
            onClick={toggle}
            suppressHydrationWarning
            aria-label="Toggle language"
            title={lang === "en" ? "Language — English" : "Langue — Français"}
            className="pointer-events-auto ml-1.5 hud text-[11px] px-2.5 py-1.5 rounded-full border border-line hover:border-accent hover:text-ink transition-colors"
          >
            {lang === "en" ? "EN" : "FR"}
          </button>
        </nav>
      </div>
    </header>
  );
}
