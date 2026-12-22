import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, tinted, at, vmat, std, seeThrough, flame } from './geo.js';
import { rng, smooth, lerp, clamp } from './util.js';
import { SNOW as S, SEALS, SNOW_CAMPS } from './data.js';
export const inSnow = (x) => x < -200;
const camp = S.camp, ar = S.arena;
export const snowPath = (z) => S.x + 13 * Math.sin((z - 46) * 0.075) * Math.sin(Math.PI * clamp((z + 55) / 100, 0, 1));
const edge = (x, z) => Math.max(Math.abs(x - S.x) - 48, z - 62, -z - 80);
const LAKE = { x: S.x + 27, z: 24, r: 11 };
export function snowHeight(x, z) {
  let h = 1.9 * Math.sin(x * 0.07) * Math.cos(z * 0.06 + 1) + 0.8 * Math.sin(x * 0.15 + z * 0.1) + 0.9; h *= smooth(11, 22, Math.hypot(x - camp.x, z - camp.z)) * smooth(20, 30, Math.hypot(x - ar.x, z - ar.z)) * smooth(LAKE.r, LAKE.r + 8, Math.hypot(x - LAKE.x, z - LAKE.z));
  if (z < 50 && z > -58) h *= lerp(0.2, 1, smooth(3, 12, Math.abs(x - snowPath(z)))); for (const s of SEALS) h *= smooth(4, 10, Math.hypot(x - s.x, z - s.z));
  const e = edge(x, z); if (e > -4) h += smooth(-4, 24, e) * 26 * (0.75 + 0.25 * Math.sin(x * 0.17) * Math.cos(z * 0.21)); return h;
}
export function buildSnow(root, circles, boxes, instances) {
  const g = new THREE.Group(), R = rng(404), anim = []; g.visible = false; root.add(g);
  const geo = new THREE.PlaneGeometry(210, 230, 118, 128).rotateX(-Math.PI / 2).toNonIndexed(); geo.translate(S.x, 0, -9); const p = geo.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), t = new THREE.Color();
  for (let i = 0; i < p.count; i++) p.setY(i, snowHeight(p.getX(i), p.getZ(i)));
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3; c.set(0xdfe8f0).lerp(t.set(0xb9cde0), 0.5 + 0.5 * Math.sin(x * 0.11) * Math.cos(z * 0.09)); if (z < 46 && z > -48) c.lerp(t.set(0xa89f98), (1 - smooth(1.5, 2.9, Math.abs(x - snowPath(z)))) * 0.75);
    c.lerp(t.set(0x9b8f86), (1 - smooth(6, 8.5, Math.hypot(x - camp.x, z - camp.z))) * 0.8); c.lerp(t.set(0x7f97b8), 1 - smooth(15, 18, Math.hypot(x - ar.x, z - ar.z))); c.lerp(t.set(0x8a94a8), smooth(8, 18, edge(x, z)) * 0.7); c.multiplyScalar(0.95 + R() * 0.08); for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.deleteAttribute('uv'); geo.computeVertexNormals(); const gm = new THREE.Mesh(geo, vmat()); gm.receiveShadow = true; g.add(gm);
  const ice = new THREE.Mesh(new THREE.CircleGeometry(LAKE.r, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x9fd4ee, roughness: 0.12, metalness: 0.15 })); ice.position.set(LAKE.x, 0.06, LAKE.z); ice.receiveShadow = true; g.add(ice);
  const P = [], cx = camp.x, cz = camp.z;
  // 야영지: 천막 · 마차 · 모닥불
  for (const [x, z, r, k] of [[-6, 3, 0.9, 0xb8483a], [6.5, 3.5, -0.8, 0x4f6f8f], [-1, 8.5, 0, 0xc9a35a]]) { const s = new THREE.Shape(); s.moveTo(-1.9, 0); s.lineTo(1.9, 0); s.lineTo(0, 2.5); s.closePath(); const e = tinted(new THREE.ExtrudeGeometry(s, { depth: 3.6, bevelEnabled: false }), k); e.translate(0, 0, -1.8); P.push(at(e, cx + x, 0, cz + z, 0, r + Math.PI, 0)); const d = new THREE.Shape(); d.moveTo(-0.7, 0); d.lineTo(0.7, 0); d.lineTo(0, 1.8); d.closePath(); const q = tinted(new THREE.ShapeGeometry(d), 0x2b2430); q.translate(0, 0, 1.84); P.push(at(q, cx + x, 0, cz + z, 0, r + Math.PI, 0)); circles.push({ x: cx + x, z: cz + z, r: 2 }); }
  for (let i = 0; i < 9; i++) P.push(at(tinted(new THREE.DodecahedronGeometry(0.24, 0), 0x7d8794), cx + Math.cos(i * 0.7) * 0.95, 0.1, cz + Math.sin(i * 0.7) * 0.95)); for (let i = 0; i < 5; i++) P.push(cyl(0.12, 0.14, 1.3, 6, 0x5b3d27, cx, 0.2, cz, 1.35, i * 1.26, 0)); circles.push({ x: cx, z: cz, r: 0.9 });
  P.push(...cart(cx + 7.5, cz - 4)); circles.push({ x: cx + 7.5, z: cz - 4, r: 1.5 });
  // 여왕의 얼음 궁정
  const I = 0x9fd8f5, D = 0x6f8fb8; P.push(cyl(9, 9.5, 0.14, 24, 0x8fb2d6, ar.x, 0.02, ar.z), cyl(5.2, 5.2, 0.18, 24, 0xb5d8f0, ar.x, 0.02, ar.z));
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + 0.12, x = ar.x + Math.sin(a) * 18, z = ar.z + Math.cos(a) * 18; if (Math.abs(x - ar.x) < 4 && z > ar.z) continue; const h = 3 + R() * 5.5; P.push(at(tinted(new THREE.ConeGeometry(0.9 + R() * 0.5, h, 5), i % 3 ? I : D), x, h / 2 - 0.2, z, (R() - 0.5) * 0.35, R() * 3, (R() - 0.5) * 0.35)); circles.push({ x, z, r: 1.15 }); }
  P.push(box(5.4, 0.5, 3.4, D, ar.x, 0.25, ar.z - 14.6), box(2.4, 1.1, 1.7, I, ar.x, 1, ar.z - 14.8)); for (let i = -3; i <= 3; i++) P.push(at(tinted(new THREE.ConeGeometry(0.42, 6.4 - Math.abs(i) * 1.1, 4), i % 2 ? D : I), ar.x + i * 0.55, 3 - Math.abs(i) * 0.4, ar.z - 15.9, 0, 0, -i * 0.13)); boxes.push({ x: ar.x, z: ar.z - 16, hx: 3.4, hz: 3, c: 1, s: 0, h: 4 });
  const m = new THREE.Mesh(mergeGeometries(P), vmat()); m.castShadow = m.receiveShadow = true; g.add(m);
  flame(g, anim, cx, 0.1, cz, 1.1, 0xff8a2b, 22); for (const x of [-10, 10]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.35, 1.2, 7), std(0x4a5f80)); b.position.set(ar.x + x, 0.6, ar.z + 2); g.add(b); circles.push({ x: ar.x + x, z: ar.z + 2, r: 0.6 }); flame(g, anim, ar.x + x, 1.2, ar.z + 2, 1, 0x6fd0ff, 26); }
  // 숲 · 바위 · 얼음 결정
  const pines = [], rocks = [], crys = [], free = (x, z, k) => Math.hypot(x - cx, z - cz) > 14 + k && Math.hypot(x - ar.x, z - ar.z) > 21 + k && Math.hypot(x - LAKE.x, z - LAKE.z) > LAKE.r + 1 + k && !(z < 52 && z > -50 && Math.abs(x - snowPath(z)) < 3.4 + k) && ![...SEALS, ...SNOW_CAMPS].some((q) => Math.hypot(q.x - x, q.z - z) < 6 + k);
  for (let i = 0; i < 1500 && pines.length < 260; i++) { const x = S.x + (R() - 0.5) * 124, z = -9 + (R() - 0.5) * 172; if (!free(x, z, 1) || R() > (edge(x, z) > -7 ? 0.95 : 0.2)) continue; const s = 0.85 + R() * 0.75; pines.push({ x, z, s, ry: R() * 6, y: snowHeight(x, z) - 0.08 }); circles.push({ x, z, r: 0.45 * s }); }
  for (let i = 0; i < 110; i++) { const x = S.x + (R() - 0.5) * 104, z = -9 + (R() - 0.5) * 150; if (!free(x, z, 0)) continue; const s = 0.4 + R() * R() * 1.5; if (R() < 0.62) rocks.push({ x, z, s, rx: R(), ry: R() * 6, y: snowHeight(x, z) }); else crys.push({ x, z, s: s * 0.8, ry: R() * 6, rz: (R() - 0.5) * 0.4, y: snowHeight(x, z) + s * 0.5 }); if (s > 0.6) circles.push({ x, z, r: s * 0.9 }); }
  const wood = seeThrough(vmat(), 0); instances(g, cyl(0.2, 0.34, 2, 6, 0x5f4a3a, 0, 1, 0), wood, pines);
  const layers = []; [[1.9, 2.3, 2.3], [1.5, 2.1, 3.6], [1.05, 1.9, 4.8]].forEach(([r, h, y], i) => layers.push(at(tinted(new THREE.ConeGeometry(r, h, 7), 0x3f6f6a), 0, y, 0, 0, i, 0), at(tinted(new THREE.ConeGeometry(r * 0.8, h * 0.72, 7), 0xeef5fa), 0, y + h * 0.19, 0, 0, i, 0))); instances(g, mergeGeometries(layers), wood, pines);
  instances(g, mergeGeometries([at(tinted(new THREE.DodecahedronGeometry(1, 0), 0x7d8794), 0, 0, 0), at(tinted(new THREE.DodecahedronGeometry(0.86, 0), 0xf0f6fb), 0, 0.32, 0)]), vmat(), rocks);
  instances(g, new THREE.OctahedronGeometry(0.8).scale(0.6, 1.7, 0.6), new THREE.MeshStandardMaterial({ color: 0xa5e2ff, emissive: 0x2a6f9a, emissiveIntensity: 0.5, roughness: 0.2, flatShading: true }), crys);
  // 내리는 눈: 주인공 주변만 반복해서 채운다
  const n = 700, sp = new Float32Array(n * 3); for (let i = 0; i < n * 3; i++) sp[i] = R() * 40; const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const fall = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xffffff, size: 0.13, transparent: true, opacity: 0.85, depthWrite: false })); fall.frustumCulled = false; g.add(fall);
  const mod = (v) => ((v % 40) + 40) % 40;
  return { group: g, update(time, dt, pos) { for (const f of anim) f(time); for (let i = 0; i < n; i++) { const k = i * 3; sp[k] += Math.sin(time + i) * dt * 0.7 - dt * 1.6; sp[k + 1] -= dt * (2.2 + (i % 5) * 0.4); sp[k] = pos.x - 20 + mod(sp[k] - pos.x + 20); sp[k + 1] = mod(sp[k + 1]) ; sp[k + 2] = pos.z - 20 + mod(sp[k + 2] - pos.z + 20); } sg.attributes.position.needsUpdate = true; } };
}
export function cart(x, z) { const p = [box(2.6, 0.2, 1.5, 0x8a5e37, x, 0.95, z), box(2.6, 0.5, 0.12, 0x9c6a3a, x, 1.3, z - 0.7), box(2.6, 0.5, 0.12, 0x9c6a3a, x, 1.3, z + 0.7), box(0.12, 0.5, 1.5, 0x9c6a3a, x + 1.25, 1.3, z), box(1.8, 0.1, 0.1, 0x6b4a2e, x - 2, 0.9, z - 0.4), box(1.8, 0.1, 0.1, 0x6b4a2e, x - 2, 0.9, z + 0.4), box(0.8, 0.7, 0.8, 0xa0733f, x + 0.6, 1.4, z), box(0.6, 0.5, 0.6, 0xb8483a, x - 0.4, 1.3, z + 0.1)]; for (const a of [-0.8, 0.8]) for (const b of [-0.9, 0.9]) p.push(cyl(0.55, 0.55, 0.12, 10, 0x5b3d27, x + a, 0.55, z + b, Math.PI / 2, 0, 0), cyl(0.14, 0.14, 0.2, 6, 0xd8a840, x + a, 0.55, z + b, Math.PI / 2, 0, 0)); return p; }
