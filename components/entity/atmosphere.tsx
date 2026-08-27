"use client";
import * as THREE from "three";
import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";

// Faint drifting dust so the void has depth and bloom has motes to catch.
export default function Atmosphere() {
  const ref = useRef<THREE.Points>(null);
  const geo = useMemo(() => {
    const N = 1600;
    const pos = new Float32Array(N * 3);
    const v = new THREE.Vector3();
    for (let i = 0; i < N; i++) {
      v.set(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize();
      const r = 4 + Math.random() * 7;
      pos[i * 3] = v.x * r;
      pos[i * 3 + 1] = v.y * r;
      pos[i * 3 + 2] = v.z * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, []);
  const mat = useMemo(
    () =>
      new THREE.PointsMaterial({
        color: new THREE.Color("#5a6cff"),
        size: 0.014,
        transparent: true,
        opacity: 0.5,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        sizeAttenuation: true,
      }),
    []
  );
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * 0.02;
  });
  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} />;
}
