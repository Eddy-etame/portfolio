"use client";
import * as THREE from "three";
import { useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { paletteRuntime, activeParams } from "./entity-store";
import { NOISE } from "./shaders";

// TRUE volumetric clouds — a raymarched FBM density field masked into a tall pillar, with
// Beer-Lambert absorption + cheap single-scatter lighting. The camera descends THROUGH it.
// Rendered on a big sphere centred on the camera (BackSide) so every pixel casts a world ray.

const VERT = /* glsl */ `
varying vec3 vWorld;
void main(){
  vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const FRAG = /* glsl */ `
precision highp float;
varying vec3 vWorld;
uniform vec3 uCamPos;
uniform float uTime;
uniform vec3 uAccent;
uniform float uDensity;
uniform float uNebula;
${NOISE}
float fbm(vec3 p){
  float f = 0.0, a = 0.5;
  for (int i = 0; i < 3; i++){ f += a * snoise(p); p *= 2.03; a *= 0.5; }
  return f * 0.5 + 0.5;
}
float density(vec3 p){
  float r = length(p.xz);
  float mask = smoothstep(1.5, 0.25, r);                // tight, defined pillar (not filling the frame)
  float n = fbm(p * 0.42 + vec3(0.0, uTime * 0.04, 0.0));
  return clamp((n - 0.36) * 3.2, 0.0, 1.0) * mask;
}
void main(){
  vec3 ro = uCamPos;
  vec3 rd = normalize(vWorld - uCamPos);
  vec3 L = normalize(vec3(-0.3, 0.92, 0.4));
  float t = 0.4;
  float T = 1.0;
  vec3 col = vec3(0.0);
  for (int i = 0; i < 34; i++){
    vec3 p = ro + rd * t;
    if (abs(p.y) < 8.5 && length(p.xz) < 2.0){
      float d = density(p);
      if (d > 0.02){
        float dAhead = density(p + L * 0.55);            // cheap single-scatter toward the light
        float light = exp(-dAhead * 3.2);
        vec3 lit = mix(vec3(0.22, 0.24, 0.30), vec3(0.92, 0.94, 1.0), light);
        vec3 neb = uAccent * (0.45 + light);
        vec3 sc = mix(lit, neb, uNebula);
        float ab = d * 1.4 * uDensity;
        col += T * sc * ab;
        T *= exp(-ab);
        if (T < 0.02) break;
      }
    }
    t += 0.6;
  }
  gl_FragColor = vec4(col, 1.0 - T);
}
`;

export default function VolumetricCloud() {
  const camera = useThree((s) => s.camera);
  const { mesh, mat } = useMemo(() => {
    const m = new THREE.ShaderMaterial({
      vertexShader: VERT,
      fragmentShader: FRAG,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      side: THREE.BackSide,
      uniforms: {
        uCamPos: { value: new THREE.Vector3() },
        uTime: { value: 0 },
        uAccent: { value: new THREE.Color(0.35, 0.42, 1.0) },
        uDensity: { value: 1 },
        uNebula: { value: 0.4 },
      },
    });
    const geo = new THREE.SphereGeometry(40, 16, 12);
    const mesh = new THREE.Mesh(geo, m);
    mesh.frustumCulled = false;
    mesh.renderOrder = -1;
    return { mesh, mat: m };
  }, []);

  const accentTmp = useMemo(() => new THREE.Color(), []);

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    mesh.position.copy(camera.position); // keep the ray sphere around the camera
    const P = activeParams();
    const u = mat.uniforms;
    u.uTime.value += dt;
    (u.uCamPos.value as THREE.Vector3).copy(camera.position);
    u.uDensity.value = THREE.MathUtils.damp(u.uDensity.value, P.cloudAmp, 4, dt);
    u.uNebula.value = THREE.MathUtils.damp(u.uNebula.value, P.nebula, 4, dt);
    accentTmp.setRGB(paletteRuntime.accent[0], paletteRuntime.accent[1], paletteRuntime.accent[2]);
    (u.uAccent.value as THREE.Color).lerp(accentTmp, dt * 2.6);
  });

  return <primitive object={mesh} />;
}
