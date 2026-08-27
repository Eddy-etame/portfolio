"use client";
import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { entityRuntime, paletteRuntime, activeParams } from "./entity-store";

// The blue form — a discrete, glossy iridescent construct (one real mesh) that ORBITS the cloud
// pillar and spins DOWN with the camera. Present in Blue + Mix + the Auto journey; hidden in the
// pure Clouds / Nebula states (driven by activeParams().strut).

export default function BlueForm() {
  const camera = useThree((s) => s.camera);
  const ref = useRef<THREE.Mesh>(null);
  const opacityRef = useRef(0);
  const accentTmp = useMemo(() => new THREE.Color(), []);

  const geo = useMemo(() => new THREE.TorusKnotGeometry(0.62, 0.19, 280, 34, 2, 3), []);
  const mat = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#3a52ff"),
      metalness: 0.55,
      roughness: 0.12,
      envMapIntensity: 2.3,
      transparent: true,
      opacity: 0,
    });
    m.iridescence = 0.9;
    m.iridescenceIOR = 1.4;
    m.iridescenceThicknessRange = [120, 520];
    m.clearcoat = 1;
    m.clearcoatRoughness = 0.16;
    return m;
  }, []);

  useFrame((_, rawDelta) => {
    const m = ref.current;
    if (!m) return;
    const dt = Math.min(rawDelta, 0.05);
    const P = activeParams();
    const onScroll = entityRuntime.onScrollHome;
    const scrollP = entityRuntime.scroll;
    const camY = onScroll ? camera.position.y : 0;

    // orbit the pillar + descend with the camera + spin on its own axis
    const bAng = scrollP * Math.PI * 4.0 + performance.now() * 0.00018;
    const bR = 3.0;
    m.position.set(Math.cos(bAng) * bR, camY, Math.sin(bAng) * bR);
    m.rotation.y += 0.6 * dt;
    m.rotation.x += 0.22 * dt;

    // presence from the strut param (Blue/Mix/Auto show it; Clouds/Nebula hide it)
    opacityRef.current = THREE.MathUtils.damp(opacityRef.current, P.strut, 4, dt);
    mat.opacity = opacityRef.current;
    m.visible = opacityRef.current > 0.02;

    // palette tint (blue in Black, violet in Luminous)
    accentTmp.setRGB(paletteRuntime.accent[0], paletteRuntime.accent[1], paletteRuntime.accent[2]);
    mat.color.lerp(accentTmp, dt * 1.5);
  });

  return <mesh ref={ref} geometry={geo} material={mat} renderOrder={1} />;
}
