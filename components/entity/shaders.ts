// Shared GLSL for the entity substrate (GPGPU) and its skins.

// Ashima simplex noise 3D + curl — used by the sim to give idle life + detonation.
export const NOISE = /* glsl */ `
vec3 mod289(vec3 x){return x - floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x - floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ *ns.x + ns.yyyy;
  vec4 y = y_ *ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0;
  vec4 s1 = floor(b1)*2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
vec3 snoiseVec3(vec3 x){
  return vec3(snoise(x), snoise(x+vec3(123.4,234.5,345.6)), snoise(x+vec3(456.7,567.8,678.9)));
}
vec3 curlNoise(vec3 p){
  const float e = 0.1;
  vec3 dx = vec3(e,0.0,0.0), dy=vec3(0.0,e,0.0), dz=vec3(0.0,0.0,e);
  vec3 p_x0=snoiseVec3(p-dx), p_x1=snoiseVec3(p+dx);
  vec3 p_y0=snoiseVec3(p-dy), p_y1=snoiseVec3(p+dy);
  vec3 p_z0=snoiseVec3(p-dz), p_z1=snoiseVec3(p+dz);
  float x = (p_y1.z - p_y0.z) - (p_z1.y - p_z0.y);
  float y = (p_z1.x - p_z0.x) - (p_x1.z - p_x0.z);
  float z = (p_x1.y - p_x0.y) - (p_y1.x - p_y0.x);
  return normalize(vec3(x,y,z) / (2.0*e) + 1e-5);
}
`;

// GPGPU velocity shader body (GPUComputationRenderer prepends texturePosition / textureVelocity / resolution).
export const SIM_VELOCITY = /* glsl */ `
uniform float uTime;
uniform float uDelta;
uniform float uForm;        // 0 build .. 1 organism .. 2 liquid
uniform float uMorph;       // 0..1 detonation energy during a transition
uniform vec3  uCursor;
uniform float uCursorActive;
uniform float uCursorForce;  // signed: + repel / - attract
uniform sampler2D uTargetBuild;
uniform sampler2D uTargetOrganism;
uniform sampler2D uTargetLiquid;
uniform sampler2D uTargetWork;
uniform float uWork;         // 0..1 — points migrate into the work-card grid

${NOISE}

void main(){
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec3 pos = texture2D(texturePosition, uv).xyz;
  vec3 vel = texture2D(textureVelocity, uv).xyz;

  vec3 tB = texture2D(uTargetBuild, uv).xyz;
  vec3 tO = texture2D(uTargetOrganism, uv).xyz;
  vec3 tL = texture2D(uTargetLiquid, uv).xyz;

  float wB = clamp(1.0 - uForm, 0.0, 1.0);
  float wO = clamp(1.0 - abs(uForm - 1.0), 0.0, 1.0);
  float wL = clamp(uForm - 1.0, 0.0, 1.0);
  float wsum = max(wB + wO + wL, 0.0001);
  vec3 formTarget = (tB*wB + tO*wO + tL*wL) / wsum;
  vec3 wTarget = texture2D(uTargetWork, uv).xyz;
  vec3 target = mix(formTarget, wTarget, uWork);

  // per-form physics, blended by weights; work grid pulls tight + crisp
  float stiff   = mix((13.0*wB + 4.0*wO + 7.0*wL) / wsum, 22.0, uWork);
  float damping = mix((4.6*wB + 3.0*wO + 2.3*wL) / wsum, 6.5, uWork);
  float curlAmp = mix((0.11*wB + 0.6*wO + 0.5*wL) / wsum, 0.05, uWork);

  vec3 force = (target - pos) * stiff;

  // idle life + a big curl spike mid-morph so matter "comes apart and re-gathers"
  float amp = curlAmp + uMorph * 4.0;
  force += curlNoise(pos*0.5 + uTime*0.05) * amp;

  // cursor field (inverse-square)
  vec3 d = pos - uCursor;
  float dist2 = dot(d,d) + 0.3;
  force += normalize(d + 1e-5) * (uCursorForce / dist2) * uCursorActive;

  vel += force * uDelta;
  vel *= (1.0 - clamp(damping * uDelta, 0.0, 0.9));

  gl_FragColor = vec4(vel, 1.0);
}
`;

// GPGPU position shader body. .w preserves the per-point seed.
export const SIM_POSITION = /* glsl */ `
uniform float uDelta;
void main(){
  vec2 uv = gl_FragCoord.xy / resolution.xy;
  vec4 pos = texture2D(texturePosition, uv);
  vec3 vel = texture2D(textureVelocity, uv).xyz;
  pos.xyz += vel * uDelta;
  gl_FragColor = pos;
}
`;

// ---- THE BUILD skin: instanced struts positioned by the sim ----
export const BUILD_VERT = /* glsl */ `
attribute vec2 aRef;
attribute float aSeed;
uniform sampler2D uPosTex;
uniform sampler2D uVelTex;
uniform float uBuildWeight;
uniform float uTime;
varying vec3 vViewNormal;
varying float vEmissive;
varying float vSpeed;

void main(){
  vec4 P = texture2D(uPosTex, aRef);
  vec3 instancePos = P.xyz;
  vec3 vel = texture2D(uVelTex, aRef).xyz;
  float speed = length(vel);

  // At rest the struts LIE ALONG the shell (woven / constructed), not radially (which reads
  // as a hairy ball). While assembling or detonating they streak along their motion.
  vec3 velDir = speed > 0.0008 ? normalize(vel) : vec3(0.0, 0.0, 1.0);
  vec3 radial = normalize(instancePos + 1e-4);
  vec3 tangential = normalize(cross(radial, vec3(0.0, 1.0, 0.0)) + vec3(1e-4));
  float moving = clamp(speed * 3.5, 0.0, 1.0);
  vec3 dir = normalize(mix(tangential, velDir, moving) + vec3(1e-5));

  // orthonormal basis aligned to travel/target direction
  vec3 up = abs(dir.y) < 0.98 ? vec3(0.0,1.0,0.0) : vec3(1.0,0.0,0.0);
  vec3 right = normalize(cross(up, dir));
  vec3 nup = cross(dir, right);
  mat3 rot = mat3(right, nup, dir);

  // staggered assembly: each strut "arrives" across the build-weight ramp, keyed by seed
  float arrive = smoothstep(aSeed*0.55, aSeed*0.55 + 0.45, uBuildWeight);
  float scl = arrive;

  vec3 world = instancePos + rot * (position * scl);
  vec3 nrm = rot * normal;
  vViewNormal = normalize(normalMatrix * nrm);
  vEmissive = step(0.9, aSeed);
  vSpeed = speed;

  gl_Position = projectionMatrix * modelViewMatrix * vec4(world, 1.0);
}
`;

export const BUILD_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uBase;
uniform vec3 uAccent;
varying vec3 vViewNormal;
varying float vEmissive;
varying float vSpeed;

void main(){
  vec3 N = normalize(vViewNormal);
  // procedural matcap: soft key light + rim, art-directed graphite
  vec3 L = normalize(vec3(0.35, 0.65, 0.75));
  float ndl = clamp(dot(N, L), 0.0, 1.0);
  float rim = pow(1.0 - clamp(N.z, 0.0, 1.0), 2.4);

  vec3 col = uBase * (0.18 + 0.85 * ndl);
  col += vec3(0.95) * pow(ndl, 12.0) * 0.7;             // hot spec
  col += uAccent * rim * 0.35;                           // accent fresnel

  // emissive "live" pieces glow with the accent + speed
  float glow = vEmissive * (0.7 + clamp(vSpeed*1.4, 0.0, 1.2));
  col = mix(col, uAccent * 1.6, vEmissive * 0.85);
  col += uAccent * glow * 0.6;

  gl_FragColor = vec4(col, 1.0);
}
`;

// ---- ORGANISM + LIQUID skin: point cloud, two materials blended by uForm ----
export const SURFACE_VERT = /* glsl */ `
attribute vec2 aRef;
attribute float aSeed;
uniform sampler2D uPosTex;
uniform sampler2D uVelTex;
uniform float uForm;
uniform float uSize;
uniform float uTime;
uniform float uWork;
varying float vEmis;
varying float vFres;
varying float vForm;
varying float vSeed;
varying float vWork;

void main(){
  vec4 P = texture2D(uPosTex, aRef);
  vec3 pos = P.xyz;
  vec4 mv = modelViewMatrix * vec4(pos, 1.0);

  float wOrg = clamp(1.0 - abs(uForm - 1.0), 0.0, 1.0);
  float wLiq = clamp(uForm - 1.0, 0.0, 1.0);
  float vis = max(max(wOrg, wLiq), uWork);
  vWork = uWork;

  // pulse the nervous-system points (organism) with a travelling wave
  float pulse = 0.5 + 0.5 * sin(uTime*1.6 + aSeed*22.0 + pos.y*2.0);

  gl_PointSize = clamp(uSize * vis * (0.7 + aSeed*0.7) * (10.0 / max(-mv.z, 0.1)), 0.0, 22.0);
  gl_Position = projectionMatrix * mv;

  vForm = uForm;
  vSeed = aSeed;
  vEmis = step(0.82, aSeed) * (0.4 + 0.6*pulse);
  // fresnel from view-space surface normal approximation
  vec3 vn = normalize((modelViewMatrix * vec4(normalize(pos + 1e-4), 0.0)).xyz);
  vFres = pow(1.0 - clamp(vn.z, 0.0, 1.0), 2.2);
}
`;

export const SURFACE_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uOrgColor;
uniform vec3 uOrgCore;
uniform vec3 uLiqColor;
uniform vec3 uAccent;
varying float vEmis;
varying float vFres;
varying float vForm;
varying float vSeed;
varying float vWork;

void main(){
  vec2 pc = gl_PointCoord * 2.0 - 1.0;
  float r2 = dot(pc, pc);
  if (r2 > 1.0) discard;
  float soft = smoothstep(1.0, 0.0, r2);
  float core = smoothstep(0.5, 0.0, r2);

  float wOrg = clamp(1.0 - abs(vForm - 1.0), 0.0, 1.0);
  float wLiq = clamp(vForm - 1.0, 0.0, 1.0);
  float wsum = max(wOrg + wLiq, 0.001);

  // ORGANISM — warm translucent tissue, bioluminescent nervous system
  vec3 org = mix(uOrgColor, uOrgCore, core);
  org += uAccent * vEmis * 1.4;
  org += uOrgCore * core * 0.6;

  // LIQUID — dark chrome with a hot fresnel edge + iridescent accent
  vec3 chrome = mix(uLiqColor, vec3(0.85, 0.9, 1.0), vFres);
  chrome += uAccent * pow(vFres, 1.5) * 0.9;
  chrome += vec3(0.9) * pow(vFres, 6.0);

  vec3 col = (org * wOrg + chrome * wLiq) / wsum;
  // liquid surface is owned by the marching-cubes metal; keep only a faint spark halo here
  float a = soft * (wOrg * 0.55 + wLiq * 0.14 + vEmis * 0.4);

  // DISSOLVE: the particles glow as luminous white-blue dust while they gather into cards
  vec3 dust = mix(vec3(0.55, 0.68, 1.0), vec3(1.0), core);
  col = mix(col, dust, vWork);
  a = mix(a, soft * (0.5 + 0.5 * core), vWork);

  gl_FragColor = vec4(col * soft, a);
}
`;
