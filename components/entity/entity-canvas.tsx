"use client";
import * as THREE from "three";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useMemo } from "react";
import { EffectComposer, Bloom, Vignette, Noise } from "@react-three/postprocessing";
import { BlendFunction } from "postprocessing";
import { Environment, Lightformer } from "@react-three/drei";
import Entity from "./entity";
import Cloud from "./cloud";
import Atmosphere from "./atmosphere";
import WorkCards from "./work-cards";
import { paletteRuntime } from "./entity-store";

// lerps scene background + fog toward the active palette so a toggle re-lights the universe
function PaletteDriver() {
  const scene = useThree((s) => s.scene);
  const tmp = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => {
    const k = Math.min(dt, 0.05) * 3.2;
    tmp.setRGB(paletteRuntime.bg[0], paletteRuntime.bg[1], paletteRuntime.bg[2]);
    if (scene.background instanceof THREE.Color) scene.background.lerp(tmp, k);
    if (scene.fog instanceof THREE.Fog) scene.fog.color.lerp(tmp, k);
  });
  return null;
}

export default function EntityCanvas() {
  return (
    <Canvas
      dpr={[1, 1.8]}
      gl={{ antialias: false, powerPreference: "high-performance", alpha: false }}
      camera={{ position: [0, 0, 6.3], fov: 40 }}
      style={{ position: "absolute", inset: 0 }}
    >
      <color attach="background" args={["#050507"]} />
      <fog attach="fog" args={["#050507", 6.5, 15.5]} />
      <Suspense fallback={null}>
        {/* local studio env (no network) — gives the liquid metal something to reflect */}
        <Environment resolution={128} frames={1}>
          <color attach="background" args={["#0a0c16"]} />
          <Lightformer intensity={4.5} position={[0, 3, 3]} scale={[8, 8, 1]} color="#cdd6ff" />
          <Lightformer intensity={3.0} position={[-5, -1, 2]} scale={[6, 6, 1]} color="#4b62ff" />
          <Lightformer intensity={5.0} position={[5, 2, -2]} scale={[3, 9, 1]} color="#ffffff" />
          <Lightformer intensity={2.4} position={[0, -4, -3]} scale={[9, 4, 1]} color="#8a97ff" />
          <Lightformer intensity={3.2} position={[-2, 4, -4]} scale={[5, 5, 1]} color="#ffe9c7" />
        </Environment>
        <PaletteDriver />
        <Cloud />
        <Entity />
        <WorkCards />
        <Atmosphere />
        <EffectComposer>
          <Bloom mipmapBlur intensity={0.72} luminanceThreshold={0.62} luminanceSmoothing={0.3} radius={0.7} />
          <Noise premultiply blendFunction={BlendFunction.SCREEN} opacity={0.035} />
          <Vignette darkness={0.62} offset={0.22} />
        </EffectComposer>
      </Suspense>
    </Canvas>
  );
}
