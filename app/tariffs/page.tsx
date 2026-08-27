"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

// Geo-priced tariffs: FCFA in Cameroon, EUR in Europe, USD elsewhere. Amounts are placeholders
// (marked —) until Eddy provides the real numbers; the currency auto-detects + can be switched.
type Cur = "XAF" | "EUR" | "USD";
const CUR_LABEL: Record<Cur, string> = { XAF: "FCFA", EUR: "EUR €", USD: "USD $" };

function guessCurrency(): Cur {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    if (/Douala|Africa\/(Douala|Bangui|Libreville|Brazzaville|Ndjamena|Malabo)/i.test(tz)) return "XAF";
    const loc = navigator.language || "";
    if (/-CM/i.test(loc)) return "XAF";
    if (/Europe\//i.test(tz) || /^(fr|de|es|it|nl|pt)\b/i.test(loc)) return "EUR";
  } catch {}
  return "USD";
}

const TIERS = [
  { name: "Site", tag: "A site that stops the scroll", points: ["Design + build", "Responsive + fast", "SEO / GEO ready"] },
  { name: "Platform", tag: "Full-stack product", points: ["Web app or SaaS", "Auth, data, dashboard", "Deployed + maintained"] },
  { name: "Immersive", tag: "WebGL / 3D experience", points: ["Bespoke 3D world", "Motion + sound", "The baffle bar"] },
];

export default function TariffsPage() {
  const [cur, setCur] = useState<Cur>("USD");
  useEffect(() => setCur(guessCurrency()), []);

  return (
    <main className="mx-auto min-h-[100svh] max-w-[1150px] px-6 py-[calc(var(--nav-h)+56px)] md:px-10">
      <p className="hud mb-4">TARIFFS</p>
      <h1 className="font-display font-medium tracking-[-0.03em] leading-[0.98] text-[clamp(2.4rem,6vw,4.4rem)]">
        Pricing, wherever you are.
      </h1>
      <p className="mt-6 max-w-[560px] text-[16.5px] leading-relaxed text-ink-dim">
        Prices adapt to your region — FCFA in Cameroon, Euros in Europe, USD everywhere else.
      </p>

      <div className="mt-7 inline-flex items-center gap-1 rounded-full border border-line bg-white/[0.03] p-1">
        {(["XAF", "EUR", "USD"] as Cur[]).map((c) => (
          <button
            key={c}
            suppressHydrationWarning
            onClick={() => setCur(c)}
            className={`rounded-full px-3.5 py-1.5 text-[12px] tracking-tight transition-colors ${
              cur === c ? "bg-accent/15 text-ink" : "text-graphite hover:text-ink"
            }`}
          >
            {CUR_LABEL[c]}
          </button>
        ))}
      </div>

      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {TIERS.map((t) => (
          <div key={t.name} className="rounded-2xl border border-line bg-white/[0.02] p-6 transition-colors hover:border-accent/40">
            <h2 className="text-[20px] font-medium text-ink">{t.name}</h2>
            <p className="mt-1 text-[13.5px] text-graphite font-serif italic">{t.tag}</p>
            <p className="mt-5 text-[15px] text-ink-dim">
              from <span className="text-ink">—</span>{" "}
              <span className="hud text-[11px] text-graphite">{CUR_LABEL[cur]}</span>
            </p>
            <ul className="mt-5 space-y-2.5">
              {t.points.map((p) => (
                <li key={p} className="flex items-start gap-2.5 text-[14px] text-ink-dim">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent-soft" />
                  {p}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="mt-14 flex flex-wrap items-center gap-4">
        <Link
          href="/contact"
          style={{ color: "var(--color-void)" }}
          className="group inline-flex items-center gap-2 rounded-full bg-ink px-6 py-3 text-[14px] font-medium transition-colors hover:bg-accent hover:!text-white"
        >
          Get a quote
          <span className="transition-transform group-hover:translate-x-0.5">→</span>
        </Link>
        <Link href="/work" className="text-[14px] text-graphite transition-colors hover:text-ink">
          See the work →
        </Link>
      </div>
      <p className="mt-8 hud text-[10px] text-graphite/50">Exact prices coming — placeholders shown.</p>
    </main>
  );
}
