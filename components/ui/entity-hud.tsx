"use client";
import { useLang } from "@/components/providers/lang-provider";
import {
  entityStore,
  useEntityState,
  WORK_VIEWS,
  type FormId,
  type ModeId,
  type WorkView,
} from "@/components/entity/entity-store";

const FORMS: { id: FormId; key: "build" | "organism" | "liquid" }[] = [
  { id: 0, key: "build" },
  { id: 1, key: "organism" },
  { id: 2, key: "liquid" },
];

const MODES: { id: ModeId; live: boolean }[] = [
  { id: "object", live: true },
  { id: "brain", live: false },
  { id: "synthesis", live: false },
];

export default function EntityHud({ dimmed = false }: { dimmed?: boolean }) {
  const { t } = useLang();
  const { form, mode, workView } = useEntityState();
  const activeKey = FORMS[form].key;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-6 md:px-10 pb-6 md:pb-8 transition-opacity duration-500"
      style={{ opacity: dimmed ? 0 : 1, visibility: dimmed ? "hidden" : "visible" }}
    >
      <div className="mx-auto max-w-[1500px] flex flex-col md:flex-row md:items-end md:justify-between gap-5">
        {/* FORM + WORK VIEW switchers */}
        <div className="pointer-events-auto">
          {/* WORK VIEW — how the work shows on the home */}
          <div className="mb-4">
            <div className="hud mb-2 flex items-center gap-3">
              <span>{t.entity.workViewLabel}</span>
              <span className="text-accent-soft">{t.entity.views[workView]}</span>
            </div>
            <div className="flex items-center gap-1.5">
              {WORK_VIEWS.map((v: WorkView) => {
                const active = v === workView;
                return (
                  <button
                    key={v}
                    onClick={() => entityStore.setWorkView(v)}
                    className={`px-3 py-1.5 rounded-md border text-[11.5px] tracking-tight transition-all duration-300 ${
                      active
                        ? "border-accent/70 bg-accent/10 text-ink"
                        : "border-line bg-white/[0.015] text-graphite hover:text-ink hover:border-graphite/50"
                    }`}
                  >
                    {t.entity.views[v]}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="hud mb-2 flex items-center gap-3">
            <span>{t.entity.formLabel}</span>
            <span className="text-accent-soft">{`0${form + 1} / 03`}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {FORMS.map((f) => {
              const active = f.id === form;
              return (
                <button
                  key={f.id}
                  onClick={() => entityStore.setForm(f.id)}
                  className={`group relative px-3.5 py-2 rounded-md border text-[12.5px] tracking-tight transition-all duration-300 ${
                    active
                      ? "border-accent/70 bg-accent/10 text-ink"
                      : "border-line bg-white/[0.015] text-graphite hover:text-ink hover:border-graphite/50"
                  }`}
                >
                  {t.forms[f.key].name}
                </button>
              );
            })}
          </div>
          <p className="mt-2.5 text-[13px] text-ink-dim max-w-[340px] leading-snug font-serif italic">
            {t.forms[activeKey].tag}
          </p>
        </div>

        {/* MODE switcher (Object live · Brain/Synthesis coming) */}
        <div className="pointer-events-auto md:text-right">
          <div className="hud mb-2 md:justify-end flex items-center gap-3">
            <span className="hidden md:inline text-graphite/70">
              {t.entity.pointsLabel} · 16,384
            </span>
            <span>{t.entity.modeLabel}</span>
          </div>
          <div className="flex items-center gap-1.5 md:justify-end">
            {MODES.map((m) => {
              const active = m.id === mode;
              return (
                <button
                  key={m.id}
                  disabled={!m.live}
                  onClick={() => m.live && entityStore.setMode(m.id)}
                  className={`relative px-3 py-2 rounded-md border text-[12.5px] tracking-tight transition-all duration-300 ${
                    active
                      ? "border-accent/70 bg-accent/10 text-ink"
                      : m.live
                        ? "border-line text-graphite hover:text-ink hover:border-graphite/50"
                        : "border-line/60 text-graphite/40 cursor-not-allowed"
                  }`}
                >
                  {t.modes[m.id].name}
                  {!m.live && (
                    <span className="ml-1.5 hud text-[8.5px] align-middle text-graphite/40">
                      {t.entity.soon}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
