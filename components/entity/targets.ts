import * as THREE from "three";
import { MeshSurfaceSampler } from "three/examples/jsm/math/MeshSurfaceSampler.js";
import { dissolveSlots } from "./work-layout";

// Bakes the three form targets (build / organism / liquid) + init state for N = res*res points.
// Each returned array is RGBA (xyz = position, w = per-point seed) laid out to match the sim UVs.

function sample(geo: THREE.BufferGeometry, count: number, seeds: Float32Array): Float32Array {
  const mesh = new THREE.Mesh(geo);
  const sampler = new MeshSurfaceSampler(mesh).build();
  const out = new Float32Array(count * 4);
  const p = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    sampler.sample(p);
    out[i * 4 + 0] = p.x;
    out[i * 4 + 1] = p.y;
    out[i * 4 + 2] = p.z;
    out[i * 4 + 3] = seeds[i];
  }
  geo.dispose();
  return out;
}

export interface TargetBundle {
  res: number;
  count: number;
  build: Float32Array;
  organism: Float32Array;
  liquid: Float32Array;
  work: Float32Array; // points packed into the work-card grid rectangles
  init: Float32Array; // starting positions (scattered) + seed in .w
  ref: Float32Array; // vec2 sim-UV per point
  seed: Float32Array; // stable per-point random
}

export function buildTargets(res: number): TargetBundle {
  const count = res * res;
  const seed = new Float32Array(count);
  for (let i = 0; i < count; i++) seed[i] = Math.random();

  // BUILD — a compact "constructed" knot lattice. The blue form is a discrete construct that
  // ORBITS the cloud pillar and spins down with the camera (its position is driven in entity.tsx).
  const buildGeo = new THREE.TorusKnotGeometry(0.9, 0.26, 220, 20, 2, 3);
  const build = sample(buildGeo, count, seed);

  // ORGANISM — a lumpy vertical ovoid (a new lifeform, not a recognizable animal)
  const orgGeo = new THREE.SphereGeometry(1.35, 96, 96);
  orgGeo.scale(0.92, 1.32, 0.92);
  const organism = sample(orgGeo, count, seed);
  for (let i = 0; i < count; i++) {
    const x = organism[i * 4],
      y = organism[i * 4 + 1],
      z = organism[i * 4 + 2];
    const lump = 1 + 0.12 * Math.sin(x * 3.1) * Math.cos(y * 2.4) + 0.06 * Math.sin(z * 4.0);
    organism[i * 4] = x * lump;
    organism[i * 4 + 1] = y * lump;
    organism[i * 4 + 2] = z * lump;
  }

  // LIQUID — a tight rounded metaball mass
  const liqGeo = new THREE.IcosahedronGeometry(1.32, 8);
  const liquid = sample(liqGeo, count, seed);
  for (let i = 0; i < count; i++) {
    const x = liquid[i * 4],
      y = liquid[i * 4 + 1],
      z = liquid[i * 4 + 2];
    const w = 1 + 0.08 * Math.sin(x * 2.0 + y * 2.0) * Math.cos(z * 2.2);
    liquid[i * 4] = x * w;
    liquid[i * 4 + 1] = y * w;
    liquid[i * 4 + 2] = z * w;
  }

  // WORK — pack points evenly into the dissolve card rectangles (particles → cards)
  const slots = dissolveSlots();
  const nCards = Math.max(slots.length, 1);
  const workArr = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    const s = slots[i % nCards];
    workArr[i * 4 + 0] = s.x + (Math.random() * 2 - 1) * s.w * 0.5;
    workArr[i * 4 + 1] = s.y + (Math.random() * 2 - 1) * s.h * 0.5;
    workArr[i * 4 + 2] = s.z + (Math.random() * 2 - 1) * 0.03;
    workArr[i * 4 + 3] = seed[i];
  }

  // INIT — scattered shell so the first frame flies IN and assembles
  const init = new Float32Array(count * 4);
  const ref = new Float32Array(count * 2);
  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    v.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize();
    const r = 3.6 + Math.random() * 2.4;
    init[i * 4 + 0] = v.x * r;
    init[i * 4 + 1] = v.y * r;
    init[i * 4 + 2] = v.z * r;
    init[i * 4 + 3] = seed[i];
    ref[i * 2 + 0] = ((i % res) + 0.5) / res;
    ref[i * 2 + 1] = (Math.floor(i / res) + 0.5) / res;
  }

  return { res, count, build, organism, liquid, work: workArr, init, ref, seed };
}
