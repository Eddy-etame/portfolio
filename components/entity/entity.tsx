"use client";
import * as THREE from "three";
import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { GPUComputationRenderer, Variable } from "three/examples/jsm/misc/GPUComputationRenderer.js";
import { MarchingCubes } from "three/examples/jsm/objects/MarchingCubes.js";
import { buildTargets } from "./targets";
import { entityStore, entityRuntime, paletteRuntime, activeParams } from "./entity-store";

const _accentTmp = new THREE.Color();
import { SIM_POSITION, SIM_VELOCITY, BUILD_VERT, BUILD_FRAG, SURFACE_VERT, SURFACE_FRAG } from "./shaders";

// piecewise smoothstep keyframe track — maps scroll progress → a value across the journey
function kf(p: number, stops: readonly (readonly [number, number])[]): number {
  const n = stops.length;
  if (p <= stops[0][0]) return stops[0][1];
  if (p >= stops[n - 1][0]) return stops[n - 1][1];
  for (let i = 0; i < n - 1; i++) {
    const [pa, va] = stops[i];
    const [pb, vb] = stops[i + 1];
    if (p >= pa && p <= pb) {
      const tt = (p - pa) / (pb - pa || 1);
      const s = tt * tt * (3 - 2 * tt);
      return va + (vb - va) * s;
    }
  }
  return stops[n - 1][1];
}

// the scroll-home journey beats (progress 0..1). one entity, morphing per section.
const TRACK_GROUP_X = [
  [0.0, 1.2],
  [0.22, -1.35],
  [0.4, 0.0],
  [0.6, 0.0],
  [0.78, 1.3],
  [1.0, 0.0],
] as const;
const TRACK_GROUP_SCALE = [
  [0.0, 1.0],
  [0.6, 1.0],
  [1.0, 0.9],
] as const;
const TRACK_CAM_Z = [
  [0.0, 6.3],
  [0.22, 5.8],
  [0.5, 6.75],
  [0.78, 6.05],
  [1.0, 6.4],
] as const;
const TRACK_WORK = [
  [0.32, 0.0],
  [0.41, 1.0],
  [0.6, 1.0],
  [0.68, 0.0],
] as const;

function pickRes(): number {
  if (typeof navigator !== "undefined") {
    const ua = navigator.userAgent || "";
    if (/Mobi|Android|iPhone|iPad|iPod/i.test(ua)) return 64;
    const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 8;
    if (mem <= 4) return 96;
  }
  return 128; // 16,384 points
}

function dataTexture(arr: Float32Array, res: number): THREE.DataTexture {
  const t = new THREE.DataTexture(arr, res, res, THREE.RGBAFormat, THREE.FloatType);
  t.needsUpdate = true;
  return t;
}

export default function Entity() {
  const gl = useThree((s) => s.gl);
  const camera = useThree((s) => s.camera);
  const groupRef = useRef<THREE.Group>(null);

  const res = useMemo(pickRes, []);
  const bundle = useMemo(() => buildTargets(res), [res]);

  // ---- GPGPU substrate ----
  const sim = useMemo(() => {
    try {
      const gpu = new GPUComputationRenderer(res, res, gl);
      const pos0 = gpu.createTexture();
      const vel0 = gpu.createTexture();
      (pos0.image.data as Float32Array).set(bundle.init);
      // velocities start at 0 (createTexture zero-fills)

      const posVar = gpu.addVariable("texturePosition", SIM_POSITION, pos0);
      const velVar = gpu.addVariable("textureVelocity", SIM_VELOCITY, vel0);
      gpu.setVariableDependencies(posVar, [posVar, velVar]);
      gpu.setVariableDependencies(velVar, [posVar, velVar]);

      const vu = velVar.material.uniforms;
      vu.uTime = { value: 0 };
      vu.uDelta = { value: 0 };
      vu.uForm = { value: 0 };
      vu.uMorph = { value: 0 };
      vu.uCursor = { value: new THREE.Vector3() };
      vu.uCursorActive = { value: 0 };
      vu.uCursorForce = { value: 1.4 };
      vu.uTargetBuild = { value: dataTexture(bundle.build, res) };
      vu.uTargetOrganism = { value: dataTexture(bundle.organism, res) };
      vu.uTargetLiquid = { value: dataTexture(bundle.liquid, res) };
      vu.uTargetWork = { value: dataTexture(bundle.work, res) };
      vu.uWork = { value: 0 };

      posVar.material.uniforms.uDelta = { value: 0 };

      const err = gpu.init();
      if (err) console.error("[entity] GPGPU init error:", err);
      return { gpu, posVar: posVar as Variable, velVar: velVar as Variable, ok: !err };
    } catch (e) {
      console.error("[entity] GPGPU unavailable:", e);
      return null;
    }
  }, [gl, res, bundle]);

  // ---- Skins (materials + geometry) ----
  const buildMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BUILD_VERT,
        fragmentShader: BUILD_FRAG,
        uniforms: {
          uPosTex: { value: null },
          uVelTex: { value: null },
          uBuildWeight: { value: 1 },
          uTime: { value: 0 },
          uBase: { value: new THREE.Color("#31343f") },
          uAccent: { value: new THREE.Color("#3f5cff") },
        },
      }),
    []
  );

  const surfaceMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SURFACE_VERT,
        fragmentShader: SURFACE_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uPosTex: { value: null },
          uVelTex: { value: null },
          uForm: { value: 0 },
          uSize: { value: 3.4 },
          uTime: { value: 0 },
          uWork: { value: 0 },
          uOrgColor: { value: new THREE.Color("#5b2f57") },
          uOrgCore: { value: new THREE.Color("#ffc9e8") },
          uLiqColor: { value: new THREE.Color("#0a0d1c") },
          uAccent: { value: new THREE.Color("#5f7bff") },
        },
      }),
    []
  );

  const buildMesh = useMemo(() => {
    const strut = new THREE.BoxGeometry(0.075, 0.06, 0.22);
    strut.setAttribute("aRef", new THREE.InstancedBufferAttribute(bundle.ref, 2));
    strut.setAttribute("aSeed", new THREE.InstancedBufferAttribute(bundle.seed, 1));
    const mesh = new THREE.InstancedMesh(strut, buildMat, bundle.count);
    mesh.frustumCulled = false;
    return mesh;
  }, [bundle, buildMat]);

  const points = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(bundle.count * 3), 3));
    g.setAttribute("aRef", new THREE.BufferAttribute(bundle.ref, 2));
    g.setAttribute("aSeed", new THREE.BufferAttribute(bundle.seed, 1));
    const p = new THREE.Points(g, surfaceMat);
    p.frustumCulled = false;
    return p;
  }, [bundle, surfaceMat]);

  // ---- LIQUID: real merging metal surface (marching-cubes metaballs + env reflections) ----
  const liquidMat = useMemo(() => {
    const m = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color("#10152e"),
      metalness: 1,
      roughness: 0.035,
      envMapIntensity: 2.4,
    });
    m.iridescence = 0.7;
    m.iridescenceIOR = 1.35;
    m.iridescenceThicknessRange = [120, 480];
    return m;
  }, []);
  const balls = useMemo(() => {
    const NB = 46;
    const a: { pos: THREE.Vector3; vel: THREE.Vector3; home: THREE.Vector3; seed: number }[] = [];
    for (let i = 0; i < NB; i++) {
      const dir = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize();
      const home = dir.multiplyScalar(0.5 + Math.random() * 0.7);
      a.push({ pos: home.clone(), vel: new THREE.Vector3(), home, seed: Math.random() });
    }
    return a;
  }, []);
  const mc = useMemo(() => {
    const m = new MarchingCubes(48, liquidMat, false, false, 25000);
    m.isolation = 80;
    m.scale.setScalar(2.7);
    m.visible = false;
    m.frustumCulled = false;
    return m;
  }, [liquidMat]);

  // ---- pointer field ----
  const cursor = useRef(new THREE.Vector3());
  const cursorTarget = useRef(new THREE.Vector3());
  const active = useRef(0);
  const lastMove = useRef(0);
  const ndc = useRef(new THREE.Vector2());
  useEffect(() => {
    const el = gl.domElement;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      ndc.current.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      lastMove.current = performance.now();
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, [gl]);

  // morph tracking
  const curForm = useRef(0);
  const prevForm = useRef(0);
  const morphEnergy = useRef(0);
  const timeRef = useRef(0);
  const uWorkRef = useRef(0);
  const groupScaleRef = useRef(1);
  const crystallizeRef = useRef(0);
  const strutWeightRef = useRef(0);

  useFrame((_, rawDelta) => {
    if (!sim || !sim.ok) return;
    const dt = Math.min(rawDelta, 1 / 30);
    timeRef.current += dt;
    const t = timeRef.current;

    // The three forms are all built on the SAME blue-form shape now (Chrome/Murmuration
    // retired). The struts always target the build shape (target=0); the form only changes
    // whether/how the struts show vs. the cloud aura.
    const snap = entityStore.getSnapshot();
    const target = 0;
    const P = activeParams(); // shared look params (Blue/Clouds/Nebula/Mix or the scroll journey)

    prevForm.current = curForm.current;
    curForm.current = THREE.MathUtils.damp(curForm.current, target, 3.4, dt);
    const speed = Math.abs(curForm.current - prevForm.current) / Math.max(dt, 1e-4);
    morphEnergy.current = Math.max(morphEnergy.current * Math.exp(-3.0 * dt), Math.min(1, speed * 0.8));
    const f = curForm.current;
    const wB = Math.max(0, 1 - f);
    const wO = Math.max(0, 1 - Math.abs(f - 1));
    const wL = Math.max(0, f - 1);

    // THE BUILD lifecycle: assemble → hold → detonate → rebuild, on a loop, only while in build form.
    const cycle = 11.0;
    const ph = t % cycle;
    let det = 0;
    if (ph > 9.2) det = Math.sin(((ph - 9.2) / (cycle - 9.2)) * Math.PI); // 0 → 1 → 0 over the last ~1.8s
    const buildDet = det * wB * 0.15; // very subtle twitch — the construct stays contained

    // work-card dissolve ramp — driven by scroll on the home (the entity dissolves INTO
    // the work cards at the work beat), or by the manual WorkView toggle at the hero.
    const onScroll = entityRuntime.onScrollHome;
    const scrollP = entityRuntime.scroll;
    const scrollWork = onScroll ? kf(scrollP, TRACK_WORK) : 0;
    entityRuntime.scrollWork = scrollWork;
    const manualWork = snap.workView === "dissolve" ? 1 : 0;
    const wantWork = Math.max(manualWork, scrollWork);
    uWorkRef.current = THREE.MathUtils.damp(uWorkRef.current, wantWork, 3.0, dt);
    entityRuntime.uWork = uWorkRef.current;

    // pointer → world (plane through origin facing camera)
    const now = performance.now();
    const wantActive = now - lastMove.current < 1200 ? 1 : 0;
    active.current = THREE.MathUtils.damp(active.current, wantActive, 5, dt);
    const p = new THREE.Vector3(ndc.current.x, ndc.current.y, 0.5).unproject(camera);
    const dir = p.sub(camera.position).normalize();
    const dist = -camera.position.z / (dir.z || -1);
    cursorTarget.current.copy(camera.position).add(dir.multiplyScalar(dist));
    cursor.current.x = THREE.MathUtils.damp(cursor.current.x, cursorTarget.current.x, 8, dt);
    cursor.current.y = THREE.MathUtils.damp(cursor.current.y, cursorTarget.current.y, 8, dt);
    cursor.current.z = THREE.MathUtils.damp(cursor.current.z, cursorTarget.current.z, 8, dt);

    // per-form cursor behavior: build repels, organism/liquid attract
    const cursorForce = 1.5 * wB - 1.15 * wO - 0.95 * wL;

    const vu = sim.velVar.material.uniforms;
    vu.uTime.value = t;
    vu.uDelta.value = dt;
    vu.uForm.value = f;
    // detonation energy: form-morph + build-cycle (fades as it dissolves) + fast-scroll spike
    // NOTE: scroll velocity no longer scatters the struts — it was exploding the construct on scroll.
    vu.uMorph.value = Math.max(morphEnergy.current, buildDet * (1 - uWorkRef.current));
    vu.uWork.value = uWorkRef.current;
    (vu.uCursor.value as THREE.Vector3).copy(cursor.current);
    vu.uCursorActive.value = active.current;
    vu.uCursorForce.value = cursorForce;
    sim.posVar.material.uniforms.uDelta.value = dt;

    sim.gpu.compute();
    const posTex = sim.gpu.getCurrentRenderTarget(sim.posVar).texture;
    const velTex = sim.gpu.getCurrentRenderTarget(sim.velVar).texture;

    // palette → material accent (lerp so a toggle re-tints the entity smoothly)
    _accentTmp.setRGB(paletteRuntime.accent[0], paletteRuntime.accent[1], paletteRuntime.accent[2]);
    (buildMat.uniforms.uAccent.value as THREE.Color).lerp(_accentTmp, Math.min(dt, 0.05) * 2.6);
    (surfaceMat.uniforms.uAccent.value as THREE.Color).lerp(_accentTmp, Math.min(dt, 0.05) * 2.6);

    buildMat.uniforms.uPosTex.value = posTex;
    buildMat.uniforms.uVelTex.value = velTex;
    // struts = the blue twitching form; its weight comes from the active look params.
    strutWeightRef.current = THREE.MathUtils.damp(strutWeightRef.current, P.strut, 4, dt);
    buildMat.uniforms.uBuildWeight.value = strutWeightRef.current;
    buildMat.uniforms.uTime.value = t;
    buildMesh.visible = strutWeightRef.current > 0.02 && uWorkRef.current < 0.5;

    surfaceMat.uniforms.uPosTex.value = posTex;
    surfaceMat.uniforms.uVelTex.value = velTex;
    surfaceMat.uniforms.uForm.value = f;
    surfaceMat.uniforms.uTime.value = t;
    surfaceMat.uniforms.uWork.value = uWorkRef.current;
    // organism/liquid points + the old work-dissolve are retired — work is the helix now.
    // (leaving them on produced the white-static glitch at the work beat.)
    points.visible = false;

    // LIQUID metal surface (only when the liquid form has weight, and not dissolving to cards)
    if (wL > 0.02 && uWorkRef.current < 0.5) {
      mc.visible = true;
      const s = 2.7;
      mc.reset();
      for (const b of balls) {
        b.vel.x += ((b.home.x - b.pos.x) * 7 + Math.sin(t * 0.8 + b.seed * 30) * 0.16) * dt;
        b.vel.y += ((b.home.y - b.pos.y) * 7 + Math.cos(t * 0.7 + b.seed * 24) * 0.16) * dt;
        b.vel.z += ((b.home.z - b.pos.z) * 7 + Math.sin(t * 0.9 + b.seed * 18) * 0.16) * dt;
        const dx = b.pos.x - cursor.current.x;
        const dy = b.pos.y - cursor.current.y;
        const dz = b.pos.z - cursor.current.z;
        const dl = Math.sqrt(dx * dx + dy * dy + dz * dz) + 1e-3;
        if (dl < 1.35) {
          const k = (1.35 - dl) * 3.2 * active.current * dt;
          b.vel.x -= (dx / dl) * k;
          b.vel.y -= (dy / dl) * k;
          b.vel.z -= (dz / dl) * k;
        }
        b.vel.multiplyScalar(1 - Math.min(2.4 * dt, 0.4));
        b.pos.x += b.vel.x * dt;
        b.pos.y += b.vel.y * dt;
        b.pos.z += b.vel.z * dt;
        mc.addBall(0.5 + b.pos.x / (2 * s), 0.5 + b.pos.y / (2 * s), 0.5 + b.pos.z / (2 * s), 0.92, 12);
      }
      mc.update();
    } else if (mc.visible) {
      mc.visible = false;
    }

    // idle life on the group — scroll-driven journey on the home, else manual work views
    if (groupRef.current) {
      const gr = groupRef.current;
      const dissolving = uWorkRef.current > 0.05;

      if (onScroll) {
        // camera descends the cloud pillar (clouds stream upward past it)
        const camY = THREE.MathUtils.lerp(5.5, -5.5, scrollP);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, camY + ndc.current.y * 0.3, 3, dt);
        camera.position.x = THREE.MathUtils.damp(camera.position.x, ndc.current.x * 0.4, 3, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, 5.6, 3, dt);
        camera.lookAt(0, camera.position.y, 0);

        // the BLUE FORM is a discrete construct that ORBITS the cloud pillar and spins DOWN with
        // the camera — in the hero at the top, circling down as you scroll.
        const bAng = scrollP * Math.PI * 4.0 + t * 0.25;
        const bR = 3.1;
        gr.position.x = THREE.MathUtils.damp(gr.position.x, Math.cos(bAng) * bR, 4, dt);
        gr.position.z = THREE.MathUtils.damp(gr.position.z, Math.sin(bAng) * bR, 4, dt);
        gr.position.y = THREE.MathUtils.damp(gr.position.y, camera.position.y, 4, dt);
        gr.rotation.y += 0.5 * dt; // the construct itself turns as it goes
        groupScaleRef.current = THREE.MathUtils.damp(groupScaleRef.current, 0.5, 3, dt); // a discrete, contained construct
        gr.scale.setScalar(groupScaleRef.current);
      } else {
        const gallery = snap.workView === "gallery";
        if (dissolving) {
          gr.rotation.y = THREE.MathUtils.damp(gr.rotation.y, 0, 4, dt);
        } else if (!gallery) {
          gr.rotation.y += 0.035 * dt;
        }
        const targetScale = gallery ? 0.5 : 1;
        groupScaleRef.current = THREE.MathUtils.damp(groupScaleRef.current, targetScale, 3, dt);
        const breathe = 1 + Math.sin(t * 0.6) * 0.02 * (1 - uWorkRef.current);
        gr.scale.setScalar(groupScaleRef.current * breathe);
        gr.position.x = THREE.MathUtils.damp(gr.position.x, 0, 3, dt);
        gr.position.z = THREE.MathUtils.damp(gr.position.z, gallery ? -1.6 : 0, 3, dt);
      }
    }
  });

  useEffect(() => {
    return () => {
      buildMesh.geometry.dispose();
      points.geometry.dispose();
      buildMat.dispose();
      surfaceMat.dispose();
      liquidMat.dispose();
      mc.geometry?.dispose();
      sim?.gpu.dispose();
    };
  }, [buildMesh, points, buildMat, surfaceMat, liquidMat, mc, sim]);

  return (
    <group ref={groupRef}>
      <primitive object={buildMesh} />
      <primitive object={points} />
      <primitive object={mc} />
    </group>
  );
}
