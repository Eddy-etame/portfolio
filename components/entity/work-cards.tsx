"use client";
import * as THREE from "three";
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useRouter } from "next/navigation";
import { entityRuntime } from "./entity-store";

// The home navigation IS the cards (Active-Theory-style): a sequence spiralling DOWN the pillar,
// each a clickable link to a section or a live project. About → projects → Discover-more → Tariffs.
interface NavCard {
  label: string;
  sub: string;
  href: string;
  ext: boolean; // external (open new tab) vs internal route
  accent: string;
}
const HOME_CARDS: NavCard[] = [
  { label: "About", sub: "WHO I AM", href: "/about", ext: false, accent: "#8ea0ff" },
  { label: "Inlet", sub: "SAAS · PRODUCT", href: "https://eam-inlet.vercel.app/", ext: true, accent: "#2563EB" },
  { label: "Boxing Center", sub: "IMMERSIVE · SUB-WORLD", href: "/work", ext: false, accent: "#E8001C" },
  { label: "Oxford Academic Complex", sub: "PROJECT", href: "/work", ext: false, accent: "#B8A98C" },
  { label: "PillarPayout", sub: "PRODUCT · LIVE", href: "https://pillarpayout-final.onrender.com/", ext: true, accent: "#4CC9FF" },
  { label: "Discover more", sub: "ALL MY WORK  →", href: "/work", ext: false, accent: "#8ea0ff" },
  { label: "Tariffs", sub: "PRICING  →", href: "/tariffs", ext: false, accent: "#8a7dff" },
];

const ORBIT_R = 2.55;
const ORBIT_W = 1.62;
const ORBIT_H = 0.97;

function cardTexture(c: NavCard): THREE.CanvasTexture {
  const W = 660;
  const H = 396;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d");
  if (ctx) {
    const r = 26;
    // frosted dark glass panel
    ctx.beginPath();
    ctx.moveTo(r, 0);
    ctx.arcTo(W, 0, W, H, r);
    ctx.arcTo(W, H, 0, H, r);
    ctx.arcTo(0, H, 0, 0, r);
    ctx.arcTo(0, 0, W, 0, r);
    ctx.closePath();
    ctx.fillStyle = "rgba(10,11,17,0.72)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(150,160,210,0.28)";
    ctx.stroke();
    // accent tick
    ctx.fillStyle = c.accent;
    ctx.fillRect(44, 60, 46, 4);
    // label (wrap long names)
    ctx.fillStyle = "#f4f2ff";
    ctx.textBaseline = "top";
    const fs = c.label.length > 16 ? 46 : 58;
    ctx.font = `600 ${fs}px system-ui, -apple-system, Arial, sans-serif`;
    const words = c.label.split(" ");
    let line = "";
    let y = 96;
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > W - 88 && line) {
        ctx.fillText(line, 44, y);
        y += fs + 6;
        line = w;
      } else line = test;
    }
    ctx.fillText(line, 44, y);
    // sub / category
    ctx.fillStyle = "#a9a2cd";
    ctx.font = "500 24px ui-monospace, 'Geist Mono', monospace";
    ctx.fillText(c.sub, 44, H - 62);
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

export default function WorkCards() {
  const camera = useThree((s) => s.camera);
  const router = useRouter();
  const [hover, setHover] = useState(-1);

  const textures = useMemo(() => HOME_CARDS.map(cardTexture), []);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const mats = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  const tmp = useMemo(() => new THREE.Vector3(), []);

  useEffect(() => {
    const prev = document.body.style.cursor;
    document.body.style.cursor = hover >= 0 ? "pointer" : "";
    return () => {
      document.body.style.cursor = prev;
    };
  }, [hover]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const n = HOME_CARDS.length;
    const camY = camera.position.y;
    for (let i = 0; i < n; i++) {
      const g = groups.current[i];
      if (!g) continue;
      const cardY = 4.2 - (i / Math.max(1, n - 1)) * 9.4; // spread down the pillar
      const angle = i * 2.3 + t * 0.05; // spiral position + slow turn
      const tx = Math.cos(angle) * ORBIT_R;
      const tz = Math.sin(angle) * ORBIT_R;
      const ty = cardY + Math.sin(t * 0.4 + i) * 0.03;
      // visible only while the camera is near this card's height (progressive reveal)
      const band = 1 - THREE.MathUtils.smoothstep(Math.abs(cardY - camY), 1.5, 3.2);
      const facing = (Math.sin(angle) + 1) * 0.5;
      const opacity = band * (0.5 + 0.5 * facing);
      const hov = hover === i && opacity > 0.5 ? 1.08 : 1;

      const l = 1 - Math.exp(-6 * dt);
      g.position.x += (tx - g.position.x) * l;
      g.position.y += (ty - g.position.y) * l;
      g.position.z += (tz - g.position.z) * l;
      const sc = (1 + band * 0.32) * hov;
      g.scale.x += (ORBIT_W * sc - g.scale.x) * l;
      g.scale.y += (ORBIT_H * sc - g.scale.y) * l;
      tmp.copy(camera.position);
      g.lookAt(tmp);

      const m = mats.current[i];
      if (m) m.opacity += (opacity - m.opacity) * l;
      g.visible = (m?.opacity ?? 0) > 0.02;
    }
  });

  const go = (i: number) => {
    const c = HOME_CARDS[i];
    if (c.ext) window.open(c.href, "_blank", "noopener");
    else router.push(c.href);
  };

  return (
    <group>
      {HOME_CARDS.map((c, i) => (
        <group
          key={c.label}
          ref={(el) => {
            groups.current[i] = el;
          }}
          visible={false}
          onPointerOver={(e) => {
            e.stopPropagation();
            setHover(i);
          }}
          onPointerOut={() => setHover((h) => (h === i ? -1 : h))}
          onClick={(e) => {
            e.stopPropagation();
            if (entityRuntime.onScrollHome) go(i);
          }}
        >
          <mesh renderOrder={11}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial
              ref={(el) => {
                mats.current[i] = el;
              }}
              map={textures[i]}
              transparent
              opacity={0}
              toneMapped={false}
              depthWrite={false}
              depthTest={false}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
