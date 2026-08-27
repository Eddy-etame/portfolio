"use client";
import { useLang } from "@/components/providers/lang-provider";
import PageField from "@/components/ui/page-field";

export default function AboutPage() {
  const { t } = useLang();
  return (
    <main className="relative min-h-[100svh] pt-[120px] pb-28">
      <PageField />
      <div className="relative z-10 mx-auto max-w-[1500px] px-6 md:px-10">
        <p className="hud mb-4">{t.about.kicker}</p>

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-14 lg:gap-20 items-start">
          {/* story */}
          <div className="max-w-[640px]">
            <h1 className="font-display font-medium tracking-[-0.03em] leading-none text-[clamp(3rem,9vw,6.5rem)]">
              {t.about.title}
            </h1>

            <p className="mt-9 font-serif italic text-[clamp(1.4rem,3.2vw,2.1rem)] leading-[1.25] text-ink">
              {t.about.p1}
            </p>
            <p className="mt-7 text-[17px] leading-relaxed text-ink-dim">{t.about.p2}</p>
            <p className="mt-5 text-[17px] leading-relaxed text-ink-dim">{t.about.p3}</p>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 gap-8">
              <div className="border-t border-line pt-5">
                <h3 className="text-[15px] font-medium text-ink mb-2">{t.about.eamTitle}</h3>
                <p className="text-[14.5px] leading-relaxed text-graphite">{t.about.eamBody}</p>
              </div>
              <div className="border-t border-line pt-5">
                <h3 className="text-[15px] font-medium text-ink mb-2">{t.about.standTitle}</h3>
                <p className="text-[14.5px] leading-relaxed text-graphite">{t.about.standBody}</p>
              </div>
            </div>
          </div>

          {/* portrait — native 5:4 landscape, so it stays crisp and correctly framed */}
          <div className="lg:sticky lg:top-[120px]">
            <div className="relative overflow-hidden rounded-2xl border border-line aspect-[5/4] bg-void-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/eddy.png"
                alt="Eddy"
                className="h-full w-full object-cover object-center"
                style={{ imageRendering: "auto" }}
              />
              <div
                className="pointer-events-none absolute inset-x-0 bottom-0 h-24"
                style={{ background: "linear-gradient(180deg, rgba(5,5,7,0) 0%, rgba(5,5,7,0.7) 100%)" }}
              />
              <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                <span className="text-[14px] font-medium text-white drop-shadow">Eddy</span>
                <span className="hud text-[9.5px] text-white/85 drop-shadow">DEVELOPER · FOUNDER</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
