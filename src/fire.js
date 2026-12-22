// 잿불 협곡: 용암이 흐르는 화산 지대
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, tinted, at, vmat, std, seeThrough, flame } from './geo.js';
import { prop, cart } from './props.js';
import { rng, smooth, lerp, clamp } from './util.js';
import { FIRE as F, VENTS, FIRE_CAMPS } from './data.js';
const camp = F.camp, ar = F.arena, POOL = { x: 30, z: F.z + 27, r: 9 };
export const firePath = (z) => F.x + 14 * Math.sin((z - F.z - 46) * 0.07) * Math.sin(Math.PI * clamp((z - F.z + 55) / 100, 0, 1));
const edge = (x, z) => Math.max(Math.abs(x - F.x) - 48, z - F.z - 62, F.z - z - 80);
// 협곡을 가로지르는 용암 줄기 두 개. 길과 만나는 곳은 돌다리로 남긴다
const RIVERS = [[14, 0.09, 0.4], [-22, 0.08, 2.2]], riverZ = ([o, k, p], x) => F.z + o + 5 * Math.sin(x * k + p);
function lavaDepth(x, z) {
  let d = smooth(POOL.r, POOL.r - 2, Math.hypot(x - POOL.x, z - POOL.z)); const b = smooth(2.8, 4.6, Math.abs(x - firePath(z)));
  for (const r of RIVERS) d = Math.max(d, smooth(4, 2.2, Math.abs(z - riverZ(r, x))) * b); return d;
}
export const lavaAt = (p) => lavaDepth(p.x, p.z) > 0.62;
export function fireHeight(x, z) {
  let h = 1.7 * Math.sin(x * 0.08 + 2) * Math.cos((z - F.z) * 0.07) + 0.9 * Math.sin(x * 0.17 + z * 0.11) + 0.9; h *= smooth(11, 22, Math.hypot(x - camp.x, z - camp.z)) * smooth(20, 30, Math.hypot(x - ar.x, z - ar.z)) * smooth(POOL.r, POOL.r + 7, Math.hypot(x - POOL.x, z - POOL.z));
  if (z < F.z + 50 && z > F.z - 58) h *= lerp(0.2, 1, smooth(3, 12, Math.abs(x - firePath(z)))); for (const s of VENTS) h *= smooth(4, 10, Math.hypot(x - s.x, z - s.z)); for (const r of RIVERS) h *= smooth(3, 10, Math.abs(z - riverZ(r, x)));
  h -= 1.2 * lavaDepth(x, z); const e = edge(x, z); if (e > -4) h += smooth(-4, 20, e) * 30 * (0.75 + 0.25 * Math.sin(x * 0.19) * Math.cos(z * 0.23)); return h;
}
export function buildFire(root, circles, boxes, instances) {
  const g = new THREE.Group(), R = rng(666), anim = []; g.visible = false; root.add(g);
  const geo = new THREE.PlaneGeometry(200, 220, 130, 140).rotateX(-Math.PI / 2).toNonIndexed(); geo.translate(F.x, 0, F.z - 9); const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) p.setY(i, fireHeight(p.getX(i), p.getZ(i)));
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3; c.set(0x5d4a48).lerp(t.set(0x463a40), 0.5 + 0.5 * Math.sin(x * 0.13) * Math.cos(z * 0.1));
    if (z < F.z + 46 && z > F.z - 48) c.lerp(t.set(0x9a8272), 1 - smooth(1.6, 3, Math.abs(x - firePath(z)))); c.lerp(t.set(0x8f7868), (1 - smooth(6, 9, Math.hypot(x - camp.x, z - camp.z))) * 0.8); c.lerp(t.set(0x3a2f38), 1 - smooth(15, 18, Math.hypot(x - ar.x, z - ar.z))); c.lerp(t.set(0xc2481c), smooth(0.05, 0.7, lavaDepth(x, z)) * 0.85); c.lerp(t.set(0x59443f), smooth(4, 16, edge(x, z)) * 0.8);
    c.multiplyScalar(0.93 + R() * 0.12); for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.deleteAttribute('uv'); geo.computeVertexNormals(); const gm = new THREE.Mesh(geo, vmat()); gm.receiveShadow = true; g.add(gm);
  // 용암: 조각마다 밝기를 달리하고 천천히 일렁인다
  const L = []; for (const r of RIVERS) { const q = new THREE.PlaneGeometry(104, 8, 80, 5).rotateX(-Math.PI / 2), a = q.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i); a.setZ(i, a.getZ(i) + riverZ(r, x)); } L.push(q.toNonIndexed()); } L.push(new THREE.RingGeometry(0.01, POOL.r, 26, 6).rotateX(-Math.PI / 2).translate(POOL.x, 0, POOL.z).toNonIndexed());
  const lg = mergeGeometries(L), n = lg.attributes.position.count, lc = new Float32Array(n * 3); for (let i = 0; i < n; i += 3) { c.set(0xff6a1a).lerp(t.set(R() < 0.2 ? 0xffd060 : 0xd93a08), R() * 0.8); for (let k = 0; k < 3; k++) c.toArray(lc, (i + k) * 3); } lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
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
  const m = new THREE.Mesh(mergeGeometries(P), seeThrough(vmat(), 0)); m.castShadow = m.receiveShadow = true; g.add(m);
  flame(g, anim, cx, 0.1, cz, 1.1, 0xff8a2b, 22); for (const x of [-11, 11]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.35, 1.2, 7), std(0x3a2d30)); b.position.set(ar.x + x, 0.6, ar.z + 3); g.add(b); circles.push({ x: ar.x + x, z: ar.z + 3, r: 0.6 }); flame(g, anim, ar.x + x, 1.2, ar.z + 3, 1.2, 0xff6a20, 30); }
  // 주상절리 · 바위 · 불탄 나무 · 불꽃 수정
  const cols = [], rocks = [], dead = [], crys = [], free = (x, z, k) => Math.hypot(x - cx, z - cz) > 13 + k && Math.hypot(x - ar.x, z - ar.z) > 22 + k && lavaDepth(x, z) < 0.02 && !(z < F.z + 52 && z > F.z - 50 && Math.abs(x - firePath(z)) < 3.6 + k) && ![...VENTS, ...FIRE_CAMPS].some((q) => Math.hypot(q.x - x, q.z - z) < 6 + k);
  for (let i = 0; i < 1300 && cols.length < 240; i++) { const x = F.x + (R() - 0.5) * 120, z = F.z - 9 + (R() - 0.5) * 168; if (!free(x, z, 1) || R() > (edge(x, z) > -7 ? 0.9 : 0.1)) continue; for (let k = 0; k < 4; k++) { const a = k * 1.6 + R(), px = x + Math.cos(a) * 0.75 * (k > 0), pz = z + Math.sin(a) * 0.75 * (k > 0); cols.push({ x: px, z: pz, y: fireHeight(px, pz) - 0.3, ry: 0.5, s: 1, sy: 1.2 + R() * (edge(x, z) > -7 ? 5 : 2.6) }); } circles.push({ x, z, r: 1.35 }); }
  for (let i = 0; i < 260; i++) { const x = F.x + (R() - 0.5) * 104, z = F.z - 9 + (R() - 0.5) * 150; if (!free(x, z, 0.3)) continue; const s = 0.4 + R() * R() * 1.4, y = fireHeight(x, z), k = R(); if (k < 0.5) { rocks.push({ x, z, s, rx: R(), ry: R() * 6, y }); if (s > 0.6) circles.push({ x, z, r: s * 0.9 }); } else if (k < 0.72) { dead.push({ x, z, s: 0.8 + R() * 0.5, ry: R() * 6, y: y - 0.1 }); circles.push({ x, z, r: 0.4 }); } else crys.push({ x, z, s: 0.3 + s * 0.45, ry: R() * 6, rz: (R() - 0.5) * 0.5, y: y + 0.2 }); }
  instances(g, new THREE.CylinderGeometry(0.62, 0.66, 1, 6).translate(0, 0.5, 0), seeThrough(std(0x54474d), 0), cols); instances(g, new THREE.DodecahedronGeometry(1, 0), std(0x5f4d4b), rocks);
  instances(g, mergeGeometries([cyl(0.12, 0.34, 3, 6, 0x2a2122, 0, 1.5, 0), cyl(0.04, 0.12, 1.7, 5, 0x2a2122, 0.55, 2.6, 0, 0, 0, -0.8), cyl(0.04, 0.11, 1.5, 5, 0x2a2122, -0.45, 3.1, 0.1, 0.2, 0, 0.7)]), seeThrough(vmat(), 0), dead); instances(g, new THREE.OctahedronGeometry(0.8).scale(0.6, 1.7, 0.6), new THREE.MeshStandardMaterial({ color: 0xff9a50, emissive: 0xd0400a, emissiveIntensity: 0.9, roughness: 0.3, flatShading: true }), crys);
  // 피어오르는 불티
  const N = 420, sp = new Float32Array(N * 3); for (let i = 0; i < N * 3; i++) sp[i] = R() * 40; const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const em = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffa050, size: 0.11, transparent: true, opacity: 0.9, depthWrite: false })); em.frustumCulled = false; g.add(em); const mod = (v) => ((v % 40) + 40) % 40;
  return { group: g, update(time, dt, pos) { for (const f of anim) f(time); for (let i = 0; i < N; i++) { const k = i * 3; sp[k] = pos.x - 20 + mod(sp[k] + Math.sin(time * 1.4 + i) * dt * 1.2 - pos.x + 20); sp[k + 1] = (sp[k + 1] + dt * (1 + (i % 5) * 0.4)) % 16; sp[k + 2] = pos.z - 20 + mod(sp[k + 2] - pos.z + 20); } sg.attributes.position.needsUpdate = true; } };
}
