// 풀, 나무, 꽃, 바위, 물의 모양과 재질
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng } from './util.js';
import { U, SUN } from './look.js';

const make = (P, N, C) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; };

// ── 풀 ── 휘어진 잎 여러 장. 뿌리는 어둡고 끝은 밝다
export function bladeGeo(blades = 5, seed = 3) {
  const R = rng(seed), P = [], N = [], C = [];
  for (let i = 0; i < blades; i++) {
    const a = (i / blades) * 6.283 + R(), d = 0.04 + R() * 0.13, h = 0.34 + R() * 0.24, w = 0.028 + R() * 0.014, lean = 0.1 + R() * 0.16, c = Math.cos(a), s = Math.sin(a), t = a + 1.2 + R(), wx = Math.cos(t) * w, wz = Math.sin(t) * w;
    const at = (k) => [c * (d + lean * k * k), h * k, s * (d + lean * k * k)], v = (k, side) => { const p = at(k), q = side * (1 - k * 0.55); P.push(p[0] + wx * q, p[1], p[2] + wz * q); N.push(c * 0.25, 1, s * 0.25); const b = 0.5 + 0.8 * k; C.push(b * (1 + k * 0.06), b, b * (1 - k * 0.12)); };
    const tip = () => { const p = at(1); P.push(...p); N.push(c * 0.25, 1, s * 0.25); C.push(1.42, 1.34, 1.12); };
    v(0, -1); v(0, 1); v(0.55, 1); v(0, -1); v(0.55, 1); v(0.55, -1); v(0.55, -1); v(0.55, 1); tip();
  }
  return make(P, N, C);
}
// ring: 주인공 둘레에만 있는 풀. 이 거리에 가까워지면 키가 줄어 사라지는 경계가 보이지 않는다
export function grassMat(ring = 0) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = U.uTime; s.uniforms.uFoot = U.uFoot; const f = ring.toFixed(1);
    s.vertexShader = 'uniform float uTime; uniform vec3 uFoot;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec3 root = instanceMatrix[3].xyz; float hk = position.y * 2.0; vec3 tp = transformed; tp *= smoothstep(1.2, 3.2, distance(root, cameraPosition)); ${ring ? `tp.y *= 1.0 - smoothstep(${f} * 0.62, ${f}, distance(root.xz, uFoot.xz));` : ''}
      vec4 wp = instanceMatrix * vec4(tp, 1.0); float gust = sin(uTime * 1.5 + root.x * 0.22 + root.z * 0.13) + 0.5 * sin(uTime * 3.3 + root.x * 0.7 - root.z * 0.4); wp.xz += vec2(0.09, 0.045) * (gust + 0.5) * hk * hk;
      vec2 away = wp.xz - uFoot.xz; float near = (1.0 - smoothstep(0.25, 1.15, length(away))) * hk * step(abs(root.y - uFoot.y), 1.5); wp.xz += normalize(away + 1e-4) * near * 0.3; wp.y -= near * 0.18;
      vec4 mvPosition = viewMatrix * wp; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  m.customProgramCacheKey = () => 'grass' + ring; return m;
}
// 주인공을 따라다니는 촘촘한 풀밭. 땅 색이 초록인 곳에만 땅과 같은 색으로 심는다
export function buildLawn(scene, mobile, height, paint, free) {
  const CELL = 4, FAR = mobile ? 13 : 25, PER = mobile ? 26 : 52, span = Math.ceil(FAR / CELL), SLOTS = Math.ceil(Math.PI * (span + 0.8) ** 2), n = SLOTS * PER;
  const m = new THREE.InstancedMesh(bladeGeo(mobile ? 4 : 5), grassMat(FAR), n), o = new THREE.Object3D(), c = new THREE.Color(), used = new Map(), spare = Array.from({ length: SLOTS }, (_, i) => i); let at = '', queue = [];
  m.setColorAt(0, c); m.instanceMatrix.array.fill(0); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; m.receiveShadow = true; scene.add(m);
  const live = new Uint16Array(SLOTS); let planted = 0; // 심은 풀이 하나도 없으면 그리지 않는다
  const fill = (slot, i, j) => {
    planted -= live[slot]; live[slot] = 0; const R = rng(i * 7349 + j * 9151 + 17);
    for (let k = 0; k < PER; k++) {
      const x = (i + R()) * CELL, z = (j + R()) * CELL, s = 0.62 + R() * 0.62, r = R() * 6.283, q = R(), id = slot * PER + k; let g = 0; if (free(x, z)) { paint(c, x, z); g = (c.g - Math.max(c.r * 1.05, c.b)) * 14; }
      if (g > q) { live[slot]++; o.position.set(x, height(x, z) - 0.03, z); o.rotation.y = r; o.scale.set(s * 1.25, s * (0.7 + Math.min(1, g) * 0.35), s * 1.25); o.updateMatrix(); m.setMatrixAt(id, o.matrix); m.setColorAt(id, c.multiplyScalar(0.92 + R() * 0.3)); } else m.instanceMatrix.array.fill(0, id * 16, id * 16 + 16);
    }
    planted += live[slot]; m.count = planted ? n : 0; m.instanceMatrix.addUpdateRange(slot * PER * 16, PER * 16); m.instanceColor.addUpdateRange(slot * PER * 3, PER * 3); m.instanceMatrix.needsUpdate = m.instanceColor.needsUpdate = true;
  };
  return { mesh: m, update(pos) {
    const ci = Math.floor(pos.x / CELL), cj = Math.floor(pos.z / CELL), k = ci + ',' + cj, far = (i, j) => Math.hypot(i - ci, j - cj);
    if (k !== at) { at = k; for (const [q, u] of used) if (far(u.i, u.j) > span) { used.delete(q); spare.push(u.slot); } queue = []; for (let i = ci - span; i <= ci + span; i++) for (let j = cj - span; j <= cj + span; j++) if (far(i, j) <= span && !used.has(i + ',' + j)) queue.push([i, j]); queue.sort((a, b) => far(...b) - far(...a)); }
    if (!queue.length) return; m.instanceMatrix.clearUpdateRanges(); m.instanceColor.clearUpdateRanges(); // 멀리서 순간 이동했을 때만 한꺼번에 심는다
    for (let b = queue.length > SLOTS * 0.6 ? 999 : 5; b > 0 && queue.length && spare.length; b--) { const [i, j] = queue.pop(), slot = spare.pop(); used.set(i + ',' + j, { slot, i, j }); fill(slot, i, j); }
  } };
}
export const flowerGeo = () => { const P = [], N = [], C = [], tri = (a, b, c, k) => { for (const q of [a, b, c]) { P.push(...q); N.push(0, 1, 0); C.push(...k); } }; for (let i = 0; i < 5; i++) { const a = i * 1.257, p = (r, w, y) => [Math.cos(a + w) * r, y, Math.sin(a + w) * r]; tri([0, 0.41, 0], p(0.1, -0.42, 0.45), p(0.15, 0, 0.44), [0.95, 0.95, 0.95]); tri([0, 0.41, 0], p(0.15, 0, 0.44), p(0.1, 0.42, 0.45), [1.1, 1.1, 1.1]); tri([0, 0.46, 0], p(0.035, 0, 0.45), p(0.035, 1.257, 0.45), [1.3, 0.95, 0.3]); } tri([-0.012, 0, 0], [0.012, 0, 0], [0, 0.42, 0], [0.3, 0.45, 0.2]); return make(P, N, C); };

// 고사리: 활처럼 휜 줄기 아홉 갈래에 잎을 마주 붙인다
export function fernGeo() {
  const P = [], N = [], C = []; for (let i = 0; i < 9; i++) {
    const a = i * 0.698 + (i % 3) * 0.12, c = Math.cos(a), s = Math.sin(a), len = 0.72 + (i % 3) * 0.12, at = (k, w) => [c * k * len - s * w, Math.sin(k * 2.2) * 0.5, s * k * len + c * w];
    for (let j = 0; j < 7; j++) { const k = 0.08 + j * 0.13, w = 0.19 * Math.sin(((j + 1.2) / 8) * 3.1), q = 0.65 + k * 0.75; for (const g of [-1, 1]) { P.push(...at(k, 0), ...at(k + 0.13, 0), ...at(k + 0.15, g * w)); for (const v of [q, q * 1.1, q * 1.3]) { N.push(c * 0.2, 1, s * 0.2); C.push(v * 0.95, v, v * 0.85); } } }
  }
  return make(P, N, C);
}
export const leafGeo = () => make([-0.08, 0.05, 0, 0.08, 0.05, 0, 0, 0.09, -0.15, -0.08, 0.05, 0, 0, 0.08, 0.17, 0.08, 0.05, 0], Array(6).fill([0, 1, 0]).flat(), Array(18).fill(1));

// ── 나무 ── 꼭짓점 색으로 안쪽은 어둡게, 끝은 밝게 칠한다
export function pineGeo(mobile, snow) {
  const R = rng(12), P = [], N = [], C = [], n = mobile ? 7 : 10, L = mobile ? 4 : 5;
  for (let l = 0; l < L; l++) {
    const k = l / (L - 1), r = 1.95 - 1.25 * k, y = 1.15 + 3.5 * k, h = 2.1 - 0.5 * k, off = l * 0.8, ring = Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * 6.283 + off, q = i % 2 ? 0.76 : 1 + R() * 0.12; return [Math.cos(a) * r * q, y - (i % 2 ? -0.16 : 0.12 + R() * 0.1), Math.sin(a) * r * q]; });
    const lo = 0.62 + 0.3 * k, hi = 0.92 + 0.42 * k, put = (p, c) => { const d = Math.hypot(p[0], p[2]) || 1; P.push(...p); N.push((p[0] / d) * 0.72, 0.7, (p[2] / d) * 0.72); C.push(...c); }, dark = snow ? [0.05, 0.13, 0.13].map((q) => q * (1 + k)) : [lo * 0.7, lo * 0.82, lo * 0.86], top = snow ? [0.86, 0.92, 1] : [hi * 1.05, hi, hi * 0.8], mid = snow ? [0.72, 0.82, 0.92] : [hi * 0.82, hi * 0.86, hi * 0.8];
    for (let i = 0; i < n * 2; i++) {
      const a = ring[i], b = ring[(i + 1) % (n * 2)], m = (p) => [p[0] * 0.62, y + h * 0.3, p[2] * 0.62], ma = m(a), mb = m(b), ap = [0, y + h, 0];
      put(ap, top); put(mb, mid); put(ma, mid); put(ma, mid); put(mb, mid); put(b, dark); put(ma, mid); put(b, dark); put(a, dark);
    }
    if (!mobile) for (let i = 0; i < n * 2; i++) for (const p of [ring[i], ring[(i + 1) % (n * 2)], [0, y + 0.3, 0]]) { P.push(...p); N.push(0, 0.2, 0); C.push(...dark.map((q) => q * 0.75)); }
  }
  return make(P, N, C);
}
export function oakGeo(mobile) {
  const R = rng(5), list = [[1.45, 0, 4.15, 0], [1.05, 1.15, 3.4, 0.35], [1.0, -1.05, 3.5, -0.45], [0.95, 0.15, 3.3, 1.1], [0.9, 0.1, 3.45, -1.15], [0.95, 0.35, 5.1, -0.1]].slice(0, mobile ? 5 : 6), mid = new THREE.Vector3(0, 3.5, 0), p = new THREE.Vector3(), q = new THREE.Vector3(), P = [], N = [], C = [];
  for (const [r, x, y, z] of list) {
    const g = new THREE.IcosahedronGeometry(1, 1), a = g.attributes.position, bump = new Map(), t = R() * 6;
    for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i); const k = p.toArray().map((v) => v.toFixed(2)).join(); if (!bump.has(k)) bump.set(k, 0.88 + R() * 0.26); const up = p.y; p.applyAxisAngle(THREE.Object3D.DEFAULT_UP, t).multiplyScalar(r * bump.get(k)); p.y *= 0.86; p.x += x; p.y += y; p.z += z; q.copy(p).sub(mid).normalize(); const b = 0.5 + 0.34 * Math.max(0, up * 0.5 + 0.5) + 0.32 * Math.min(1, Math.max(0, (p.y - 2.4) / 3.4)); P.push(...p.toArray()); q.y += 0.25 + up * 0.55; q.normalize(); N.push(...q.toArray()); C.push(b * (0.95 + up * 0.12), b, b * (0.92 - up * 0.14)); }
  }
  return make(P, N, C);
}
// 잎사귀 얼룩: 덩어리로 보이지 않게 잎 크기의 명암을 얹는다. seeThrough 재질에 덧붙인다
export function leafy(mat) {
  const old = mat.onBeforeCompile, key = mat.customProgramCacheKey();
  mat.onBeforeCompile = (s) => { old(s); s.uniforms.uNoise = U.uNoise; s.vertexShader = 'varying vec3 vLeaf;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLeaf = position + instanceMatrix[3].xyz;'); s.fragmentShader = 'varying vec3 vLeaf; uniform sampler2D uNoise;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float lf = texture2D(uNoise, vec2(vLeaf.x + vLeaf.z * 0.6, vLeaf.y + vLeaf.z * 0.5) * 0.21).g; diffuseColor.rgb *= 0.72 + 0.56 * smoothstep(0.25, 0.75, lf);'); };
  mat.customProgramCacheKey = () => key + 'leaf'; return mat;
}
// 바위: 위쪽은 이끼·눈 색으로 물든다
export function rockGeo(top = [0.62, 0.8, 0.42], k = 0.7) {
  const g = new THREE.IcosahedronGeometry(1, 1), a = g.attributes.position, R = rng(44), bump = new Map(), p = new THREE.Vector3(), C = [];
  for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i); const q = p.toArray().map((v) => v.toFixed(2)).join(); if (!bump.has(q)) bump.set(q, 0.82 + R() * 0.32); p.multiplyScalar(bump.get(q)); p.y *= 0.82; a.setXYZ(i, p.x, p.y, p.z); }
  g.computeVertexNormals(); const n = g.attributes.normal; for (let i = 0; i < a.count; i++) { const u = Math.max(0, Math.min(1, (n.getY(i) - 0.35) * 2.2)) * k, b = 0.78 + 0.3 * Math.max(0, a.getY(i) * 0.5 + 0.5); for (let j = 0; j < 3; j++) C.push(b * (1 - u) + top[j] * u * 1.3); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.deleteAttribute('uv'); return g;
}

// ── 물·용암 ── aDepth 는 물의 깊이(0이면 물가). kind: water | lava
export function liquidMat(kind) {
  const lava = kind === 'lava', s = SUN.clone().normalize();
  return new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: U.uTime, uNoise: U.uNoise, uHor: U.uHor, uTop: U.uTop, uSunC: U.uSunC }, fog: true, transparent: !lava, depthWrite: lava,
    vertexShader: '#include <fog_pars_vertex>\nattribute float aDepth; varying float vD; varying vec3 vP; void main() { vD = aDepth; vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
    fragmentShader: `#include <fog_pars_fragment>
      varying float vD; varying vec3 vP; uniform float uTime; uniform sampler2D uNoise; uniform vec3 uHor, uTop, uSunC; void main() { vec2 p = vP.xz; ${lava ? `
      vec2 w = vec2(texture2D(uNoise, p * 0.02 + uTime * 0.004).r, texture2D(uNoise, p * 0.02 - uTime * 0.003 + 0.4).r) * 0.35; float a = texture2D(uNoise, p * 0.035 + w + vec2(uTime * 0.012, 0.0)).b, b = texture2D(uNoise, p * 0.05 - w - vec2(uTime * 0.008, 0.0)).r;
      float heat = smoothstep(0.5, 0.02, a) * 0.9 + smoothstep(0.35, 0.85, b) * 0.75 + (1.0 - smoothstep(0.0, 0.5, vD)) * 0.7; vec3 c = mix(vec3(0.16, 0.025, 0.012), vec3(1.5, 0.24, 0.03), smoothstep(0.1, 0.7, heat)); c = mix(c, vec3(2.9, 1.35, 0.28), smoothstep(0.75, 1.35, heat)); gl_FragColor = vec4(c, 1.0);` : `
      vec2 a = texture2D(uNoise, p * 0.055 + vec2(uTime * 0.018, uTime * 0.007)).rg - 0.5, b = texture2D(uNoise, p * 0.13 - vec2(uTime * 0.021, -uTime * 0.012)).gr - 0.5; vec3 n = normalize(vec3((a.x + b.x) * 0.2, 1.0, (a.y + b.y) * 0.2)), v = normalize(cameraPosition - vP), r = reflect(-v, n);
      float d = clamp(vD, 0.0, 1.4), f = 0.05 + 0.95 * pow(1.0 - max(0.0, dot(n, v)), 4.0); vec3 deep = mix(vec3(0.13, 0.47, 0.46), vec3(0.02, 0.15, 0.24), smoothstep(0.05, 1.2, d)) * (0.55 + uSunC * 0.55), sky = mix(sunHaze(uHor, r), uTop, smoothstep(0.0, 0.7, r.y)); vec3 c = mix(deep, sky * vec3(0.72, 0.86, 0.95), min(0.6, f));
      c += uSunC * pow(max(0.0, dot(r, ${`vec3(${s.x.toFixed(4)}, ${s.y.toFixed(4)}, ${s.z.toFixed(4)})`})), 260.0) * 3.5; c += (0.08 + 0.1 * uSunC) * smoothstep(0.16, 0.03, texture2D(uNoise, p * 0.06 + a * 0.12 + uTime * 0.006).b) * (1.0 - f);
      float e = d + (texture2D(uNoise, p * 0.12 + uTime * 0.01).g - 0.5) * 0.3, foam = 1.0 - smoothstep(0.1, 0.17, e), line = smoothstep(0.05, 0.0, abs(e - 0.36 - 0.1 * sin(uTime * 0.9 + p.x * 0.2))) * 0.55; foam = max(foam, line); foam = max(foam, step(5.0, vD) * smoothstep(0.42, 0.62, texture2D(uNoise, vec2(p.x * 0.16 + uTime * sign(p.x) * -0.22, p.y * 0.35)).g));
      c = mix(c, (uHor * 0.5 + uSunC * 0.5), foam * 0.8); gl_FragColor = vec4(c, max(foam * 0.9, mix(0.55, 0.93, smoothstep(0.0, 0.7, d)) + f * 0.2) * smoothstep(-0.02, 0.06, vD));`}
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
}
export const depths = (g, f) => { const a = g.attributes.position, d = new Float32Array(a.count); for (let i = 0; i < a.count; i++) d[i] = f(a.getX(i), a.getZ(i)); g.setAttribute('aDepth', new THREE.BufferAttribute(d, 1)); return g; };
// 얼음: 갈라진 금과 서리 얼룩
export function iceMat() {
  const m = new THREE.MeshStandardMaterial({ color: 0x8ccbe6, roughness: 0.22, metalness: 0.1 });
  m.onBeforeCompile = (s) => { s.uniforms.uNoise = U.uNoise; s.vertexShader = 'varying vec3 vWP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = (modelMatrix * vec4(position, 1.0)).xyz;'); s.fragmentShader = 'uniform sampler2D uNoise; varying vec3 vWP;\n' + s.fragmentShader.replace('#include <color_fragment>', 'float q = texture2D(uNoise, vWP.xz * 0.05).r, k = texture2D(uNoise, vWP.xz * 0.028 + q * 0.03).b, j = texture2D(uNoise, vWP.xz * 0.07 + 0.4).b; diffuseColor.rgb *= 0.55 + 0.6 * q; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.95, 1.0), max(smoothstep(0.05, 0.0, k) * 0.8, smoothstep(0.035, 0.0, j) * 0.4) + smoothstep(0.62, 0.95, q) * 0.45);'); };
  m.customProgramCacheKey = () => 'ice'; return m;
}
export { mergeGeometries };
