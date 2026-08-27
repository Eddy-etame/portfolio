"use client";
import * as THREE from "three";
import { useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import { entityRuntime, paletteRuntime, activeParams } from "./entity-store";
import { NOISE } from "./shaders";

// A PILLAR OF CLOUDS — real cumulus, not glowing dots. Lit soft puffs (bright tops, dark
// undersides), NORMAL-blended so they occlude like vapour, clustered into billows down a tall
// column so descending it passes landmarks. uNebula pushes it toward a glowing nebula.

const CLOUD_VERT = /* glsl */ `
attribute vec3 aBase;
attribute float aSeed;
uniform float uTime;
uniform float uPillar;
varying float vSeed;
varying float vLight;
${NOISE}
void main(){
  vec3 p = aBase;
  p.x *= (1.0 - uPillar * 0.22);
  p.z *= (1.0 - uPillar * 0.22);
  // slow roiling drift so the cloud lives
  vec3 flow = curlNoise(p * 0.32 + uTime * 0.035);
  p += flow * (0.16 + 0.12 * aSeed);

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  float baseSize = mix(150.0, 28.0, aSeed);           // big billows + small wisps build the mass
  gl_PointSize = clamp(baseSize * (10.0 / max(-mv.z, 0.1)), 4.0, 300.0);
  gl_Position = projectionMatrix * mv;

  vSeed = aSeed;
  vLight = clamp(0.55 + p.y * 0.045, 0.15, 1.0);       // higher in the pillar catches a touch more light
}
`;

const CLOUD_FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uPuff;
uniform vec3 uAccent;
uniform float uCloudAmp;
uniform float uNebula;
varying float vSeed;
varying float vLight;
void main(){
  // rotate the sampled UV per puff so they don't read as identical circles
  vec2 pc0 = gl_PointCoord - 0.5;
  float ca = cos(vSeed * 6.2831), sa = sin(vSeed * 6.2831);
  vec2 uv = vec2(pc0.x * ca - pc0.y * sa, pc0.x * sa + pc0.y * ca) + 0.5;
  vec4 tx = texture2D(uPuff, uv);
  float a = tx.a;
  if (a < 0.008) discard;

  // treat each puff as a lit sphere → real billowy cloud-blob shading (cauliflower form)
  vec2 d2 = pc0 * 2.0;
  float nz = sqrt(max(0.0, 1.0 - dot(d2, d2)));
  vec3 Nn = vec3(d2.x, -d2.y, nz);
  vec3 L = normalize(vec3(-0.35, 0.82, 0.45));
  float diff = clamp(dot(Nn, L) * 0.5 + 0.5, 0.0, 1.0);
  float shade = mix(0.16, 1.6, diff); // strong sunlit tops / shadowed bottoms = cumulus, not smoke

  vec3 cloudCol = vec3(0.66, 0.69, 0.8) * shade * (0.8 + 0.4 * vLight);
  vec3 nebCol = uAccent * (0.7 + 0.6 * vSeed) * (0.5 + 0.8 * diff);
  vec3 col = mix(cloudCol, nebCol, uNebula);

  // nebula gives some puffs a hot core; bloom picks it up
  float coreHot = smoothstep(0.42, 0.0, length(pc0)) * step(0.72, vSeed) * uNebula;
  col += vec3(1.0) * coreHot * 0.9;

  float alpha = a * (0.95 + 0.4 * vSeed) * uCloudAmp;
  gl_FragColor = vec4(col, alpha);
}
`;

function makePuffTexture(): THREE.CanvasTexture {
  const s = 128;
  const c = document.createElement("canvas");
  c.width = s;
  c.height = s;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, s, s);
    // many small overlapping soft blobs → an irregular, wispy, feathery puff (not a round ball)
    for (let i = 0; i < 9; i++) {
      const bx = s * 0.5 + (Math.random() - 0.5) * s * 0.44;
      const by = s * 0.5 + (Math.random() - 0.5) * s * 0.44;
      const br = s * (0.12 + Math.random() * 0.2);
      const g = ctx.createRadialGradient(bx, by, 0, bx, by, br);
      g.addColorStop(0, "rgba(255,255,255,0.74)");
      g.addColorStop(0.55, "rgba(255,255,255,0.3)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export default function Cloud() {
  const { pts, mat } = useMemo(() => {
    const N = 4200;
    const base = new Float32Array(N * 3);
    const seed = new Float32Array(N);

    // cauliflower BILLOWS spaced down a tall column — the landmarks you descend past
    const PILLAR_H = 15;
    const R = 1.5;
    const BILLOWS = 10;
    const bY: number[] = [];
    const bA: number[] = [];
    const bR: number[] = [];
    for (let b = 0; b < BILLOWS; b++) {
      bY.push(-PILLAR_H / 2 + ((b + 0.5) / BILLOWS) * PILLAR_H + (Math.random() - 0.5) * 0.7);
      bA.push(Math.random() * Math.PI * 2);
      bR.push(0.45 + Math.random() * 0.7);
    }
    const g3 = () => (Math.random() + Math.random() + Math.random() - 1.5);
    for (let i = 0; i < N; i++) {
      const b = (Math.random() * BILLOWS) | 0;
      const y = bY[b] + g3() * 0.6;
      const ang = bA[b] + g3() * 1.1;
      const rr = bR[b] * R * (0.2 + Math.random() * 0.65);
      base[i * 3] = Math.cos(ang) * rr;
      base[i * 3 + 1] = y;
      base[i * 3 + 2] = Math.sin(ang) * rr;
      seed[i] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(N * 3), 3));
    geo.setAttribute("aBase", new THREE.BufferAttribute(base, 3));
    geo.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));

    const m = new THREE.ShaderMaterial({
      vertexShader: CLOUD_VERT,
      fragmentShader: CLOUD_FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: true, // respect the opaque blue construct's depth so it can orbit in front / behind
      blending: THREE.NormalBlending, // clouds OCCLUDE — not additive glow
      uniforms: {
        uTime: { value: 0 },
        uPuff: { value: makePuffTexture() },
        uCloudAmp: { value: 1 },
        uNebula: { value: 0.65 },
        uPillar: { value: 0.45 },
        uAccent: { value: new THREE.Color(0.35, 0.42, 1.0) },
      },
    });
    const points = new THREE.Points(geo, m);
    points.frustumCulled = false;
    points.renderOrder = -1; // behind the work cards
    return { pts: points, mat: m };
  }, []);

  const accentTmp = useMemo(() => new THREE.Color(), []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const P = activeParams();
    const u = mat.uniforms;
    u.uTime.value += dt;
    u.uCloudAmp.value = THREE.MathUtils.damp(u.uCloudAmp.value, P.cloudAmp, 4, dt);
    u.uNebula.value = THREE.MathUtils.damp(u.uNebula.value, P.nebula, 4, dt);
    u.uPillar.value = THREE.MathUtils.damp(u.uPillar.value, P.pillar, 4, dt);
    accentTmp.setRGB(paletteRuntime.accent[0], paletteRuntime.accent[1], paletteRuntime.accent[2]);
    (u.uAccent.value as THREE.Color).lerp(accentTmp, dt * 2.6);
    void entityRuntime;
  });

  return <primitive object={pts} />;
}
