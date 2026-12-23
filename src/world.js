import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, smooth, lerp, clamp } from './util.js';
import { VILLAGE, ARENA, POND, CAMPS, CRYPT, CHESTS, CART, SNOW, NEST, ALTAR, TRIAL, inTrial, FIRE, WAYPOINTS, inFire, STAR, inStar } from './data.js';
import { wind, camDist, std, tinted, at, box, cyl, vmat, seeThrough, flame } from './geo.js';
import { inSnow, snowHeight, buildSnow } from './snow.js';
import { fireHeight, buildFire } from './fire.js';
import { starClamp, buildStar, starGate } from './star.js';
import { prop, raw, size, cart } from './props.js';
import { inDungeon, dungeonCollide, dungeonWall } from './dungeon.js';

export const pathX = (z) => 11 * Math.sin(z * 0.07) * Math.sin(Math.PI * clamp((z + 66) / 116, 0, 1));
const edge = (x, z) => Math.max(Math.abs(x) - 54, z - 72, -z - 90);

export function heightAt(x, z) {
  if (z < -700) return 0; if (z < -250) return fireHeight(x, z); if (z > 250 || inDungeon(x)) return 0; if (inSnow(x)) return snowHeight(x, z);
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
  if (inTrial(p)) { const dx = p.x - TRIAL.x, dz = p.z - TRIAL.z, l = Math.hypot(dx, dz), m = TRIAL.r - r; if (l > m) { p.x = TRIAL.x + (dx / l) * m; p.z = TRIAL.z + (dz / l) * m; } return; }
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
  if (inStar(p)) starClamp(p, r); else if (inFire(p)) { p.x = clamp(p.x, FIRE.x - 49, FIRE.x + 49); p.z = clamp(p.z, FIRE.z - 78, FIRE.z + 62); } else if (inSnow(p.x)) { p.x = clamp(p.x, SNOW.x - 49, SNOW.x + 49); p.z = clamp(p.z, -78, 62); } else { p.x = clamp(p.x, -55, 55); p.z = clamp(p.z, -91, 73); }
}
export function insideBuilding(x, y, z) {
  if (z > 250 || z < -700) return false; if (inDungeon(x)) return y < 3 && dungeonWall(x, z);
  for (const b of boxes) {
    if (y > b.h) continue;
    const dx = x - b.x, dz = z - b.z;
    if (Math.abs(dx * b.c - dz * b.s) < b.hx + 0.3 && Math.abs(dx * b.s + dz * b.c) < b.hz + 0.3) return true;
  }
  return false;
}

// 같은 도형을 많이 놓는다. 구역(CELL)별로 나눠 화면 밖 구역은 그리지 않는다. far 가 있으면 그보다 먼 구역은 숨긴다
const CELL = 36, cells = [];
function instances(scene, geo, mat, list, shadow = true, far = 0) {
  const g = new THREE.Group(), by = new Map(), o = new THREE.Object3D(); scene.add(g);
  for (const q of list) { const k = Math.floor(q.x / CELL) + ',' + Math.floor(q.z / CELL); if (!by.has(k)) by.set(k, []); by.get(k).push(q); }
  for (const l of by.values()) {
    const m = new THREE.InstancedMesh(geo, mat, l.length);
    l.forEach((p, i) => {
      o.position.set(p.x, p.y ?? heightAt(p.x, p.z) - 0.08, p.z); o.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0); o.scale.setScalar(p.s || 1); if (p.sy) o.scale.y = p.sy;
      o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (p.c) m.setColorAt(i, p.c);
    });
    m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); m.boundingSphere.radius += 0.5; g.add(m); if (far) cells.push({ m, far, c: m.boundingSphere.center, r: m.boundingSphere.radius });
  }
  return g;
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

function village(scene, anim) {
  const m = vmat(), add = (geo) => { const v = new THREE.Mesh(geo, m); v.castShadow = v.receiveShadow = true; scene.add(v); return v; };
  // 건물: 모델, 위치, 방향(정면이 광장을 본다)
  for (const [name, x, z, ry] of [['house1', -13.6, 41, 1.1], ['smithy', 14.2, 42, -1.15], ['house2', -15.6, 54.5, 1.65], ['house2', 15.8, 55.6, -1.75], ['inn', -6.2, 66.2, 2.95], ['tower', 6.8, 65.6, -2.9]]) {
    const q = size(name); add(prop(name, x, 0, z, ry)); boxes.push({ x, z, hx: q.x / 2 - 0.35, hz: q.z / 2 - 0.45, c: Math.cos(ry), s: Math.sin(ry), h: q.y - 0.8 });
  }
  // 우물 · 노점 · 소품
  const p = [prop('well', 7, 0, 52, -1.9), prop('stand1', -8.2, 0, 48.4, 0), prop('stand2', -8.4, 0, 52.6, 0), prop('bench', -1.6, 0, 53.4, 2.75), prop('bench', 2.6, 0, 53, -2.6), prop('cauldron', -5.2, 0, 47.4, 0.4), prop('bags', -9.8, 0, 50.4, 0.6), prop('hay', 12.4, 0, 48.4, 0.3), prop('hay', 13.2, 0, 48.9, 1.1)];
  circles.push({ x: 7, z: 52, r: 1.2 }, { x: -1.6, z: 53.4, r: 0.6 }, { x: 2.6, z: 53, r: 0.6 }, { x: -5.2, z: 47.4, r: 0.55 }, { x: -9.8, z: 50.4, r: 0.6 }, { x: 12.8, z: 48.6, r: 0.75 });
  boxes.push({ x: -8.2, z: 48.4, hx: 1, hz: 1.5, c: 1, s: 0, h: 2.8 }, { x: -8.4, z: 52.6, hx: 0.6, hz: 1.4, c: 1, s: 0, h: 2.8 });
  for (const [x, z] of [[-9.5, 44.5], [-10.2, 45.4], [10, 45.6], [11, 60.4], [-11.6, 60.2]]) { p.push(prop('vbarrel', x, 0, z, x)); circles.push({ x, z, r: 0.45 }); }
  for (const [x, z, r] of [[-10.3, 46.6, 0.3], [-12.4, 59.6, 0.7], [10.3, 61.3, 1]]) { p.push(prop('vcrate', x, 0, z, r)); circles.push({ x, z, r: 0.55 }); }
  // 울타리: 북쪽 문은 비워 둔다
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2, x = Math.sin(a) * 20.5, z = 50 - Math.cos(a) * 20.5; if (Math.abs(x) < 3.6 && z < 45) continue;
    p.push(box(0.2, 1.3, 0.2, 0x6b4a2e, x, 0.6, z, 0, -a, 0), box(2.8, 0.14, 0.08, 0x86603a, x, 0.95, z, 0, -a, 0), box(2.8, 0.14, 0.08, 0x86603a, x, 0.5, z, 0, -a, 0)); circles.push({ x, z, r: 0.75 }, { x: Math.sin(a + 0.068) * 20.5, z: 50 - Math.cos(a + 0.068) * 20.5, r: 0.75 });
  }
  for (const x of [-3.3, 3.3]) { p.push(box(0.5, 4.2, 0.5, 0x5b3d27, x, 2.1, 29.8)); circles.push({ x, z: 29.8, r: 0.4 }); }
  p.push(box(8, 0.45, 0.5, 0x5b3d27, 0, 4.2, 29.8), box(3, 0.95, 0.16, 0x86603a, 0, 3.4, 29.8), box(0.08, 0.5, 0.08, 0x333333, -1.2, 3.9, 29.8), box(0.08, 0.5, 0.08, 0x333333, 1.2, 3.9, 29.8));
  add(mergeGeometries(p)).material = seeThrough(vmat(), 0); // 노점·문·울타리가 시야를 가리지 않게
  // 풍차: 경사진 땅에서 뜨지 않도록 가장 낮은 모서리에 맞춘다
  const wx = -27, wz = 45, wr = 1.9, wy = Math.min(...[[-2, -2], [2, -2], [-2, 2], [2, 2]].map(([a, b]) => heightAt(wx + a, wz + b))) - 0.05; add(prop('mill', wx, wy, wz, wr)); boxes.push({ x: wx, z: wz, hx: 2.4, hz: 2.4, c: Math.cos(wr), s: Math.sin(wr), h: wy + 9 });
  const hub = raw('blades').userData.hub, piv = new THREE.Group(), bl = new THREE.Mesh(raw('blades').clone().translate(-hub[0], -hub[1], -hub[2]), m), o = new THREE.Vector3(...hub).applyAxisAngle(new THREE.Vector3(0, 1, 0), wr); bl.castShadow = true; piv.position.set(wx + o.x, wy + o.y, wz + o.z); piv.rotation.y = wr; piv.add(bl); scene.add(piv); anim.push((t) => { bl.rotation.z = t * 0.5; });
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
  const p = [...cart(CART.x, CART.z), ...cart(FIRE.wagon.x, FIRE.wagon.z), box(0.1, 1.5, 0.1, 0x5b3d27, FIRE.wagon.x + 1.7, 0.75, FIRE.wagon.z + 0.6), box(0.75, 0.5, 0.05, 0xc8401c, FIRE.wagon.x + 1.7, 1.55, FIRE.wagon.z + 0.6), box(1.5, 0.35, 0.6, 0x4b4d55, 8.2, 0.95, 46.9), box(0.6, 0.6, 0.45, 0x3a3c44, 8.2, 0.55, 46.9), box(1, 0.25, 0.7, 0x4b4d55, 8.2, 0.15, 46.9), at(tinted(new THREE.ConeGeometry(0.22, 0.6, 6), 0x4b4d55), 9.2, 0.98, 46.9, 0, 0, -Math.PI / 2), box(0.12, 0.6, 0.12, 0x6b4a2e, 7.9, 1.3, 46.9, 0, 0, 1.2), box(0.34, 0.24, 0.24, 0x7a7d88, 8.15, 1.25, 46.9)];
  const m = new THREE.Mesh(mergeGeometries(p), vmat()); m.castShadow = m.receiveShadow = true; scene.add(m); circles.push({ x: 8.2, z: 46.9, r: 0.8 }, { x: CART.x, z: CART.z, r: 1.6 }, { x: FIRE.wagon.x, z: FIRE.wagon.z, r: 1.6 });
}

// 비룡 둥지: 타다 남은 통나무와 바위, 뼈
function nest(scene) {
  const R = rng(31), p = [], { x, z } = NEST;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28, d = 6.2 + R() * 0.8, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; if (pz > z && px < x) continue; const s = 0.7 + R() * 0.9, y = heightAt(px, pz); p.push(at(tinted(new THREE.DodecahedronGeometry(s, 0), 0x4a4048), px, y + 0.2, pz, R(), R() * 6, 0)); circles.push({ x: px, z: pz, r: s * 0.9 }); }
  for (let i = 0; i < 12; i++) { const a = R() * 6.28, px = x + Math.sin(a) * 2.6, pz = z + Math.cos(a) * 2.6; p.push(cyl(0.1, 0.15, 2 + R(), 6, 0x3b2a22, px, heightAt(px, pz) + 0.16, pz, Math.PI / 2, a + 1.57 + (R() - 0.5), 0)); }
  for (let i = 0; i < 7; i++) { const a = R() * 6.28, d = 1.5 + R() * 3.6, px = x + Math.sin(a) * d, pz = z + Math.cos(a) * d; p.push(prop('skull', px, heightAt(px, pz), pz, R() * 6, 1.1)); }
  const m = new THREE.Mesh(mergeGeometries(p), vmat()); m.castShadow = m.receiveShadow = true; scene.add(m);
}

// 시련의 제단: 계단 위에 떠 있는 수정
function altar(scene, anim) {
  const { x, z } = ALTAR, y = heightAt(x, z), p = [cyl(1.9, 2.1, 0.3, 10, 0x6c6874, x, y + 0.1, z), cyl(1.4, 1.55, 0.3, 10, 0x807b8c, x, y + 0.35, z), cyl(0.45, 0.7, 0.9, 7, 0x5c5768, x, y + 0.9, z)]; for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; p.push(cyl(0.14, 0.24, 1.9, 5, 0x807b8c, x + Math.sin(a) * 1.75, y + 0.9, z + Math.cos(a) * 1.75)); }
  const m = new THREE.Mesh(mergeGeometries(p), vmat()); m.castShadow = m.receiveShadow = true; scene.add(m); circles.push({ x, z, r: 1.7 });
  const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.5), new THREE.MeshStandardMaterial({ color: 0xa58bff, emissive: 0x5a3fd0, flatShading: true, roughness: 0.2 })); c.scale.y = 1.7; c.position.set(x, y + 2.4, z); scene.add(c); anim.push((t) => { c.rotation.y = t; c.position.y = y + 2.4 + Math.sin(t * 1.5) * 0.15; });
}

// 들판의 이정표 모닥불(빠른 이동 지점)
function beacons(scene, anim) {
  for (const { x, z } of WAYPOINTS.filter((w) => w.field)) {
    const y = heightAt(x, z), p = [box(0.16, 2.2, 0.16, 0x5b3d27, x + 1.3, y + 1.1, z), box(1.1, 0.34, 0.07, 0x86603a, x + 1.45, y + 1.9, z), box(0.9, 0.3, 0.07, 0x9a7048, x + 1.15, y + 1.5, z, 0, 0.5, 0)]; for (let i = 0; i < 9; i++) p.push(at(tinted(new THREE.DodecahedronGeometry(0.24, 0), 0x86817a), x + Math.cos(i * 0.7) * 0.85, y + 0.1, z + Math.sin(i * 0.7) * 0.85)); for (let i = 0; i < 4; i++) p.push(cyl(0.1, 0.12, 1.1, 6, 0x4b3222, x, y + 0.2, z, 1.35, i * 1.57, 0));
    const m = new THREE.Mesh(mergeGeometries(p), vmat()); m.castShadow = m.receiveShadow = true; scene.add(m); circles.push({ x, z, r: 0.85 }, { x: x + 1.3, z, r: 0.25 }); flame(scene, anim, x, y + 0.1, z, 0.9, 0x5fb8ff);
  }
}

function flora(scene, mobile) {
  const R = rng(21), pines = [], oaks = [], dead = [], rocks = [], tufts = [], flowers = [];
  const free = (x, z, m = 0) => Math.hypot(x - VILLAGE.x, z - VILLAGE.z) > 23 + m && Math.hypot(x - ARENA.x, z - ARENA.z) > 21 + m && Math.hypot(x - POND.x, z - POND.z) > 11 + m * 0.3 && !(z < 50 && z > -62 && Math.abs(x - pathX(z)) < 3.6 + m) && !CAMPS.some((c) => Math.hypot(c.x - x, c.z - z) < 6 + m) && Math.hypot(x + 27, z - 45) > 7 + m && Math.hypot(x - CRYPT.x, z - CRYPT.z) > 8 + m && !CHESTS.some((c) => Math.hypot(c.x - x, c.z - z) < 3 + m);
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
  for (const l of [pines, oaks, dead, rocks, tufts, flowers, circles]) for (let i = l.length - 1; i >= 0; i--) if ([ALTAR, STAR.gate, ...WAYPOINTS.filter((w) => w.field).flatMap((w) => [w, { x: w.at.x, z: w.at.z + 7, r: 8 }])].some((q) => Math.hypot(l[i].x - q.x, l[i].z - q.z) < (q.r || 4))) l.splice(i, 1); // 제단·이정표 자리와 도착 시점의 카메라 자리 비우기
  const bark = 0x70502f;
  const trunkP = mergeGeometries([cyl(0.2, 0.34, 2, 6, bark, 0, 1, 0)]), trunkO = mergeGeometries([cyl(0.22, 0.38, 2.6, 6, bark, 0, 1.3, 0), cyl(0.09, 0.15, 1.3, 5, bark, 0.45, 2.3, 0, 0, 0, -0.8)]);
  const pine = mergeGeometries([[1.9, 2.3, 2.3], [1.5, 2.1, 3.6], [1.05, 1.9, 4.8]].map(([r, h, y], i) => at(new THREE.ConeGeometry(r, h, 7).toNonIndexed(), 0, y, 0, 0, i, 0)));
  const oak = mergeGeometries([[1.6, 0, 3.7, 0], [1.15, 1.1, 3.2, 0.3], [1.1, -0.9, 3.3, -0.5], [1.0, 0.1, 4.6, 0.4]].map(([r, x, y, z], i) => at(new THREE.IcosahedronGeometry(r, 1), x, y, z, i, i, 0)));
  const deadG = mergeGeometries([cyl(0.13, 0.36, 3.2, 6, 0x564a44, 0, 1.6, 0), cyl(0.05, 0.13, 1.8, 5, 0x564a44, 0.6, 2.8, 0, 0, 0, -0.8), cyl(0.04, 0.12, 1.6, 5, 0x564a44, -0.5, 3.4, 0.1, 0.2, 0, 0.7), cyl(0.04, 0.1, 1.4, 5, 0x564a44, 0, 3.4, -0.5, -0.8, 0, 0)]);
  const wood = seeThrough(vmat(), 0), leaf = seeThrough(std(0xffffff), 0.012);
  instances(scene, trunkP, wood, pines.map(({ c, ...o }) => o)); instances(scene, pine, leaf, pines); instances(scene, trunkO, wood, oaks.map(({ c, ...o }) => o)); instances(scene, oak, leaf, oaks); instances(scene, deadG, wood, dead);
  instances(scene, new THREE.DodecahedronGeometry(1, 0), std(0xffffff), rocks);
  const bl = []; for (let i = 0; i < 4; i++) bl.push(at(new THREE.ConeGeometry(0.055, 0.5, 3).toNonIndexed(), Math.cos(i * 1.6) * 0.12, 0.25, Math.sin(i * 1.6) * 0.12, Math.sin(i * 1.6) * 0.35, 0, -Math.cos(i * 1.6) * 0.35));
  return [instances(scene, mergeGeometries(bl), seeThrough(std(0xffffff), 0.12), tufts, false, mobile ? 40 : 80),
  instances(scene, mergeGeometries([at(new THREE.IcosahedronGeometry(0.1, 0), 0, 0.42, 0), at(new THREE.ConeGeometry(0.02, 0.42, 3).toNonIndexed(), 0, 0.2, 0)]), std(0xffffff), flowers, false, mobile ? 45 : 80)];
}

export function buildWorld(root, mobile) {
  const anim = [], scene = new THREE.Group(); root.add(scene); // 던전에 들어가면 지상 전체를 숨긴다
  root.fog = new THREE.Fog(0xc9dbe0, 38, 120); root.background = new THREE.Color(0xc9dbe0);
  const hemi = new THREE.HemisphereLight(0xd6e8ff, 0x8d8362, 1.9), sun = new THREE.DirectionalLight(0xffe3b8, 2.9);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -26; sc.right = sc.top = 26; sc.near = 1; sc.far = 95; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  root.add(hemi, sun, sun.target); const sunP = new THREE.Vector3(22, 42, 18), sunX = new THREE.Vector3(0, 1, 0).cross(sunP).normalize(), sunY = sunP.clone().cross(sunX).normalize();
  ground(scene); village(scene, anim); forge(scene); arena(scene, anim); crypt(scene); nest(scene); const grass = flora(scene, mobile); altar(scene, anim); beacons(scene, anim);
  const snow = buildSnow(root, circles, boxes, instances), gorge = buildFire(root, circles, boxes, instances), sky = buildStar(root, circles, instances), gate = starGate(STAR.gate.x, STAR.gate.z, -0.5), icy = new THREE.Color(0xcfdfec), storm = new THREE.Color(0x7f93b5);
  gate.group.visible = false; gate.group.position.y = heightAt(STAR.gate.x, STAR.gate.z); scene.add(gate.group); anim.push(gate.tick);
  // 모닥불
  const logs = []; for (let i = 0; i < 5; i++) logs.push(cyl(0.12, 0.14, 1.3, 6, 0x5b3d27, 0, 0.2, 50, 1.35, i * 1.26, 0)); for (let i = 0; i < 9; i++) logs.push(at(tinted(new THREE.DodecahedronGeometry(0.24, 0), 0x86817a), Math.cos(i * 0.7) * 0.95, 0.1, 50 + Math.sin(i * 0.7) * 0.95));
  const fire = new THREE.Mesh(mergeGeometries(logs), vmat()); fire.castShadow = true; scene.add(fire); circles.push({ x: 0, z: 50, r: 0.9 }); flame(scene, anim, 0, 0.1, 50, 1.1, 0xff8a2b, 22);
  // 구름
  const cl = [], R = rng(3); for (let i = 0; i < 14; i++) { const x = (R() - 0.5) * 260, y = 42 + R() * 14, z = (R() - 0.5) * 260; for (let k = 0; k < 4; k++) cl.push({ x: x + k * 5 - 8, y: y + (k % 2) * 1.4, z: z + R() * 4, s: 3.5 + R() * 3, sy: 2 }); }
  const cloudM = new THREE.MeshBasicMaterial({ color: 0xf4f7f6, fog: false, transparent: true, opacity: 0.85 }), clouds = instances(scene, new THREE.IcosahedronGeometry(1, 1), cloudM, cl, false);
  const day = new THREE.Color(0xc9dbe0), dusk = new THREE.Color(0x4b4259), dark = new THREE.Color(0x120f1b), sunD = new THREE.Color(0xffe3b8), sunN = new THREE.Color(0xb7a0e8); let gloom = 0;
  return {
    sun, gate: gate.group, detail(k) { sun.castShadow = k < 2; for (const m of grass) m.visible = k < 1; }, // 0 전부, 1 풀 끔, 2 풀·그림자 끔
    update(t, dt, pos, cd) {
      wind.value = t; camDist.value = cd; const under = inDungeon(pos.x); const cold = inSnow(pos.x), trial = inTrial(pos), hot = inFire(pos), star = inStar(pos); gorge.group.visible = hot; sky.group.visible = star; scene.visible = !under && !cold && !trial && !hot && !star; snow.group.visible = cold;
      /* 그림자 한 칸 단위로 옮겨 걸을 때 그림자 가장자리가 떨리지 않게 한다 */ const px = 52 / sun.shadow.mapSize.x, P = sun.target.position.set(pos.x, 0, pos.z), a = P.dot(sunX), b = P.dot(sunY); P.addScaledVector(sunX, Math.round(a / px) * px - a).addScaledVector(sunY, Math.round(b / px) * px - b); sun.position.copy(P).add(sunP);
      if (star) { sky.update(t, dt, pos); root.fog.color.set(0x16122e); root.background.copy(root.fog.color); root.fog.near = 40; root.fog.far = 130; sun.color.set(0xcfc4ff); sun.intensity = 2.5; hemi.intensity = 2.1; return; }
      if (hot) { const w = smooth(FIRE.z - 20, FIRE.z - 48, pos.z); gorge.update(t, dt, pos); root.fog.color.set(0x6b3a34).lerp(dark, w * 0.45); root.background.copy(root.fog.color); root.fog.near = lerp(28, 22, w); root.fog.far = lerp(95, 78, w); sun.color.set(0xffc09a); sun.intensity = 2.6; hemi.intensity = 2; return; }
      if (trial) { root.fog.color.set(0x1d1838); root.background.copy(root.fog.color); root.fog.near = 34; root.fog.far = 95; sun.color.set(0xc9c0ff); sun.intensity = 2.3; hemi.intensity = 1.9; return; }
      if (under) { root.fog.color.copy(dark); root.background.copy(dark); root.fog.near = 20; root.fog.far = 52; sun.color.set(0x9aa0e0); sun.intensity = 1.7; hemi.intensity = 1.9; return; }
      if (cold) { const w = smooth(-20, -50, pos.z); snow.update(t, dt, pos); root.fog.color.lerpColors(icy, storm, w); root.background.copy(root.fog.color); root.fog.near = lerp(26, 18, w); root.fog.far = lerp(92, 66, w); sun.color.set(0xdfe9ff); sun.intensity = lerp(2.3, 1.7, w); hemi.intensity = 1.7; return; }
      for (const f of anim) f(t); for (const q of cells) q.m.visible = Math.hypot(q.c.x - pos.x, q.c.z - pos.z) - q.r < q.far;
      gloom = lerp(gloom, smooth(-28, -56, pos.z), 1 - Math.exp(-2 * dt));
      root.fog.color.lerpColors(day, dusk, gloom); root.background.copy(root.fog.color); root.fog.near = lerp(38, 24, gloom); root.fog.far = lerp(120, 78, gloom);
      sun.color.lerpColors(sunD, sunN, gloom); sun.intensity = lerp(2.9, 1.7, gloom); hemi.intensity = lerp(1.9, 1.5, gloom); cloudM.opacity = 0.85 * (1 - gloom); clouds.position.x = Math.sin(t * 0.01) * 40;
    },
  };
}
