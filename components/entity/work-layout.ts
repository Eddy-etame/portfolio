import { work, type Work } from "@/lib/work";

// The works that carry a thumbnail become the on-home cards.
export const workCards: Work[] = work.filter((w) => w.thumb).slice(0, 8);

export interface Slot {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
}

// DISSOLVE grid — 4 columns x 2 rows on the z=0 plane, sized to sit inside the frame.
const GRID = { cols: 4, cw: 1.42, ch: 0.9, gx: 0.22, gy: 0.34 };

export function dissolveSlots(): Slot[] {
  const { cols, cw, ch, gx, gy } = GRID;
  const n = workCards.length;
  const rows = Math.ceil(n / cols);
  const totalW = cols * cw + (cols - 1) * gx;
  const totalH = rows * ch + (rows - 1) * gy;
  const slots: Slot[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    slots.push({
      x: -totalW / 2 + cw / 2 + c * (cw + gx),
      y: totalH / 2 - ch / 2 - r * (ch + gy),
      z: 0,
      w: cw,
      h: ch,
    });
  }
  return slots;
}

// GALLERY grid — 3 columns, larger cards, entity recedes behind.
export function gallerySlots(): Slot[] {
  const cols = 3;
  const cw = 1.9;
  const ch = 1.2;
  const gx = 0.3;
  const gy = 0.4;
  const n = workCards.length;
  const rows = Math.ceil(n / cols);
  const totalW = cols * cw + (cols - 1) * gx;
  const totalH = rows * ch + (rows - 1) * gy;
  const slots: Slot[] = [];
  for (let i = 0; i < n; i++) {
    const c = i % cols;
    const r = Math.floor(i / cols);
    slots.push({
      x: -totalW / 2 + cw / 2 + c * (cw + gx),
      y: totalH / 2 - ch / 2 - r * (ch + gy),
      z: 0,
      w: cw,
      h: ch,
    });
  }
  return slots;
}
