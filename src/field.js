// 새벽 들판: 땅 모양, 길, 강과 다리, 이름 있는 장소(밀밭·바람 언덕·숲·불탄 마을·돌무리)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, smooth, lerp, clamp } from './util.js';
import { FIELD as F, VILLAGE, ARENA, CRYPT, LAKE, FARM, HILL, FOREST, OLDTOWN, STONES, CAMPS } from './data.js';
import { at, box, cyl, tinted, vmat, seeThrough } from './geo.js';
import { prop, size } from './props.js';
import { Grid, buildTerrain, addCell } from './terrain.js';

const D = (x, z, o) => Math.hypot(x - o.x, z - o.z);
export const edge = (x, z) => Math.max(Math.abs(x) - F.x + 1, z - F.south + 1, F.north + 1 - z); // 0보다 크면 들판을 두른 산

// ── 길 ── 마을에서 북쪽 폐허까지의 큰길과 갈림길
export const pathX = (z) => 24 * Math.sin(z * 0.033) * Math.sin(Math.PI * clamp((z + 187) / 219, 0, 1));
const main = []; for (let z = 46; z >= -188; z -= 4) main.push([pathX(z), z]);
export const ROADS = [main,
  [[pathX(8), 8], [24, 2], [48, -16], [64, -34], [68.9, -56], [63.1, -80], [68, -92], [74, -98]], // 동쪽 다리 → 납골당
  [[66, -88], [60, -112], [54, -134], [50, -150], [30, -162], [pathX(-166), -166]], // 불탄 마을
  [[50, -17], [62, -10], [70, -6]], // 바람 언덕
  [[pathX(4), 4], [-20, 16], [-40, 26], [-50, 34]], [[-50, 30], [-56, 4], [-50, -32], [pathX(-44), -44]], // 밀밭 · 호숫가
  [[pathX(-84), -84], [-38, -98], [-56, -112], [-62, -138], [-70, -168]], // 숲 → 돌무리
];
const segs = new Grid(ROADS.flatMap((l) => l.slice(1).map((b, i) => { const a = l[i], dx = b[0] - a[0], dz = b[1] - a[1], q = Math.hypot(dx, dz); return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, r: q / 2, ax: a[0], az: a[1], dx, dz, q: q * q }; })), 14);
export function roadDist(x, z) { let d = 14; for (const s of segs.near(x, z)) { const t = clamp(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.q, 0, 1); d = Math.min(d, Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t)); } return d; }

// ── 강과 다리 ── 얕아서 걸어 건널 수 있지만 느려진다
const LEVEL = -0.35;
export const riverZ = (x) => -62 + 8 * Math.sin(x * 0.045 + 1);
export const riverDist = (x, z) => Math.abs(z - riverZ(x)) * 0.96;
const cross = (road) => { let b = [0, 0, 1e9, 0]; for (let i = 1; i < road.length; i++) for (let k = 0; k <= 20; k++) { const [p, q] = [road[i - 1], road[i]], x = lerp(p[0], q[0], k / 20), z = lerp(p[1], q[1], k / 20), d = riverDist(x, z); if (d < b[2]) b = [x, z, d, Math.atan2(q[0] - p[0], q[1] - p[1])]; } return { x: b[0], z: b[1], s: Math.sin(b[3]), c: Math.cos(b[3]), ry: b[3] }; };
export const BRIDGES = [cross(ROADS[0]), cross(ROADS[1])]; const SPAN = 8.5, WIDE = 2.2;
const arch = (a) => 0.12 + 0.95 * (1 - (a / SPAN) ** 2);
function deck(x, z) { for (const b of BRIDGES) { const dx = x - b.x, dz = z - b.z, a = dx * b.s + dz * b.c; if (Math.abs(a) < SPAN && Math.abs(dx * b.c - dz * b.s) < WIDE) return arch(a); } return -9; }
const water = (x, z) => riverDist(x, z) < 5 || D(x, z, LAKE) < LAKE.r;
export const wet = (p) => water(p.x, p.z) && fieldHeight(p.x, p.z) < LEVEL - 0.15;

// ── 땅 높이 ──
const HILLS = [{ ...HILL, r: 32, h: 11 }, { x: -92, z: 2, r: 26, h: 8 }, { x: -32, z: -158, r: 22, h: 6 }, { x: 34, z: -112, r: 18, h: 4.5 }, { x: 98, z: -140, r: 24, h: 7 }, { x: -98, z: -140, r: 22, h: 6 }, { x: 44, z: 64, r: 22, h: 5 }];
export function groundHeight(x, z) {
  let h = 1.5 * Math.sin(x * 0.055 + 1) * Math.cos(z * 0.05) + 0.7 * Math.sin(x * 0.12 + z * 0.08) + 0.6 + 2.4 * Math.max(0, Math.sin(x * 0.034 + 2) * Math.cos(z * 0.029));
  h *= smooth(21, 34, D(x, z, VILLAGE)) * smooth(20, 31, D(x, z, ARENA)) * smooth(6, 14, D(x, z, CRYPT)) * smooth(18, 30, D(x, z, FARM)) * smooth(17, 28, D(x, z, OLDTOWN)) * smooth(11, 20, D(x, z, STONES));
  h *= lerp(0.25, 1, smooth(3, 13, roadDist(x, z)));
  for (const q of HILLS) { const d = D(x, z, q); if (d < q.r) h += q.h * smooth(q.r, q.r * 0.2, d); }
  const r = riverDist(x, z), p = D(x, z, LAKE); h = h * smooth(6, 17, r) * smooth(LAKE.r + 1, LAKE.r + 9, p) - Math.max(1.05 * smooth(5.2, 3.4, r), 1.4 * smooth(LAKE.r + 0.5, LAKE.r - 4, p));
  const e = edge(x, z); if (e > -4) h += smooth(-4, 26, e) * 17 * (0.8 + 0.2 * Math.sin(x * 0.2) * Math.cos(z * 0.23));
  return h;
}
export const fieldHeight = (x, z) => Math.max(groundHeight(x, z), deck(x, z));

// ── 땅 색 ── 지도 그림에도 같은 색을 쓴다
const t = new THREE.Color();
function paint(c, x, z) {
  c.set(0x6f9a45).lerp(t.set(0x8fae4e), 0.5 + 0.5 * Math.sin(x * 0.09) * Math.cos(z * 0.07));
  c.lerp(t.set(0x4f7a3c), (1 - smooth(22, 36, D(x, z, FOREST))) * 0.7);
  c.lerp(t.set(0x5a574f), smooth(-118, -172, z) * 0.85);
  c.lerp(t.set(0x6a5d50), (1 - smooth(12, 22, D(x, z, OLDTOWN))) * 0.7);
  if (Math.abs(x - FARM.x) < 13 && Math.abs(z - FARM.z) < 10) c.set(Math.floor(z - FARM.z + 40) % 3 ? 0xc9a94e : 0x9a7a45);
  for (const q of HILLS) c.lerp(t.set(0xa3a56a), (1 - smooth(q.r * 0.2, q.r * 0.7, D(x, z, q))) * 0.45);
  const dp = roadDist(x, z) + Math.sin(z * 1.3 + x * 0.7) * 0.4; c.lerp(t.set(z < -120 ? 0x77695a : 0xb39263), 1 - smooth(1.7, 2.9, dp));
  c.lerp(t.set(0xb39263), 1 - smooth(7, 9.5, D(x, z, VILLAGE) + Math.sin(x * 2) * 0.5));
  c.lerp(t.set(0x4a4550), 1 - smooth(15.5, 18, D(x, z, ARENA)));
  c.lerp(t.set(0xc2ac78), Math.max(1 - smooth(5, 7.2, riverDist(x, z)), 1 - smooth(LAKE.r, LAKE.r + 2.8, D(x, z, LAKE))));
  for (const k of CAMPS) c.lerp(t.set(0x85754f), (1 - smooth(2.5, 5, D(x, z, k))) * 0.8);
  c.lerp(t.set(0x77746c), smooth(9, 20, edge(x, z)));
}

export function buildField(scene, circles, boxes) {
  const R = rng(5), cz = (F.north + F.south) / 2;
  buildTerrain(scene, { x: 0, z: cz, w: F.x * 2 + 80, d: F.south - F.north + 80, nx: 174, nz: 238 }, groundHeight, (c, x, z) => { paint(c, x, z); c.multiplyScalar(0.93 + R() * 0.12); });
  // 물: 들판을 벗어나면 산비탈을 타고 내려오는 물줄기로 보인다
  const W = F.x * 2 + 80, N = 170, pos = [], col = [], foam = new THREE.Color(0xc4e6ee), deep = new THREE.Color(0x3d8fa8); const V = (i, s) => { const x = -W / 2 + (W * i) / N, z = riverZ(x), k = smooth(0, 14, Math.abs(x) - F.x); return [x, Math.max(LEVEL - 0.01, groundHeight(x, z) + 0.6 - k * 0.3), z + s * lerp(5.4, 2.4, k)]; };
  for (let i = 0; i < N; i++) { const a = V(i, -1), b = V(i, 1), c = V(i + 1, -1), d = V(i + 1, 1); if (D((a[0] + c[0]) / 2, (a[2] + b[2]) / 2, LAKE) > LAKE.r - 1.5) { pos.push(...a, ...b, ...c, ...b, ...d, ...c); t.copy(deep).lerp(foam, smooth(0, 14, Math.abs(a[0]) - F.x) * (i % 2 ? 0.85 : 0.6)); for (let k = 0; k < 6; k++) col.push(t.r, t.g, t.b); } }
  const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); rg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); rg.computeVertexNormals(); const rm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.82 });
  const wm = new THREE.MeshStandardMaterial({ color: 0x3d8fa8, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.82 }), lake = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r + 0.6, 48).rotateX(-Math.PI / 2), wm);
  lake.position.set(LAKE.x, LEVEL, LAKE.z); scene.add(lake, new THREE.Mesh(rg, rm)); circles.push({ x: LAKE.x, z: LAKE.z, r: LAKE.r - 1.5 });

  const put = (list, clear) => { const g = mergeGeometries(list); g.computeBoundingSphere(); const m = new THREE.Mesh(g, clear ? seeThrough(vmat(), 0) : vmat()); m.castShadow = m.receiveShadow = true; scene.add(m); addCell(m, scene); };
  const solid = (x, z, hx, hz, ry, h) => boxes.push({ x, z, hx, hz, c: Math.cos(ry), s: Math.sin(ry), h });
  // 다리
  for (const b of BRIDGES) {
    const p = [], W1 = 0x8a6742, W2 = 0x6b4a2e, P = (a, s) => [b.x + a * b.s + s * b.c, b.z + a * b.c - s * b.s];
    for (let i = 0; i < 17; i++) { const a = -SPAN + 0.5 + i, [x, z] = P(a, 0); p.push(box(WIDE * 2 + 0.3, 0.16, 0.94, i % 2 ? W1 : 0x7d5c3a, x, arch(a) - 0.08, z, 0, b.ry, 0)); }
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const a = -7 + i * 2, [x, z] = P(a, s * (WIDE + 0.05)); p.push(box(0.2, 1.9, 0.2, W2, x, arch(a), z, 0, b.ry, 0)); if (i < 7) { const [u, w] = P(a + 1, s * (WIDE + 0.05)); p.push(box(0.12, 0.14, 2.1, W1, u, arch(a + 1) + 0.8, w, Math.atan((arch(a) - arch(a + 2)) / 2), b.ry, 0)); } }
    for (const s of [-1, 1]) for (let a = -7; a <= 7; a += 0.8) { const [x, z] = P(a, s * (WIDE + 0.1)); circles.push({ x, z, r: 0.35 }); }
    put(p, true);
  }
  // 밀밭: 울타리 · 허수아비 · 농가 · 건초
  { const p = [], { x, z } = FARM, house = size('house1'), hx = x - 19, hz = z - 4;
    for (let i = -6; i <= 6; i++) for (const s of [-1, 1]) { if (s < 0 && Math.abs(i) < 2) continue; p.push(box(0.2, 1.1, 0.2, 0x6b4a2e, x + i * 2.2, 0.5, z + s * 11.5), box(2.2, 0.12, 0.08, 0x86603a, x + i * 2.2, 0.8, z + s * 11.5)); circles.push({ x: x + i * 2.2, z: z + s * 11.5, r: 0.5 }, { x: x + i * 2.2 + 1.1, z: z + s * 11.5, r: 0.5 }); }
    p.push(box(0.16, 2.4, 0.16, 0x6b4a2e, x + 2, 1.2, z), box(1.9, 0.14, 0.14, 0x6b4a2e, x + 2, 1.7, z), box(0.7, 0.8, 0.4, 0xa8483a, x + 2, 1.5, z), at(tinted(new THREE.DodecahedronGeometry(0.3, 0), 0xd8b878), x + 2, 2.3, z), cyl(0.05, 0.42, 0.4, 7, 0x8a6a3a, x + 2, 2.65, z)); circles.push({ x: x + 2, z, r: 0.4 });
    p.push(prop('house1', hx, groundHeight(hx, hz) - 0.1, hz, 1.4)); solid(hx, hz, house.x / 2 - 0.35, house.z / 2 - 0.45, 1.4, house.y);
    for (const [a, b, r] of [[-15, 6, 0.4], [-14, 7.6, 1.4], [15.5, -6, 0.2]]) { p.push(prop('hay', x + a, groundHeight(x + a, z + b), z + b, r)); circles.push({ x: x + a, z: z + b, r: 0.8 }); } put(p, true); }
  // 바람 언덕: 옛 망루와 선돌
  { const p = [], { x, z } = HILL, q = size('tower'), y = groundHeight(x + 3, z + 4); p.push(prop('tower', x + 3, y - 0.3, z + 4, -2.4)); solid(x + 3, z + 4, q.x / 2 - 0.35, q.z / 2 - 0.45, -2.4, y + q.y - 1);
    for (let i = 0; i < 5; i++) { const a = i * 0.7 + 2.6, u = x + Math.sin(a) * 9, w = z + Math.cos(a) * 9; p.push(box(0.9, 2.2 + (i % 3) * 0.7, 0.6, 0x8b887f, u, groundHeight(u, w) + 0.8, w, 0.08, a, 0.06)); circles.push({ x: u, z: w, r: 0.7 }); } put(p); }
  // 불탄 마을: 무너진 벽과 그을린 들보
  { const p = [], Q = rng(58), { x: ox, z: oz } = OLDTOWN, wall = [0x7d7568, 0x6a6258, 0x574f49];
    for (const [a, b, ry, w, d] of [[-11, -7, 0.2, 7, 6], [7, -11, -0.3, 8, 6], [13, 2, 1.4, 7, 6], [-13, 7, 1.7, 6, 6], [4, 12, 0.1, 8, 6]]) {
      const x = ox + a, z = oz + b, c = Math.cos(ry), s = Math.sin(ry), W2 = (u, v) => [x + u * c + v * s, z - u * s + v * c];
      for (const [u, v, len, turn] of [[0, -d / 2, w, 0], [-w / 2, 0, d, 1], [w / 2, 0, d, 1], [-w / 2 + 1.1, d / 2, 2.2, 0], [w / 2 - 0.8, d / 2, 1.6, 0]]) { const n = Math.max(1, Math.round(len / 1.5)); for (let i = 0; i < n; i++) { const k = (i + 0.5) / n - 0.5, [px, pz] = W2(u + (turn ? 0 : k * len), v + (turn ? k * len : 0)), h = 0.7 + Q() * 2.2; p.push(box(turn ? 0.45 : len / n + 0.05, h, turn ? len / n + 0.05 : 0.45, wall[Math.floor(Q() * 3)], px, h / 2 - 0.1, pz, 0, ry, 0)); } const [px, pz] = W2(u, v); solid(px, pz, turn ? 0.25 : len / 2, turn ? len / 2 : 0.25, ry, 1.6); }
      for (let i = 0; i < 3; i++) { const [px, pz] = W2((Q() - 0.5) * w * 0.6, (Q() - 0.5) * d * 0.5); p.push(cyl(0.13, 0.16, 3 + Q() * 2, 5, 0x2f2724, px, 0.6 + Q() * 0.7, pz, 1.1 + Q() * 0.4, Q() * 6, 0)); }
      for (const v of [-1, 1]) { const [px, pz] = W2((v * w) / 2, -d / 2); p.push(box(0.5, 3.2 + Q(), 0.5, 0x2f2724, px, 1.6, pz, 0, ry, 0)); }
    }
    p.push(prop('well', ox, 0, oz, 0.6)); circles.push({ x: ox, z: oz, r: 1.2 }); for (const [a, b] of [[2.6, 3], [-3.4, -2.6], [-6, 4]]) p.push(prop('skull', ox + a, groundHeight(ox + a, oz + b), oz + b, a, 1.2)); put(p, true); }
  // 고대 돌무리
  { const p = [], { x, z } = STONES; for (let i = 0; i < 11; i++) { const a = (i / 11) * 6.283, u = x + Math.sin(a) * 10, w = z + Math.cos(a) * 10; if (roadDist(u, w) < 2.6) continue; const h = 2.8 + (i % 4) * 0.7; p.push(box(1.5, h, 0.9, i % 2 ? 0x75737a : 0x65636d, u, groundHeight(u, w) + h / 2 - 0.3, w, 0.05, a, 0.04)); circles.push({ x: u, z: w, r: 0.95 }); if (i % 3 === 0) p.push(at(tinted(new THREE.OctahedronGeometry(0.22), 0x8fd8ff), u - Math.sin(a) * 0.5, h * 0.62, w - Math.cos(a) * 0.5)); }
    p.push(cyl(2.2, 2.5, 0.5, 9, 0x65636d, x, 0.1, z), cyl(1.4, 1.6, 0.5, 9, 0x7d7a86, x, 0.5, z)); circles.push({ x, z, r: 2.3 }); put(p); }
}

// ── 지도 그림 ── 실제 땅 색과 높이로 한 번만 그린다
export const MAP = { x: -F.x - 15, z: F.north - 12, w: F.x * 2 + 30, d: F.south - F.north + 24, img: null };
export function drawFieldMap(trees) {
  const k = 0.8, w = Math.round(MAP.w * k), d = Math.round(MAP.d * k), cv = document.createElement('canvas'), c = cv.getContext('2d'), im = c.createImageData(w, d), q = new THREE.Color(); cv.width = w; cv.height = d; let i = 0;
  for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) {
    const x = MAP.x + (a + 0.5) / k, z = MAP.z + (b + 0.5) / k, h = groundHeight(x, z); if (h < LEVEL && water(x, z)) q.set(0x4d96ad); else { paint(q, x, z); q.multiplyScalar(clamp(1 + (h - groundHeight(x + 2, z + 2)) * 0.22, 0.6, 1.4)); }
    const v = q.getHex(); im.data[i++] = v >> 16; im.data[i++] = (v >> 8) & 255; im.data[i++] = v & 255; im.data[i++] = 255;
  }
  c.putImageData(im, 0, 0); c.fillStyle = 'rgba(38,66,34,.55)'; for (const o of trees) { c.beginPath(); c.arc((o.x - MAP.x) * k, (o.z - MAP.z) * k, 1.3, 0, 7); c.fill(); }
  c.fillStyle = '#8a6742'; for (const b of BRIDGES) { c.save(); c.translate((b.x - MAP.x) * k, (b.z - MAP.z) * k); c.rotate(-b.ry); c.fillRect(-WIDE * k, -SPAN * k, WIDE * 2 * k, SPAN * 2 * k); c.restore(); }
  MAP.img = cv;
}
