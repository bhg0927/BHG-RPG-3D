// 잿불 협곡: 용암이 흐르는 화산 지대. 버려진 갱도와 용암 호수를 지나 분화구에 이른다
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, tinted, at, vmat, std, seeThrough, flame } from './geo.js';
import { prop, cart } from './props.js';
import { rng, smooth, lerp } from './util.js';
import { FIRE as F, VENTS, FIRE_CAMPS, REGION, EAST, GATES, CHESTS, WAYPOINTS, CLEAR } from './data.js';
import { buildTerrain, roadNet, drawMap, Grid } from './terrain.js';
import { cut, passRoad, passDist } from './pass.js';
const camp = F.camp, ar = F.arena, POOL = F.pool, PEAK = F.peak, HX = (REGION.far - REGION.near) / 2, D = (x, z, o) => Math.hypot(x - o.x, z - o.z);
const edge = (x, z) => Math.max(Math.abs(x - F.x) - HX + 1, z - REGION.south + 1, REGION.north + 1 - z);
const L = (l) => l.map(([x, z]) => [x + F.x, z]);
export const FIRE_ROADS = [[...passRoad(GATES.east), ...L([[-82, 34], [-60, 32], [-40, 24], [-14, 10], [-6, -16], [6, -46], [6, -78], [-4, -98], [-10, -122], [-2, -146], [0, -168]])],
  L([[-14, 10], [16, 16], [36, 14], [52, 13]]), L([[6, -46], [-22, -52], [-52, -56]]), L([[-10, -122], [18, -126], [52, -120]]), L([[-60, 32], [-66, 16], [-76, -8]]), L([[-10, -122], [-30, -138], [-46, -132], [-58, -130]]), L([[16, 16], [34, -14], [56, -34], [72, -56], [72, -84]])];
const road = roadNet(FIRE_ROADS);
export const fireRoad = road;
// 협곡을 가로지르는 용암 줄기. 길과 만나는 곳은 돌다리로 남긴다
const RIVERS = [[-22, 0.06, 3.5], [-94, 0.05, 2.2], [-142, 0.055, 4]], riverZ = ([o, k, p], x) => F.z + o + 6 * Math.sin((x - F.x) * k + p);
function lavaDepth(x, z) {
  const e = Math.abs(x - F.x) - HX; if (e > 2) return 0; let d = smooth(POOL.r, POOL.r - 2, D(x, z, POOL)), n = 0; for (const r of RIVERS) n = Math.max(n, smooth(4, 2.2, Math.abs(z - riverZ(r, x)))); if (n > 0) d = Math.max(d, n * smooth(2.8, 4.6, road(x, z)) * smooth(PEAK.r - 8, PEAK.r - 2, D(x, z, PEAK)) * smooth(2, -1, e)); return d;
}
export const lavaAt = (p) => lavaDepth(p.x, p.z) > 0.62;
const flat = new Grid([{ ...camp, a: 11, b: 22 }, { ...ar, a: 20, b: 30 }, { ...POOL, a: POOL.r, b: POOL.r + 7 }, { ...F.mine, a: 8, b: 16 }, ...VENTS.map((q) => ({ x: q.x, z: q.z, a: 4, b: 10 }))].map((q) => ({ ...q, r: q.b })));
export function fireHeight(x, z) {
  const u = x - F.x, v = z - F.z - 400; let h = 1.9 * Math.sin(u * 0.07 + 2) * Math.cos((z - F.z) * 0.06) + 0.9 * Math.sin(u * 0.17 + v * 0.11) + 1 + 3 * Math.max(0, Math.sin(u * 0.045) * Math.cos(z * 0.038 + 1));
  h *= lerp(0.2, 1, smooth(3, 12, road(x, z))); for (const q of flat.near(x, z)) h *= smooth(q.a, q.b, D(x, z, q)); for (const r of RIVERS) h *= smooth(3, 10, Math.abs(z - riverZ(r, x)));
  const p = D(x, z, PEAK); if (p < PEAK.r) h = h * smooth(8, PEAK.r, p) + PEAK.h * smooth(PEAK.r, 7, p) - 1.6 * smooth(6, 2, p); // 꼭대기가 우묵한 재의 봉우리
  h -= 1.2 * lavaDepth(x, z); const e = edge(x, z); if (e > -4) h += smooth(-4, 20, e) * 27 * (0.75 + 0.25 * Math.sin(u * 0.19) * Math.cos(v * 0.23)) * cut(x, z); return h;
}
const t = new THREE.Color();
export function firePaint(c, x, z) {
  c.set(0x5d4a48).lerp(t.set(0x463a40), 0.5 + 0.5 * Math.sin((x - F.x) * 0.13) * Math.cos((z - F.z - 400) * 0.1)); const p = D(x, z, PEAK); c.lerp(t.set(0x33292e), (1 - smooth(10, 28, p)) * 0.8);
  c.lerp(t.set(0x9a8272), 1 - smooth(1.6, 3, road(x, z) + Math.sin(z * 1.3 + x * 0.7) * 0.3)); c.lerp(t.set(0x8f7868), (1 - smooth(6, 9, D(x, z, camp))) * 0.8); c.lerp(t.set(0x3a2f38), 1 - smooth(15, 18, D(x, z, ar))); c.lerp(t.set(0xa8401c), (1 - smooth(3, 6, p)) * 0.5);
  c.lerp(t.set(0xc2481c), smooth(0.05, 0.7, lavaDepth(x, z)) * 0.85); c.lerp(t.set(0x59443f), smooth(4, 16, edge(x, z)) * 0.8 * smooth(2.5, 5, passDist(x, z)));
}
export function buildFire(root, circles, boxes, instances, height, paint) {
  const g = new THREE.Group(), R = rng(666), anim = [], c = new THREE.Color(); g.visible = false; root.add(g);
  buildTerrain(g, REGION.mesh(1), height, (c, x, z) => { paint(c, x, z); c.multiplyScalar(0.93 + R() * 0.12); });
  // 용암: 조각마다 밝기를 달리하고 천천히 일렁인다
  const Q = []; for (const r of RIVERS) { const q = new THREE.PlaneGeometry(HX * 2 + 8, 8, 130, 4).rotateX(-Math.PI / 2), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i) + F.x; a.setXYZ(i, x, 0, a.getZ(i) + riverZ(r, x)); } Q.push(q.toNonIndexed()); } Q.push(new THREE.RingGeometry(0.01, POOL.r, 30, 8).rotateX(-Math.PI / 2).translate(POOL.x, 0, POOL.z).toNonIndexed());
  const lg = mergeGeometries(Q), n = lg.attributes.position.count, lc = new Float32Array(n * 3); for (let i = 0; i < n; i += 3) { c.set(0xff6a1a).lerp(t.set(R() < 0.2 ? 0xffd060 : 0xd93a08), R() * 0.8); for (let k = 0; k < 3; k++) c.toArray(lc, (i + k) * 3); } lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
  const lm = new THREE.MeshBasicMaterial({ vertexColors: true }), lava = new THREE.Mesh(lg, lm); lava.position.y = -0.52; g.add(lava); anim.push((s) => { lm.color.setScalar(1 + Math.sin(s * 1.3) * 0.12); lava.position.y = -0.52 + Math.sin(s * 0.8) * 0.05; });
  const P = [], cx = camp.x, cz = camp.z;
  // 광부 야영지
  for (const [x, z, r, k] of [[-6, 3, 0.9, 0x8a5a3a], [6.5, 3.5, -0.8, 0x6a5f58]]) { const s = new THREE.Shape(); s.moveTo(-1.9, 0); s.lineTo(1.9, 0); s.lineTo(0, 2.5); s.closePath(); const e = tinted(new THREE.ExtrudeGeometry(s, { depth: 3.6, bevelEnabled: false }), k); e.translate(0, 0, -1.8); P.push(at(e, cx + x, 0, cz + z, 0, r + Math.PI, 0)); circles.push({ x: cx + x, z: cz + z, r: 2 }); }
  for (let i = 0; i < 9; i++) P.push(at(tinted(new THREE.DodecahedronGeometry(0.24, 0), 0x6d625f), cx + Math.cos(i * 0.7) * 0.95, 0.1, cz + Math.sin(i * 0.7) * 0.95)); circles.push({ x: cx, z: cz, r: 0.9 }); P.push(...cart(F.cart.x, F.cart.z)); circles.push({ x: F.cart.x, z: F.cart.z, r: 1.6 });
  for (const [x, z] of [[-3.4, 6], [-2.5, 6.6], [3.2, 6.4]]) { P.push(prop('vbarrel', cx + x, 0, cz + z, x)); circles.push({ x: cx + x, z: cz + z, r: 0.45 }); } P.push(prop('vcrate', cx + 4.4, 0, cz + 6.8, 0.5)); circles.push({ x: cx + 4.4, z: cz + 6.8, r: 0.6 });
  // 용의 둥지: 흑요석 송곳니가 둘러싼 분화구
  P.push(cyl(9, 9.5, 0.12, 24, 0x54434a, ar.x, 0.02, ar.z), cyl(5.2, 5.2, 0.15, 24, 0x7a3a28, ar.x, 0.02, ar.z), cyl(4.6, 4.6, 0.17, 24, 0x40333a, ar.x, 0.02, ar.z));
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 6.283 + 0.13, x = ar.x + Math.sin(a) * 18.4, z = ar.z + Math.cos(a) * 18.4; if (Math.abs(x - ar.x) < 6 && z > ar.z) continue; const h = 3.5 + R() * 6; P.push(at(tinted(new THREE.ConeGeometry(1 + R() * 0.6, h, 5), i % 3 ? 0x2b242e : 0x5a3430), x, h / 2 - 0.3, z, -Math.cos(a) * 0.3, R() * 3, Math.sin(a) * 0.3)); circles.push({ x, z, r: 1.2 }); }
  for (let i = 0; i < 12; i++) { const a = R() * 6.28, d = 11 + R() * 4; P.push(prop('skull', ar.x + Math.sin(a) * d, 0, ar.z + Math.cos(a) * d, R() * 6, 1.3)); }
  // 버려진 갱도: 산비탈의 입구와 버려진 짐
  { const { x, z } = F.mine, W = 0x5a3d28, K = 0x141014; P.push(box(2.4, 4.6, 6.4, 0x4a3d3c, x - 4.6, 2, z), box(0.4, 3.6, 3.6, K, x - 3.35, 1.7, z)); for (const s of [-1, 1]) P.push(box(0.5, 4, 0.5, W, x - 3, 2, z + s * 2.1)); P.push(box(0.6, 0.5, 5.4, W, x - 3, 4.1, z)); boxes.push({ x: x - 4.5, z, hx: 1.6, hz: 3.3, c: 1, s: 0, h: 4.6 });
    for (let i = 0; i < 7; i++) P.push(box(0.35, 0.1, 2, 0x4a3426, x - 2 + i * 1.1, 0.05, z)); for (const s of [-0.6, 0.6]) P.push(box(7.4, 0.1, 0.1, 0x6a6468, x + 1.3, 0.14, z + s)); P.push(prop('vcrate', x + 1, 0, z + 5, 0.5), prop('vcrate', x + 2.3, 0, z + 5.6, 1.2), prop('vbarrel', x - 0.4, 0, z - 5, 0)); circles.push({ x: x + 1, z: z + 5, r: 0.6 }, { x: x + 2.3, z: z + 5.6, r: 0.6 }, { x: x - 0.4, z: z - 5, r: 0.45 }); }
  const m = new THREE.Mesh(mergeGeometries(P), seeThrough(vmat(), 0)); m.castShadow = m.receiveShadow = true; g.add(m);
  flame(g, anim, cx, 0.1, cz, 1.1, 0xff8a2b, 22); for (const x of [-11, 11]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.35, 1.2, 7), std(0x3a2d30)); b.position.set(ar.x + x, 0.6, ar.z + 3); g.add(b); circles.push({ x: ar.x + x, z: ar.z + 3, r: 0.6 }); flame(g, anim, ar.x + x, 1.2, ar.z + 3, 1.2, 0xff6a20, 30); }
  // 주상절리 · 바위 · 불탄 나무 · 불꽃 수정
  const keep = new Grid([...CLEAR, { ...camp, r: 13 }, { ...ar, r: 22 }, { ...F.mine, r: 11 }, { ...PEAK, r: 9 }, ...[...VENTS, ...FIRE_CAMPS].map((q) => ({ x: q.x, z: q.z, r: 6 })), ...CHESTS.map((q) => ({ x: q.x, z: q.z, r: 3 })), ...WAYPOINTS.filter((w) => w.reg === 'fire').flatMap((w) => [{ x: w.x, z: w.z, r: 4 }, { x: w.at.x, z: w.at.z + 7, r: 8 }])]);
  const cols = [], rocks = [], dead = [], crys = [], free = (x, z, k) => road(x, z) > 3.6 + k && passDist(x, z) > 8 && lavaDepth(x, z) < 0.02 && !keep.near(x, z).some((q) => D(x, z, q) < q.r + k), spread = (k) => [F.x + (R() - 0.5) * (HX * 2 + k), (REGION.north + REGION.south) / 2 + (R() - 0.5) * (REGION.south - REGION.north + k)];
  for (let i = 0; i < 3300; i++) { const [x, z] = spread(18); if (!free(x, z, 1) || R() > (edge(x, z) > -7 ? 0.6 : D(x, z, F.pillars) < 20 ? 0.35 : 0.06)) continue; for (let k = 0; k < 4; k++) { const a = k * 1.6 + R(), px = x + Math.cos(a) * 0.75 * (k > 0), pz = z + Math.sin(a) * 0.75 * (k > 0); cols.push({ x: px, z: pz, y: fireHeight(px, pz) - 0.3, ry: 0.5, s: 1, sy: 1.2 + R() * (edge(x, z) > -7 || D(x, z, F.pillars) < 20 ? 5 : 2.6) }); } circles.push({ x, z, r: 1.35 }); }
  for (let i = 0; i < 1000; i++) { const [x, z] = spread(0); if (!free(x, z, 0.3)) continue; const s = 0.4 + R() * R() * 1.4, y = fireHeight(x, z), k = R(); if (k < 0.5) { rocks.push({ x, z, s, rx: R(), ry: R() * 6, y }); if (s > 0.6) circles.push({ x, z, r: s * 0.9 }); } else if (k < 0.72) { dead.push({ x, z, s: 0.8 + R() * 0.5, ry: R() * 6, y: y - 0.1 }); circles.push({ x, z, r: 0.4 }); } else crys.push({ x, z, s: 0.3 + s * 0.45, ry: R() * 6, rz: (R() - 0.5) * 0.5, y: y + 0.2 }); }
  for (let i = 0; i < 14; i++) { const a = i * 0.449, x = PEAK.x + Math.sin(a) * 6.5, z = PEAK.z + Math.cos(a) * 6.5; if (road(x, z) > 3) crys.push({ x, z, s: 0.7 + R() * 0.8, ry: R() * 6, rz: (R() - 0.5) * 0.5, y: fireHeight(x, z) + 0.3 }); }
  instances(g, new THREE.CylinderGeometry(0.62, 0.66, 1, 6).translate(0, 0.5, 0), seeThrough(std(0x54474d), 0), cols); instances(g, new THREE.DodecahedronGeometry(1, 0), std(0x5f4d4b), rocks);
  instances(g, mergeGeometries([cyl(0.12, 0.34, 3, 6, 0x2a2122, 0, 1.5, 0), cyl(0.04, 0.12, 1.7, 5, 0x2a2122, 0.55, 2.6, 0, 0, 0, -0.8), cyl(0.04, 0.11, 1.5, 5, 0x2a2122, -0.45, 3.1, 0.1, 0.2, 0, 0.7)]), seeThrough(vmat(), 0), dead); instances(g, new THREE.OctahedronGeometry(0.8).scale(0.6, 1.7, 0.6), new THREE.MeshStandardMaterial({ color: 0xff9a50, emissive: 0xd0400a, emissiveIntensity: 0.9, roughness: 0.3, flatShading: true }), crys);
  drawMap({ x: EAST, z: REGION.north - 12, w: F.x + HX + 15 - EAST, d: REGION.south - REGION.north + 24, name: '잿불 협곡' }, height, paint, (x, z) => (lavaDepth(x, z) > 0.55 ? 0xff7a2a : 0), dead, 'rgba(30,20,20,.6)');
  // 피어오르는 불티. k: 세기(고갯길에서 0→1)
  const N = 420, sp = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) sp[i] = R() * 40; const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const em = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffa050, size: 0.11, transparent: true, opacity: 0.9, depthWrite: false })); em.frustumCulled = false; g.add(em); const mod = (v) => ((v % 40) + 40) % 40;
  return { group: g, anim, update(time, dt, pos, k) { for (const f of anim) f(time); em.visible = k > 0.02; if (!em.visible) return; em.material.opacity = 0.9 * k; for (let i = 0; i < N; i++) { const k = i * 3; sp[k] = pos.x - 20 + mod(sp[k] + Math.sin(time * 1.4 + i) * dt * 1.2 - pos.x + 20); sp[k + 1] = (sp[k + 1] + dt * (1 + (i % 5) * 0.4)) % 16; sp[k + 2] = pos.z - 20 + mod(sp[k + 2] - pos.z + 20); } sg.attributes.position.needsUpdate = true; } };
}
