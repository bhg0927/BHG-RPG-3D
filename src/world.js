import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, smooth, lerp, clamp } from './util.js';
import { VILLAGE, ARENA, POND, CAMPS, CRYPT, CHESTS, CART, SNOW } from './data.js';
import { wind, camDist, std, tinted, at, box, cyl, vmat, seeThrough, flame } from './geo.js';
import { inSnow, snowHeight, buildSnow, cart } from './snow.js';
import { inDungeon, dungeonCollide, dungeonWall } from './dungeon.js';

export const pathX = (z) => 11 * Math.sin(z * 0.07) * Math.sin(Math.PI * clamp((z + 66) / 116, 0, 1));
const edge = (x, z) => Math.max(Math.abs(x) - 54, z - 72, -z - 90);

export function heightAt(x, z) {
  if (inDungeon(x)) return 0; if (inSnow(x)) return snowHeight(x, z);
  let h = 1.5 * Math.sin(x * 0.055 + 1) * Math.cos(z * 0.05) + 0.7 * Math.sin(x * 0.12 + z * 0.08) + 0.6;
  h *= smooth(21, 34, Math.hypot(x - VILLAGE.x, z - VILLAGE.z));
  h *= smooth(20, 31, Math.hypot(x - ARENA.x, z - ARENA.z));
  if (z < 52 && z > -68) h *= lerp(0.25, 1, smooth(3, 13, Math.abs(x - pathX(z))));
  h *= smooth(6, 14, Math.hypot(x - CRYPT.x, z - CRYPT.z));
  const p = Math.hypot(x - POND.x, z - POND.z);
  h = h * smooth(10, 18, p) - 1.4 * smooth(9.5, 5, p);
  const e = edge(x, z);
  if (e > -4) h += smooth(-4, 26, e) * 17 * (0.8 + 0.2 * Math.sin(x * 0.2) * Math.cos(z * 0.23));
  return h;
}

// ── 충돌: 원과 회전 박스 ──
const circles = [], boxes = [];
export function collide(p, r) {
  if (inDungeon(p.x)) return dungeonCollide(p, r);
  for (const c of circles) {
    const dx = p.x - c.x, dz = p.z - c.z, m = c.r + r, d = dx * dx + dz * dz;
    if (d < m * m) { const l = Math.sqrt(d) || 0.001; p.x = c.x + (dx / l) * m; p.z = c.z + (dz / l) * m; }
  }
  for (const b of boxes) {
    const dx = p.x - b.x, dz = p.z - b.z;
    let lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c;
    const hx = b.hx + r, hz = b.hz + r;
    if (Math.abs(lx) < hx && Math.abs(lz) < hz) {
      if (hx - Math.abs(lx) < hz - Math.abs(lz)) lx = Math.sign(lx || 1) * hx; else lz = Math.sign(lz || 1) * hz;
      p.x = b.x + lx * b.c + lz * b.s; p.z = b.z - lx * b.s + lz * b.c;
    }
  }
  if (inSnow(p.x)) { p.x = clamp(p.x, SNOW.x - 49, SNOW.x + 49); p.z = clamp(p.z, -78, 62); } else { p.x = clamp(p.x, -55, 55); p.z = clamp(p.z, -91, 73); }
}
export function insideBuilding(x, y, z) {
  if (inDungeon(x)) return y < 3 && dungeonWall(x, z);
  for (const b of boxes) {
    if (y > b.h) continue;
    const dx = x - b.x, dz = z - b.z;
    if (Math.abs(dx * b.c - dz * b.s) < b.hx + 0.3 && Math.abs(dx * b.s + dz * b.c) < b.hz + 0.3) return true;
  }
  return false;
}

function instances(scene, geo, mat, list, shadow = true) {
  const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D();
  list.forEach((p, i) => {
    o.position.set(p.x, p.y ?? heightAt(p.x, p.z) - 0.08, p.z); o.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0); o.scale.setScalar(p.s || 1); if (p.sy) o.scale.y = p.sy;
    o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (p.c) m.setColorAt(i, p.c);
  });
  m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
}

function ground(scene) {
  let g = new THREE.PlaneGeometry(260, 270, 150, 156).rotateX(-Math.PI / 2).toNonIndexed(); g.translate(0, 0, -9);
  const p = g.attributes.position, col = new Float32Array(p.count * 3), c = new THREE.Color(), t = new THREE.Color();
  const R = rng(5); const jitter = {};
  for (let i = 0; i < p.count; i++) p.setY(i, heightAt(p.getX(i), p.getZ(i)));
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    c.set(0x6f9a45).lerp(t.set(0x8fae4e), 0.5 + 0.5 * Math.sin(x * 0.09) * Math.cos(z * 0.07));
    c.lerp(t.set(0x5a574f), smooth(-32, -62, z) * 0.85);
    const dp = Math.abs(x - pathX(z)) + Math.sin(z * 1.3) * 0.4;
    if (z < 44 && z > -58) c.lerp(t.set(z < -35 ? 0x77695a : 0xb39263), 1 - smooth(1.7, 2.9, dp));
    const v = Math.hypot(x - VILLAGE.x, z - VILLAGE.z); c.lerp(t.set(0xb39263), 1 - smooth(7, 9.5, v + Math.sin(x * 2) * 0.5));
    const a = Math.hypot(x - ARENA.x, z - ARENA.z); c.lerp(t.set(0x4a4550), 1 - smooth(15.5, 18, a));
    const w = Math.hypot(x - POND.x, z - POND.z); c.lerp(t.set(0xc2ac78), 1 - smooth(9, 11.5, w));
    for (const k of CAMPS) c.lerp(t.set(0x85754f), (1 - smooth(2.5, 5, Math.hypot(x - k.x, z - k.z))) * 0.8);
    c.lerp(t.set(0x77746c), smooth(9, 20, edge(x, z)));
    c.multiplyScalar(0.93 + R() * 0.12);
    for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv'); g.computeVertexNormals();
  const m = new THREE.Mesh(g, vmat()); m.receiveShadow = true; scene.add(m);
  const water = new THREE.Mesh(new THREE.CircleGeometry(9.6, 40).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3d8fa8, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.82 }));
  water.position.set(POND.x, -0.35, POND.z); scene.add(water); circles.push({ x: POND.x, z: POND.z, r: 8 });
}

function houseGeo(roof, wall) {
  const w = 5, d = 4.4, h = 2.9, parts = [box(w + 0.3, 0.5, d + 0.3, 0x77736b, 0, 0.2, 0), box(w, h, d, wall, 0, h / 2 + 0.3, 0)];
  for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) parts.push(box(0.28, h, 0.28, 0x5b3d27, x, h / 2 + 0.3, z));
  for (const z of [-d / 2, d / 2]) parts.push(box(w, 0.24, 0.22, 0x5b3d27, 0, h + 0.2, z), box(w, 0.18, 0.16, 0x5b3d27, 0, 1.45, z));
  const s = new THREE.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(0, 2); s.closePath();
  const gable = tinted(new THREE.ExtrudeGeometry(s, { depth: w - 0.1, bevelEnabled: false }), wall); parts.push(at(gable, -w / 2 + 0.05, h + 0.3, 0, 0, Math.PI / 2, 0));
  const len = Math.hypot(d / 2 + 0.55, 2.4), ang = Math.atan2(2.05, d / 2 + 0.2);
  for (const k of [-1, 1]) parts.push(box(w + 0.9, 0.22, len, roof, 0, h + 1.25, k * (d / 4 + 0.16), k * ang, 0, 0));
  parts.push(box(w + 1, 0.26, 0.3, 0x4a3222, 0, h + 2.5, 0));
  parts.push(box(1.15, 1.95, 0.14, 0x6d4526, 0, 1.25, d / 2 + 0.05), box(1.4, 0.16, 0.2, 0x4a3222, 0, 2.28, d / 2 + 0.07), box(0.1, 0.1, 0.1, 0xd9b45b, 0.4, 1.2, d / 2 + 0.16));
  parts.push(box(0.75, 2.2, 0.75, 0x7d776d, 1.5, h + 2.1, -1), box(0.95, 0.2, 0.95, 0x5f5a52, 1.5, h + 3.2, -1), box(1.5, 0.2, 0.8, 0x8d877b, 0, 0.12, d / 2 + 0.5));
  return mergeGeometries(parts);
}

function village(scene, anim) {
  const glow = new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffb347, emissiveIntensity: 0.9 });
  const defs = [[-13, 41, 1.1, 0xa8493a, 0xe9dcc0], [13.5, 42, -1.15, 0x4f6f8f, 0xe6d9c2], [-15.5, 55, 1.65, 0x4f6f8f, 0xefe3cb], [15.5, 56, -1.7, 0xa8493a, 0xe9dcc0], [-5.5, 65, 2.9, 0x7c5a3a, 0xe6d5b5], [6.5, 65.5, -2.95, 0xa8493a, 0xefe3cb]];
  const m = vmat();
  for (const [x, z, ry, roof, wall] of defs) {
    const g = new THREE.Group(), h = new THREE.Mesh(houseGeo(roof, wall), m); h.castShadow = h.receiveShadow = true; g.add(h);
    for (const [wx, wz, r] of [[-1.55, 2.23, 0], [1.55, 2.23, 0], [2.53, 0, Math.PI / 2], [-2.53, 0, Math.PI / 2]]) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.75, 0.08), glow); w.position.set(wx, 2, wz); w.rotation.y = r; g.add(w);
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.8, 0.12), std(0x4a3222)); f.position.copy(w.position); f.rotation.y = r; g.add(f);
    }
    g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
    boxes.push({ x, z, hx: 2.65, hz: 2.35, c: Math.cos(ry), s: Math.sin(ry), h: 5 });
  }
  // 우물 · 노점 · 소품
  const p = [cyl(1.1, 1.2, 0.9, 10, 0x8b867b, 7, 0.45, 52), cyl(0.85, 0.85, 0.05, 10, 0x2f6f86, 7, 0.91, 52), box(0.16, 2, 0.16, 0x5b3d27, 6.1, 1.5, 52), box(0.16, 2, 0.16, 0x5b3d27, 7.9, 1.5, 52), at(tinted(new THREE.ConeGeometry(1.7, 0.9, 4), 0x8d4a35), 7, 2.9, 52, 0, Math.PI / 4, 0), cyl(0.09, 0.09, 1.8, 6, 0x5b3d27, 7, 1.9, 52, 0, 0, Math.PI / 2)];
  circles.push({ x: 7, z: 52, r: 1.2 });
  const sx = -8, sz = 48.5;
  p.push(box(3, 0.9, 1.1, 0x8a5e37, sx, 0.45, sz)); for (const a of [-1.45, 1.45]) for (const b of [-0.8, 0.8]) p.push(box(0.12, 2.6, 0.12, 0x5b3d27, sx + a, 1.3, sz + b));
  for (let i = 0; i < 6; i++) p.push(box(0.54, 0.08, 2.3, i % 2 ? 0xf0e4cc : 0xb8483a, sx - 1.35 + i * 0.54, 2.65, sz, 0.14, 0, 0));
  const fr = [0xc9463a, 0xe0a63a, 0x6f9a45]; for (let i = 0; i < 9; i++) p.push(at(tinted(new THREE.IcosahedronGeometry(0.16, 0), fr[i % 3]), sx - 1.1 + (i % 5) * 0.52, 1.02, sz - 0.2 + Math.floor(i / 5) * 0.4));
  boxes.push({ x: sx, z: sz, hx: 1.6, hz: 0.8, c: 1, s: 0, h: 2.7 });
  for (const [x, z] of [[-9.5, 44.5], [-10.2, 45.4], [10, 46.5], [11, 60], [-10.5, 61]]) { p.push(cyl(0.42, 0.42, 1, 9, 0x80542f, x, 0.5, z), cyl(0.46, 0.46, 0.1, 9, 0x4b4b4b, x, 0.28, z), cyl(0.46, 0.46, 0.1, 9, 0x4b4b4b, x, 0.75, z)); circles.push({ x, z, r: 0.45 }); }
  for (const [x, z, r] of [[10.8, 47.3, 0.3], [-11.2, 60.4, 0.7], [10.3, 61, 1]]) { p.push(box(0.9, 0.9, 0.9, 0xa0733f, x, 0.45, z, 0, r, 0)); circles.push({ x, z, r: 0.55 }); }
  // 울타리: 북쪽 문은 비워 둔다
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2, x = Math.sin(a) * 20.5, z = 50 - Math.cos(a) * 20.5; if (Math.abs(x) < 3.6 && z < 45) continue;
    p.push(box(0.2, 1.3, 0.2, 0x6b4a2e, x, 0.6, z, 0, -a, 0), box(2.8, 0.14, 0.08, 0x86603a, x, 0.95, z, 0, -a, 0), box(2.8, 0.14, 0.08, 0x86603a, x, 0.5, z, 0, -a, 0)); circles.push({ x, z, r: 0.75 }, { x: Math.sin(a + 0.068) * 20.5, z: 50 - Math.cos(a + 0.068) * 20.5, r: 0.75 });
  }
  for (const x of [-3.3, 3.3]) { p.push(box(0.5, 4.2, 0.5, 0x5b3d27, x, 2.1, 29.8)); circles.push({ x, z: 29.8, r: 0.4 }); }
  p.push(box(8, 0.45, 0.5, 0x5b3d27, 0, 4.2, 29.8), box(3, 0.95, 0.16, 0x86603a, 0, 3.4, 29.8), box(0.08, 0.5, 0.08, 0x333333, -1.2, 3.9, 29.8), box(0.08, 0.5, 0.08, 0x333333, 1.2, 3.9, 29.8));
  // 풍차
  const wx = -26, wz = 45; const wy = heightAt(wx, wz);
  p.push(cyl(1.7, 2.6, 7, 8, 0xe6d9c2, wx, wy + 3.3, wz), at(tinted(new THREE.ConeGeometry(2.2, 2.2, 8), 0xa8493a), wx, wy + 7.8, wz), box(1.1, 1.9, 0.2, 0x6d4526, wx + 1.3, wy + 1.1, wz - 2.05, 0, 2.6, 0)); circles.push({ x: wx, z: wz, r: 2.7 });
  const v = new THREE.Mesh(mergeGeometries(p), m); v.castShadow = v.receiveShadow = true; scene.add(v);
  const blade = []; for (let i = 0; i < 4; i++) { const a = (i * Math.PI) / 2; blade.push(box(0.16, 4.6, 0.12, 0x5b3d27, -Math.sin(a) * 2.3, Math.cos(a) * 2.3, 0, 0, 0, a), box(0.95, 3.5, 0.06, 0xf0e4cc, -Math.sin(a) * 2.7 + Math.cos(a) * 0.5, Math.cos(a) * 2.7 + Math.sin(a) * 0.5, 0, 0, 0, a)); }
  const bl = new THREE.Mesh(mergeGeometries(blade), m); bl.castShadow = true; const piv = new THREE.Group(); piv.position.set(wx + 1.75, wy + 6.4, wz - 1.05); piv.rotation.y = 2.1; piv.add(bl); scene.add(piv); anim.push((t) => { bl.rotation.z = t * 0.5; });
}

function arena(scene, anim) {
  const R = rng(9), p = [], { x: ax, z: az } = ARENA, S = 0x6c6874, D = 0x514d59;
  p.push(cyl(9, 9.4, 0.12, 24, 0x5b5663, ax, 0.02, az), cyl(5.4, 5.4, 0.14, 24, 0x6a6474, ax, 0.03, az), cyl(4.7, 4.7, 0.16, 24, 0x524d5b, ax, 0.03, az));
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.22, x = ax + Math.sin(a) * 17.5, z = az + Math.cos(a) * 17.5; if (Math.abs(x - ax) < 4.5 && z > az) continue;
    const h = 2 + R() * 4.6; p.push(box(1.9, 0.6, 1.9, D, x, 0.3, z, 0, a, 0), cyl(0.68, 0.78, h, 8, S, x, 0.5 + h / 2, z, 0, R(), 0)); if (h > 4.6) p.push(box(1.8, 0.5, 1.8, D, x, h + 0.7, z, 0, a, 0)); circles.push({ x, z, r: 1.05 });
    if (R() > 0.5) p.push(cyl(0.62, 0.62, 2.4, 8, S, x + 2, 0.5, z + 1.5, 0, R() * 3, Math.PI / 2));
  }
  for (const x of [-3.6, 3.6]) { p.push(box(1.5, 6, 1.5, S, x, 3, az + 18.5), box(1.9, 0.6, 1.9, D, x, 6, az + 18.5)); circles.push({ x, z: az + 18.5, r: 1 }); }
  p.push(box(9.2, 1.1, 1.4, S, 0, 6.8, az + 18.5, 0, 0, 0.03));
  // 왕좌
  p.push(box(5, 0.5, 3.4, D, ax, 0.25, az - 14.5), box(2.6, 1.1, 1.8, S, ax, 1, az - 14.8), box(2.6, 4.8, 0.6, S, ax, 2.6, az - 15.8), box(0.5, 1.9, 1.8, D, ax - 1.3, 1.5, az - 14.8), box(0.5, 1.9, 1.8, D, ax + 1.3, 1.5, az - 14.8)); boxes.push({ x: ax, z: az - 14.8, hx: 2.5, hz: 1.7, c: 1, s: 0, h: 4 });
  // 묘비
  for (let i = 0; i < 34; i++) {
    const a = R() * 6.28, d = 21 + R() * 13, x = ax + Math.sin(a) * d, z = az + Math.cos(a) * d; if (Math.abs(x - pathX(z)) < 3.5 || z < -90 || CAMPS.some((c) => Math.hypot(c.x - x, c.z - z) < 4)) continue;
    const y = heightAt(x, z), t = (R() - 0.5) * 0.35, ry = (R() - 0.5); p.push(box(0.95, 1.25, 0.26, S, x, y + 0.5, z, t, ry, t), box(1.25, 0.24, 0.55, D, x, y + 0.05, z, 0, ry, 0)); circles.push({ x, z, r: 0.5 });
  }
  const m = new THREE.Mesh(mergeGeometries(p), vmat()); m.castShadow = m.receiveShadow = true; scene.add(m);
  for (const [x, z, l] of [[-3.6, az + 18.5], [3.6, az + 18.5], [-9.5, az - 9, 26], [9.5, az - 9, 26], [-9.5, az + 9], [9.5, az + 9]]) {
    const top = Math.abs(x) < 4 ? 6.3 : 1.2;
    if (top < 2) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.35, 1.2, 7), std(0x3a3742)); b.position.set(x, 0.6, z); b.castShadow = true; scene.add(b); circles.push({ x, z, r: 0.6 }); }
    flame(scene, anim, x, top, z, 1, 0xa05cff, l);
  }
}

function crypt(scene) {
  // 서쪽(들판)을 바라보는 납골당 입구. 로컬 +z 방향이 정면이다
  const S = 0x837e8c, D = 0x5f5a68, p = [box(7, 0.4, 7.4, D, 0, 0.15, 0.2), box(6, 3.6, 5, S, 0, 2, -0.6), box(6.8, 0.5, 5.8, D, 0, 4, -0.6), box(2.2, 2.7, 0.3, 0x15121c, 0, 1.7, 1.95), box(3, 0.4, 0.7, D, 0, 3.25, 2)];
  const s = new THREE.Shape(); s.moveTo(-3.4, 0); s.lineTo(3.4, 0); s.lineTo(0, 1.7); s.closePath(); p.push(at(tinted(new THREE.ExtrudeGeometry(s, { depth: 5.8, bevelEnabled: false }), S), 0, 4.2, -3.5));
  for (const x of [-2.6, -1.45, 1.45, 2.6]) p.push(cyl(0.28, 0.34, 3.5, 8, 0xa19cab, x, 2, 2.6)); p.push(box(6.6, 0.45, 1.2, D, 0, 3.9, 2.6)); for (let i = 0; i < 3; i++) p.push(box(4.4 - i * 0.2, 0.16, 0.7, D, 0, 0.1 + i * 0.03, 4.2 - i * 0.2));
  for (const x of [-4.4, 4.4]) p.push(box(0.9, 1.4, 0.9, D, x, 0.7, 3.6), at(tinted(new THREE.OctahedronGeometry(0.42), 0xb8483a), x, 1.8, 3.6));
  const m = new THREE.Mesh(mergeGeometries(p), vmat()); m.castShadow = m.receiveShadow = true; m.position.set(CRYPT.x, 0, CRYPT.z); m.rotation.y = -Math.PI / 2; scene.add(m);
  boxes.push({ x: CRYPT.x + 0.4, z: CRYPT.z, hx: 2.6, hz: 3.2, c: 1, s: 0, h: 5 }); for (const z of [-4.4, 4.4]) circles.push({ x: CRYPT.x - 3.6, z: CRYPT.z + z, r: 0.65 }); for (const z of [-2.6, -1.45, 1.45, 2.6]) circles.push({ x: CRYPT.x - 2.6, z: CRYPT.z + z, r: 0.3 });
}

function forge(scene) {
  const p = [...cart(CART.x, CART.z), box(1.5, 0.35, 0.6, 0x4b4d55, 8.2, 0.95, 46.9), box(0.6, 0.6, 0.45, 0x3a3c44, 8.2, 0.55, 46.9), box(1, 0.25, 0.7, 0x4b4d55, 8.2, 0.15, 46.9), at(tinted(new THREE.ConeGeometry(0.22, 0.6, 6), 0x4b4d55), 9.2, 0.98, 46.9, 0, 0, -Math.PI / 2), box(0.12, 0.6, 0.12, 0x6b4a2e, 7.9, 1.3, 46.9, 0, 0, 1.2), box(0.34, 0.24, 0.24, 0x7a7d88, 8.15, 1.25, 46.9)];
  const m = new THREE.Mesh(mergeGeometries(p), vmat()); m.castShadow = m.receiveShadow = true; scene.add(m); circles.push({ x: 8.2, z: 46.9, r: 0.8 }, { x: CART.x, z: CART.z, r: 1.6 });
}

function flora(scene) {
  const R = rng(21), pines = [], oaks = [], dead = [], rocks = [], tufts = [], flowers = [];
  const free = (x, z, m = 0) => Math.hypot(x - VILLAGE.x, z - VILLAGE.z) > 23 + m && Math.hypot(x - ARENA.x, z - ARENA.z) > 21 + m && Math.hypot(x - POND.x, z - POND.z) > 11 + m * 0.3 && !(z < 50 && z > -62 && Math.abs(x - pathX(z)) < 3.6 + m) && !CAMPS.some((c) => Math.hypot(c.x - x, c.z - z) < 6 + m) && Math.hypot(x + 26, z - 45) > 5 + m && Math.hypot(x - CRYPT.x, z - CRYPT.z) > 8 + m && !CHESTS.some((c) => Math.hypot(c.x - x, c.z - z) < 3 + m);
  const put = (x, z) => {
    const s = 0.8 + R() * 0.65, t = { x, z, ry: R() * 6.28, s };
    if (z < -38 && R() < 0.75) dead.push(t); else (R() < 0.55 ? pines : oaks).push({ ...t, c: new THREE.Color().setHSL(0.24 + R() * 0.1, 0.42, 0.42 + R() * 0.16) });
    circles.push({ x, z, r: 0.45 * s });
  };
  for (let i = 0; i < 1500 && pines.length + oaks.length + dead.length < 330; i++) {
    const x = (R() - 0.5) * 138, z = -9 + (R() - 0.5) * 190, e = edge(x, z); if (!free(x, z, 1)) continue;
    if (R() < (e > -7 ? 0.95 : 0.16)) put(x, z);
  }
  for (let i = 0; i < 130; i++) { const x = (R() - 0.5) * 116, z = -9 + (R() - 0.5) * 165; if (!free(x, z)) continue; const s = 0.3 + R() * R() * 1.5; rocks.push({ x, z, s, ry: R() * 6, rx: R(), c: new THREE.Color(0x8b887f).multiplyScalar(0.8 + R() * 0.3) }); if (s > 0.6) circles.push({ x, z, r: s * 0.9 }); }
  for (let i = 0; i < 9000; i++) {
    const x = (R() - 0.5) * 112, z = -9 + (R() - 0.5) * 160, pd = Math.abs(x - pathX(z)); if (Math.hypot(x - ARENA.x, z - ARENA.z) < 18 || Math.hypot(x, z - 50) < 10 || (z < 50 && pd < 3) || Math.hypot(x - POND.x, z - POND.z) < 10.5) continue;
    if (Math.sin(x * 0.25) * Math.cos(z * 0.22) + R() * 1.2 < 0.5) continue;
    tufts.push({ x, z, ry: R() * 6, s: 0.7 + R() * 0.8, c: new THREE.Color(z < -45 ? 0x77705c : 0x86ad4a).multiplyScalar(0.85 + R() * 0.35) });
    if (z > -30 && R() < 0.09) flowers.push({ x: x + 0.3, z, s: 0.8 + R() * 0.5, c: new THREE.Color([0xf4e27a, 0xf3f0e8, 0xd77ba0, 0x8c9be0][Math.floor(R() * 4)]) });
  }
  const bark = 0x70502f;
  const trunkP = mergeGeometries([cyl(0.2, 0.34, 2, 6, bark, 0, 1, 0)]), trunkO = mergeGeometries([cyl(0.22, 0.38, 2.6, 6, bark, 0, 1.3, 0), cyl(0.09, 0.15, 1.3, 5, bark, 0.45, 2.3, 0, 0, 0, -0.8)]);
  const pine = mergeGeometries([[1.9, 2.3, 2.3], [1.5, 2.1, 3.6], [1.05, 1.9, 4.8]].map(([r, h, y], i) => at(new THREE.ConeGeometry(r, h, 7).toNonIndexed(), 0, y, 0, 0, i, 0)));
  const oak = mergeGeometries([[1.6, 0, 3.7, 0], [1.15, 1.1, 3.2, 0.3], [1.1, -0.9, 3.3, -0.5], [1.0, 0.1, 4.6, 0.4]].map(([r, x, y, z], i) => at(new THREE.IcosahedronGeometry(r, 1), x, y, z, i, i, 0)));
  const deadG = mergeGeometries([cyl(0.13, 0.36, 3.2, 6, 0x564a44, 0, 1.6, 0), cyl(0.05, 0.13, 1.8, 5, 0x564a44, 0.6, 2.8, 0, 0, 0, -0.8), cyl(0.04, 0.12, 1.6, 5, 0x564a44, -0.5, 3.4, 0.1, 0.2, 0, 0.7), cyl(0.04, 0.1, 1.4, 5, 0x564a44, 0, 3.4, -0.5, -0.8, 0, 0)]);
  const wood = seeThrough(vmat(), 0), leaf = seeThrough(std(0xffffff), 0.012);
  instances(scene, trunkP, wood, pines.map(({ c, ...o }) => o)); instances(scene, pine, leaf, pines); instances(scene, trunkO, wood, oaks.map(({ c, ...o }) => o)); instances(scene, oak, leaf, oaks); instances(scene, deadG, wood, dead);
  instances(scene, new THREE.DodecahedronGeometry(1, 0), std(0xffffff), rocks);
  const bl = []; for (let i = 0; i < 4; i++) bl.push(at(new THREE.ConeGeometry(0.055, 0.5, 3).toNonIndexed(), Math.cos(i * 1.6) * 0.12, 0.25, Math.sin(i * 1.6) * 0.12, Math.sin(i * 1.6) * 0.35, 0, -Math.cos(i * 1.6) * 0.35));
  instances(scene, mergeGeometries(bl), seeThrough(std(0xffffff), 0.12), tufts, false);
  instances(scene, mergeGeometries([at(new THREE.IcosahedronGeometry(0.1, 0), 0, 0.42, 0), at(new THREE.ConeGeometry(0.02, 0.42, 3).toNonIndexed(), 0, 0.2, 0)]), std(0xffffff), flowers, false);
}

export function buildWorld(root, mobile) {
  const anim = [], scene = new THREE.Group(); root.add(scene); // 던전에 들어가면 지상 전체를 숨긴다
  root.fog = new THREE.Fog(0xc9dbe0, 38, 120); root.background = new THREE.Color(0xc9dbe0);
  const hemi = new THREE.HemisphereLight(0xd6e8ff, 0x8d8362, 1.9), sun = new THREE.DirectionalLight(0xffe3b8, 2.9);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -26; sc.right = sc.top = 26; sc.near = 1; sc.far = 95; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  root.add(hemi, sun, sun.target);
  ground(scene); village(scene, anim); forge(scene); arena(scene, anim); crypt(scene); flora(scene);
  const snow = buildSnow(root, circles, boxes, instances), icy = new THREE.Color(0xcfdfec), storm = new THREE.Color(0x7f93b5);
  // 모닥불
  const logs = []; for (let i = 0; i < 5; i++) logs.push(cyl(0.12, 0.14, 1.3, 6, 0x5b3d27, 0, 0.2, 50, 1.35, i * 1.26, 0)); for (let i = 0; i < 9; i++) logs.push(at(tinted(new THREE.DodecahedronGeometry(0.24, 0), 0x86817a), Math.cos(i * 0.7) * 0.95, 0.1, 50 + Math.sin(i * 0.7) * 0.95));
  const fire = new THREE.Mesh(mergeGeometries(logs), vmat()); fire.castShadow = true; scene.add(fire); circles.push({ x: 0, z: 50, r: 0.9 }); flame(scene, anim, 0, 0.1, 50, 1.1, 0xff8a2b, 22);
  // 구름
  const cl = [], R = rng(3); for (let i = 0; i < 14; i++) { const x = (R() - 0.5) * 260, y = 42 + R() * 14, z = (R() - 0.5) * 260; for (let k = 0; k < 4; k++) cl.push({ x: x + k * 5 - 8, y: y + (k % 2) * 1.4, z: z + R() * 4, s: 3.5 + R() * 3, sy: 2 }); }
  const clouds = instances(scene, new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xf4f7f6, fog: false, transparent: true, opacity: 0.85 }), cl, false); clouds.receiveShadow = false;
  const day = new THREE.Color(0xc9dbe0), dusk = new THREE.Color(0x4b4259), dark = new THREE.Color(0x120f1b), sunD = new THREE.Color(0xffe3b8), sunN = new THREE.Color(0xb7a0e8); let gloom = 0;
  return {
    sun,
    update(t, dt, pos, cd) {
      wind.value = t; camDist.value = cd; const under = inDungeon(pos.x); const cold = inSnow(pos.x); scene.visible = !under && !cold; snow.group.visible = cold;
      const k = 0.5, sx = Math.round(pos.x / k) * k, sz = Math.round(pos.z / k) * k; sun.position.set(sx + 22, 42, sz + 18); sun.target.position.set(sx, 0, sz);
      if (under) { root.fog.color.copy(dark); root.background.copy(dark); root.fog.near = 20; root.fog.far = 52; sun.color.set(0x9aa0e0); sun.intensity = 1.35; hemi.intensity = 1.35; return; }
      if (cold) { const w = smooth(-20, -50, pos.z); snow.update(t, dt, pos); root.fog.color.lerpColors(icy, storm, w); root.background.copy(root.fog.color); root.fog.near = lerp(26, 18, w); root.fog.far = lerp(92, 66, w); sun.color.set(0xdfe9ff); sun.intensity = lerp(2.3, 1.7, w); hemi.intensity = 1.7; return; }
      for (const f of anim) f(t);
      gloom = lerp(gloom, smooth(-28, -56, pos.z), 1 - Math.exp(-2 * dt));
      root.fog.color.lerpColors(day, dusk, gloom); root.background.copy(root.fog.color); root.fog.near = lerp(38, 24, gloom); root.fog.far = lerp(120, 78, gloom);
      sun.color.lerpColors(sunD, sunN, gloom); sun.intensity = lerp(2.9, 1.7, gloom); hemi.intensity = lerp(1.9, 1.5, gloom); clouds.material.opacity = 0.85 * (1 - gloom); clouds.position.x = Math.sin(t * 0.01) * 40;
    },
  };
}
