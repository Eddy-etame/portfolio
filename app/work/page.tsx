"use client";
import { useLang } from "@/components/providers/lang-provider";
import { work, type Work } from "@/lib/work";
import PageField from "@/components/ui/page-field";

function statusLabel(w: Work, t: ReturnType<typeof useLang>["t"]) {
  switch (w.status) {
    case "live":
      return t.work.live;
    case "production":
      return t.work.production;
    case "internal":
      return t.work.internal;
    default:
      return t.work.soon;
  }
}

export default function WorkPage() {
  const { lang, t } = useLang();

  return (
    <main className="relative min-h-[100svh] pt-[120px] pb-28">
      <PageField />
      <div className="relative z-10 mx-auto max-w-[1500px] px-6 md:px-10">
        {/* header */}
        <header className="mb-16 max-w-[720px]">
          <p className="hud mb-4">{t.work.kicker}</p>
          <h1 className="font-display font-medium tracking-[-0.03em] leading-none text-[clamp(3rem,9vw,7rem)]">
            {t.work.title}
          </h1>
          <p className="mt-6 text-[16.5px] text-ink-dim leading-relaxed max-w-[520px]">{t.work.note}</p>
        </header>

        {/* grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-14">
          {work.map((w, i) => {
            const clickable = Boolean(w.url);
            const Card = (
              <article className="group">
                {/* visual */}
                <div
                  className="relative overflow-hidden rounded-xl border border-line aspect-[16/10] bg-void-2"
                  style={{ boxShadow: `inset 0 0 0 1px rgba(255,255,255,0.02)` }}
                >
                  {w.thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={w.thumb}
                      alt={w.name}
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.045]"
                    />
                  ) : (
                    <div
                      className="h-full w-full flex items-center justify-center"
                      style={{
                        background: `radial-gradient(120% 120% at 30% 20%, ${w.accent}22 0%, #0a0b0f 60%)`,
                      }}
                    >
                      <span className="hud text-[11px]" style={{ color: w.accent }}>
                        {statusLabel(w, t)}
                      </span>
                    </div>
                  )}
                  {/* accent edge on hover */}
                  <div
                    className="pointer-events-none absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                    style={{ boxShadow: `inset 0 0 0 1.5px ${w.accent}` }}
                  />
                  {/* status pill */}
                  <div className="absolute top-3 left-3 flex items-center gap-1.5 rounded-full bg-void/70 backdrop-blur px-2.5 py-1">
                    <span className="h-1.5 w-1.5 rounded-full" style={{ background: w.accent }} />
                    <span className="hud text-[9.5px] text-ink-dim">{statusLabel(w, t)}</span>
                  </div>
                  {w.url && (
                    <div className="absolute top-3 right-3 rounded-full bg-void/70 backdrop-blur px-3 py-1 text-[11px] opacity-0 group-hover:opacity-100 transition-opacity">
                      {t.work.visit} ↗
                    </div>
                  )}
                </div>

                {/* meta */}
                <div className="mt-5 flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-baseline gap-3">
                      <span className="hud text-[10px] text-graphite/60">{String(i + 1).padStart(2, "0")}</span>
                      <h2 className="text-[20px] font-medium tracking-tight text-ink group-hover:text-accent-soft transition-colors">
                        {w.name}
                      </h2>
                    </div>
                    <p className="mt-1 font-serif italic text-[16px] text-ink-dim">{w.tagline[lang]}</p>
                  </div>
                  <span className="hud text-[9.5px] text-graphite/60 whitespace-nowrap pt-1">{w.meta}</span>
                </div>

                <p className="mt-3 text-[14.5px] leading-relaxed text-graphite max-w-[520px]">{w.description[lang]}</p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {w.tags.map((tag) => (
                    <span
                      key={tag}
                      className="hud text-[9.5px] rounded-full border border-line px-2.5 py-1 text-graphite/70"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            );

            return clickable ? (
              <a key={w.name} href={w.url!} target="_blank" rel="noopener noreferrer" className="block">
                {Card}
              </a>
            ) : (
              <div key={w.name}>{Card}</div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
