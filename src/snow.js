// 서리 고개: 얼어붙은 호수와 늑대 숲, 수정 벌판을 지나 얼음 궁정에 이르는 설원
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, tinted, at, vmat, std, seeThrough, flame } from './geo.js';
import { cart, prop, size } from './props.js';
import { rng, smooth, lerp } from './util.js';
import { SNOW as S, SEALS, SNOW_CAMPS, REGION, WEST, GATES, CHESTS, WAYPOINTS, CLEAR } from './data.js';
import { buildTerrain, roadNet, drawMap, Grid } from './terrain.js';
import { cut, passRoad, passDist } from './pass.js';
const camp = S.camp, ar = S.arena, LAKE = S.lake, HX = (REGION.far - REGION.near) / 2, D = (x, z, o) => Math.hypot(x - o.x, z - o.z);
const edge = (x, z) => Math.max(Math.abs(x - S.x) - HX + 1, z - REGION.south + 1, REGION.north + 1 - z);
const L = (l) => l.map(([x, z]) => [x + S.x, z]);
export const SNOW_ROADS = [[...passRoad(GATES.west), ...L([[84, 9], [62, 10], [40, 2], [18, -16], [12, -40], [18, -66], [4, -88], [-6, -112], [4, -136], [0, -166]])],
  L([[40, 2], [18, 22], [10, 34], [-20, 42], [-58, 40]]), L([[-46, 41], [-52, 14], [-60, -6]]), L([[18, -66], [40, -74], [58, -76]]), L([[-6, -112], [-30, -118], [-54, -122]]), L([[4, -136], [30, -140], [52, -138]])];
const road = roadNet(SNOW_ROADS), flat = new Grid([{ ...camp, a: 11, b: 22 }, { ...ar, a: 20, b: 30 }, { ...LAKE, a: LAKE.r, b: LAKE.r + 8 }, { ...S.tower, a: 7, b: 14 }, ...SEALS.map((q) => ({ x: q.x, z: q.z, a: 4, b: 10 }))].map((q) => ({ ...q, r: q.b })));
export const snowRoad = road;
const HILLS = [{ x: -78, z: -36, r: 24, h: 8 }, { x: 80, z: -52, r: 24, h: 9 }, { x: -28, z: -78, r: 20, h: 6 }, { x: 50, z: -108, r: 18, h: 5 }, { x: 40, z: 48, r: 18, h: 5 }, { x: -80, z: -150, r: 22, h: 8 }, { x: 50, z: -204, r: 20, h: 6 }].map((q) => ({ ...q, x: q.x + S.x }));
export function snowHeight(x, z) {
  const u = x - S.x - 400; let h = 2.1 * Math.sin(u * 0.055) * Math.cos(z * 0.05 + 1) + 0.8 * Math.sin(u * 0.15 + z * 0.1) + 1 + 2.6 * Math.max(0, Math.sin(u * 0.03 + 1) * Math.cos(z * 0.034));
  const rd = road(x, z); h *= lerp(0.25, 1, smooth(3, 13, rd)); for (const q of HILLS) { const d = D(x, z, q); if (d < q.r) h += q.h * smooth(q.r, q.r * 0.2, d) * smooth(3, 11, rd); } for (const q of flat.near(x, z)) h *= smooth(q.a, q.b, D(x, z, q));
  const e = edge(x, z); if (e > -4) h += smooth(-4, 24, e) * 25 * (0.75 + 0.25 * Math.sin(u * 0.17) * Math.cos(z * 0.21)) * cut(x, z); return h;
}
const t = new THREE.Color();
export function snowPaint(c, x, z) {
  c.set(0xdfe8f0).lerp(t.set(0xb9cde0), 0.5 + 0.5 * Math.sin((x - S.x - 400) * 0.11) * Math.cos(z * 0.09)); c.lerp(t.set(0x9fb6c4), (1 - smooth(18, 34, D(x, z, S.wood))) * 0.55); c.lerp(t.set(0xa9c6ea), (1 - smooth(12, 26, D(x, z, S.crystal))) * 0.7);
  c.lerp(t.set(0xa89f98), (1 - smooth(1.5, 2.9, road(x, z) + Math.sin(z * 1.3 + x * 0.7) * 0.3)) * 0.75); c.lerp(t.set(0x9b8f86), (1 - smooth(6, 8.5, D(x, z, camp))) * 0.8); c.lerp(t.set(0x7f97b8), 1 - smooth(15, 18, D(x, z, ar)));
  c.lerp(t.set(0x8a94a8), smooth(8, 18, edge(x, z)) * 0.7 * smooth(2.5, 5, passDist(x, z)));
}
export function buildSnow(root, circles, boxes, instances, height, paint) {
  const g = new THREE.Group(), R = rng(404), anim = []; g.visible = false; root.add(g);
  buildTerrain(g, REGION.mesh(-1), height, (c, x, z) => { paint(c, x, z); c.multiplyScalar(0.95 + R() * 0.08); });
  const ice = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9fd4ee, roughness: 0.12, metalness: 0.15 })); ice.position.set(LAKE.x, 0.06, LAKE.z); ice.receiveShadow = true; g.add(ice);
  const P = [], cx = camp.x, cz = camp.z, solid = (x, z, hx, hz, ry, h) => boxes.push({ x, z, hx, hz, c: Math.cos(ry), s: Math.sin(ry), h });
  // 야영지: 천막 · 마차 · 모닥불
  for (const [x, z, r, k] of [[-6, 3, 0.9, 0xb8483a], [6.5, 3.5, -0.8, 0x4f6f8f], [-1, 8.5, 0, 0xc9a35a]]) { const s = new THREE.Shape(); s.moveTo(-1.9, 0); s.lineTo(1.9, 0); s.lineTo(0, 2.5); s.closePath(); const e = tinted(new THREE.ExtrudeGeometry(s, { depth: 3.6, bevelEnabled: false }), k); e.translate(0, 0, -1.8); P.push(at(e, cx + x, 0, cz + z, 0, r + Math.PI, 0)); const d = new THREE.Shape(); d.moveTo(-0.7, 0); d.lineTo(0.7, 0); d.lineTo(0, 1.8); d.closePath(); const q = tinted(new THREE.ShapeGeometry(d), 0x2b2430); q.translate(0, 0, 1.84); P.push(at(q, cx + x, 0, cz + z, 0, r + Math.PI, 0)); circles.push({ x: cx + x, z: cz + z, r: 2 }); }
  for (let i = 0; i < 9; i++) P.push(at(tinted(new THREE.DodecahedronGeometry(0.24, 0), 0x7d8794), cx + Math.cos(i * 0.7) * 0.95, 0.1, cz + Math.sin(i * 0.7) * 0.95)); for (let i = 0; i < 5; i++) P.push(cyl(0.12, 0.14, 1.3, 6, 0x5b3d27, cx, 0.2, cz, 1.35, i * 1.26, 0)); circles.push({ x: cx, z: cz, r: 0.9 });
  P.push(...cart(cx + 7.5, cz - 4)); circles.push({ x: S.cart.x, z: S.cart.z, r: 1.5 });
  // 여왕의 얼음 궁정
  const I = 0x9fd8f5, DEEP = 0x6f8fb8; P.push(cyl(9, 9.5, 0.14, 24, 0x8fb2d6, ar.x, 0.02, ar.z), cyl(5.2, 5.2, 0.18, 24, 0xb5d8f0, ar.x, 0.02, ar.z));
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + 0.12, x = ar.x + Math.sin(a) * 18, z = ar.z + Math.cos(a) * 18; if (Math.abs(x - ar.x) < 4 && z > ar.z) continue; const h = 3 + R() * 5.5; P.push(at(tinted(new THREE.ConeGeometry(0.9 + R() * 0.5, h, 5), i % 3 ? I : DEEP), x, h / 2 - 0.2, z, (R() - 0.5) * 0.35, R() * 3, (R() - 0.5) * 0.35)); circles.push({ x, z, r: 1.15 }); }
  P.push(box(5.4, 0.5, 3.4, DEEP, ar.x, 0.25, ar.z - 14.6), box(2.4, 1.1, 1.7, I, ar.x, 1, ar.z - 14.8)); for (let i = -3; i <= 3; i++) P.push(at(tinted(new THREE.ConeGeometry(0.42, 6.4 - Math.abs(i) * 1.1, 4), i % 2 ? DEEP : I), ar.x + i * 0.55, 3 - Math.abs(i) * 0.4, ar.z - 15.9, 0, 0, -i * 0.13)); boxes.push({ x: ar.x, z: ar.z - 16, hx: 3.4, hz: 3, c: 1, s: 0, h: 4 });
  // 눈 덮인 망루: 무너진 성벽이 둘러싼 옛 초소
  { const { x, z } = S.tower, q = size('tower'); P.push(prop('tower', x, -0.2, z - 3, 0.9)); solid(x, z - 3, q.x / 2 - 0.35, q.z / 2 - 0.45, 0.9, q.y - 1); for (let i = 0; i < 9; i++) { const a = i * 0.7, u = x + Math.sin(a) * 9.5, w = z + Math.cos(a) * 9.5; if (road(u, w) < 3 || i % 4 === 3) continue; const h = 1.2 + (i % 3) * 0.7, y = snowHeight(u, w); P.push(box(3.4, h, 0.8, 0x7d8794, u, y + h / 2 - 0.2, w, 0, a, 0), box(3.5, 0.25, 0.95, 0xeef5fa, u, y + h - 0.15, w, 0, a, 0)); solid(u, w, 1.7, 0.4, a, y + h); } }
  // 길 위의 얼음 아치
  for (const [px, pz, ry] of [[15, -54, 0.2], [2, -127, 0.6]]) { const x = S.x + px, z = pz, c = Math.cos(ry), s = Math.sin(ry), y = snowHeight(x, z); for (const k of [-1, 1]) { P.push(at(tinted(new THREE.ConeGeometry(1.3, 9, 5), 0x9fd8f5), x + k * 4.6 * c, y + 3.8, z - k * 4.6 * s, 0, ry, k * 0.34), at(tinted(new THREE.ConeGeometry(0.8, 4, 5), 0x6f8fb8), x + k * 6 * c, y + 1.5, z - k * 6 * s, 0, ry, -k * 0.2)); circles.push({ x: x + k * 5 * c, z: z - k * 5 * s, r: 1.4 }); } P.push(at(tinted(new THREE.OctahedronGeometry(0.9), 0xd5f0ff), x, y + 7.8, z)); }
  const m = new THREE.Mesh(mergeGeometries(P), vmat()); m.castShadow = m.receiveShadow = true; g.add(m);
  flame(g, anim, cx, 0.1, cz, 1.1, 0xff8a2b, 22); for (const x of [-10, 10]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.35, 1.2, 7), std(0x4a5f80)); b.position.set(ar.x + x, 0.6, ar.z + 2); g.add(b); circles.push({ x: ar.x + x, z: ar.z + 2, r: 0.6 }); flame(g, anim, ar.x + x, 1.2, ar.z + 2, 1, 0x6fd0ff, 26); }
  // 숲 · 바위 · 얼음 결정
  const keep = new Grid([...CLEAR, { ...camp, r: 14 }, { ...ar, r: 21 }, { ...LAKE, r: LAKE.r + 1 }, { ...S.tower, r: 13 }, ...[...SEALS, ...SNOW_CAMPS].map((q) => ({ x: q.x, z: q.z, r: 6 })), ...CHESTS.map((q) => ({ x: q.x, z: q.z, r: 3 })), ...WAYPOINTS.filter((w) => w.reg === 'snow').flatMap((w) => [{ x: w.x, z: w.z, r: 4 }, { x: w.at.x, z: w.at.z + 7, r: 8 }])]);
  const pines = [], rocks = [], crys = [], free = (x, z, k) => road(x, z) > 3.4 + k && passDist(x, z) > 8 && !keep.near(x, z).some((q) => D(x, z, q) < q.r + k), spread = (k) => [S.x + (R() - 0.5) * (HX * 2 + k), (REGION.north + REGION.south) / 2 + (R() - 0.5) * (REGION.south - REGION.north + k)];
  for (let i = 0; i < 4200; i++) { const [x, z] = spread(22); if (!free(x, z, 1) || R() > (edge(x, z) > -7 ? 0.65 : D(x, z, S.wood) < 28 ? 0.75 : D(x, z, S.crystal) < 20 ? 0.02 : 0.12)) continue; const s = 0.85 + R() * 0.75; pines.push({ x, z, s, ry: R() * 6, y: snowHeight(x, z) - 0.08 }); circles.push({ x, z, r: 0.45 * s }); }
  for (let i = 0; i < 430; i++) { const [x, z] = spread(0); if (!free(x, z, 0)) continue; const s = 0.4 + R() * R() * 1.5; if (R() < 0.7) rocks.push({ x, z, s, rx: R(), ry: R() * 6, y: snowHeight(x, z) }); else crys.push({ x, z, s: s * 0.8, ry: R() * 6, rz: (R() - 0.5) * 0.4, y: snowHeight(x, z) + s * 0.5 }); if (s > 0.6) circles.push({ x, z, r: s * 0.9 }); }
  for (let i = 0; i < 90; i++) { const a = R() * 6.28, d = 4 + R() * 18, x = S.crystal.x + Math.sin(a) * d, z = S.crystal.z + Math.cos(a) * d; if (!free(x, z, 0.4)) continue; const s = 0.6 + R() * R() * 2.6; crys.push({ x, z, s, ry: R() * 6, rz: (R() - 0.5) * 0.5, y: snowHeight(x, z) + s * 0.5 }); circles.push({ x, z, r: s * 0.55 }); }
  const wood = seeThrough(vmat(), 0); instances(g, cyl(0.2, 0.34, 2, 6, 0x5f4a3a, 0, 1, 0), wood, pines);
  const layers = []; [[1.9, 2.3, 2.3], [1.5, 2.1, 3.6], [1.05, 1.9, 4.8]].forEach(([r, h, y], i) => layers.push(at(tinted(new THREE.ConeGeometry(r, h, 7), 0x3f6f6a), 0, y, 0, 0, i, 0), at(tinted(new THREE.ConeGeometry(r * 0.8, h * 0.72, 7), 0xeef5fa), 0, y + h * 0.19, 0, 0, i, 0))); instances(g, mergeGeometries(layers), wood, pines);
  instances(g, mergeGeometries([at(tinted(new THREE.DodecahedronGeometry(1, 0), 0x7d8794), 0, 0, 0), at(tinted(new THREE.DodecahedronGeometry(0.86, 0), 0xf0f6fb), 0, 0.32, 0)]), vmat(), rocks);
  instances(g, new THREE.OctahedronGeometry(0.8).scale(0.6, 1.7, 0.6), new THREE.MeshStandardMaterial({ color: 0xa5e2ff, emissive: 0x2a6f9a, emissiveIntensity: 0.5, roughness: 0.2, flatShading: true }), crys);
  drawMap({ x: S.x - HX - 15, z: REGION.north - 12, w: WEST - (S.x - HX - 15), d: REGION.south - REGION.north + 24, name: '서리 고개' }, height, paint, (x, z) => (D(x, z, LAKE) < LAKE.r ? 0x8cc8e6 : 0), pines, 'rgba(52,92,96,.6)');
  const n = 700, sp = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) sp[i] = R() * 40; const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const fall = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.13, transparent: true, opacity: 0.85, depthWrite: false })); fall.frustumCulled = false; g.add(fall);
  const mod = (v) => ((v % 40) + 40) % 40;
  // k: 눈보라의 세기(고갯길에서 0→1)
  return { group: g, anim, update(time, dt, pos, k) { for (const f of anim) f(time); fall.visible = k > 0.02; if (!fall.visible) return; fall.material.opacity = 0.85 * k; for (let i = 0; i < n; i++) { const k = i * 3; sp[k] += Math.sin(time + i) * dt * 0.7 - dt * 1.6; sp[k + 1] -= dt * (2.2 + (i % 5) * 0.4); sp[k] = pos.x - 20 + mod(sp[k] - pos.x + 20); sp[k + 1] = mod(sp[k + 1]); sp[k + 2] = pos.z - 20 + mod(sp[k + 2] - pos.z + 20); } sg.attributes.position.needsUpdate = true; } };
}
