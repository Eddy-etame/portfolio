"use client";
import { useSyncExternalStore } from "react";

export type FormId = 0 | 1 | 2 | 3; // 0 Blue form · 1 Pillar of Clouds · 2 Nebula · 3 Mix
export type ModeId = "object" | "brain" | "synthesis";
export type WorkView = "off" | "dissolve" | "orbit" | "gallery";

export const FORM_KEYS = ["build", "organism", "liquid"] as const;
export const WORK_VIEWS: WorkView[] = ["orbit", "dissolve", "gallery", "off"];

// mutable runtime bridge between the DOM scroll layer, the R3F sim, and the card layer.
//  - uWork / scrollWork: how far the substrate has migrated into the work-card grid
//  - scroll: 0..1 progress down the immersive home; scrollVel: |d(scroll)| energy
//  - onScrollHome: the scroll journey is mounted (drives camera + entity morph)
export const entityRuntime = {
  uWork: 0,
  scroll: 0,
  scrollVel: 0,
  scrollWork: 0,
  onScrollHome: false,
  crystallize: 0, // form 2 (Crystallize): 0 cloud .. 1 built form (shared: entity struts ↔ cloud)
};

// palette → 3D bridge. ThemeProvider pushes target colours here; the canvas + entity
// lerp toward them each frame so a palette toggle re-lights the whole universe (not just DOM).
export const paletteRuntime = {
  key: "black" as "black" | "luminous",
  bg: [0.02, 0.02, 0.027] as [number, number, number], // #050507
  accent: [0.247, 0.361, 1.0] as [number, number, number], // #3f5cff
};
export function setPalette3D(key: "black" | "luminous") {
  paletteRuntime.key = key;
  if (key === "luminous") {
    paletteRuntime.bg = [0.078, 0.059, 0.125]; // #140f20 violet-black
    paletteRuntime.accent = [0.49, 0.36, 1.0]; // #7d5cff
  } else {
    paletteRuntime.bg = [0.02, 0.02, 0.027];
    paletteRuntime.accent = [0.247, 0.361, 1.0];
  }
}

type State = { form: FormId; auto: boolean; mode: ModeId; workView: WorkView };

// auto = ride the scroll-jacked journey (Mix → Clouds → Nebula). A toggle click pins a state.
let state: State = { form: 3, auto: true, mode: "object", workView: "off" };

// ---- entity look parameters, shared by the struts (entity.tsx) + the cloud (cloud.tsx) ----
export interface EntityParams {
  strut: number; // 0..1 blue built-form weight
  cloudAmp: number; // 0..1 cloud opacity
  nebula: number; // 0 soft pillar of clouds .. 1 glowing sparkling nebula
  pillar: number; // 0 spread .. 1 tall vertical pillar
}
const PRESET: Record<FormId, EntityParams> = {
  0: { strut: 1, cloudAmp: 0, nebula: 0.5, pillar: 0.2 }, // Blue scaffold pillar, ALONE
  1: { strut: 0, cloudAmp: 1.0, nebula: 0.0, pillar: 1.0 }, // Pillar of Clouds
  2: { strut: 0, cloudAmp: 1.0, nebula: 1.0, pillar: 0.15 }, // Nebula
  3: { strut: 0.7, cloudAmp: 1.0, nebula: 0.55, pillar: 0.45 }, // Mix = scaffold inside clouds
};
function lerpP(a: EntityParams, b: EntityParams, t: number): EntityParams {
  return {
    strut: a.strut + (b.strut - a.strut) * t,
    cloudAmp: a.cloudAmp + (b.cloudAmp - a.cloudAmp) * t,
    nebula: a.nebula + (b.nebula - a.nebula) * t,
    pillar: a.pillar + (b.pillar - a.pillar) * t,
  };
}
// the scroll-jacked journey: Mix (top) → Clouds (middle) → Nebula (bottom)
export function journeyParams(scroll: number): EntityParams {
  const s = Math.min(1, Math.max(0, scroll));
  // cloud tone morphs Mix→Clouds→Nebula, but the blue form orbits down the WHOLE descent
  const tone = s < 0.5 ? lerpP(PRESET[3], PRESET[1], s / 0.5) : lerpP(PRESET[1], PRESET[2], (s - 0.5) / 0.5);
  return { ...tone, strut: 0.9 };
}
export function activeParams(): EntityParams {
  return state.auto ? journeyParams(entityRuntime.scroll) : PRESET[state.form];
}
const listeners = new Set<() => void>();
function emit() {
  for (const l of listeners) l();
}

export const entityStore = {
  getSnapshot: () => state,
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  setForm(form: FormId) {
    if (form === state.form && !state.auto) return;
    state = { ...state, form, auto: false };
    emit();
  },
  setAuto() {
    if (state.auto) return;
    state = { ...state, auto: true };
    emit();
  },
  cycleForm() {
    entityStore.setForm(((state.form + 1) % 4) as FormId);
  },
  setMode(mode: ModeId) {
    if (mode === state.mode) return;
    state = { ...state, mode };
    emit();
  },
  setWorkView(workView: WorkView) {
    if (workView === state.workView) return;
    state = { ...state, workView };
    emit();
  },
};

export function useEntityState(): State {
  return useSyncExternalStore(entityStore.subscribe, entityStore.getSnapshot, entityStore.getSnapshot);
}
