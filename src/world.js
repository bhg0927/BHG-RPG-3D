import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { rng, smooth, lerp, clamp } from './util.js';
import { FIELD, FARM, HILL, LAKE, FOREST, OLDTOWN, STONES, HERBS, VILLAGE, ARENA, CAMPS, CRYPT, CHESTS, CART, NEST, ALTAR, TRIAL, inTrial, FIRE, WAYPOINTS, inDungeon, EAST, AWAY, STAR, inStar, CLEAR } from './data.js';
import { wind, camDist, std, tinted, at, box, cyl, vmat, seeThrough, flame } from './geo.js';
import { snowRoad, snowHeight, snowPaint, buildSnow } from './snow.js';
import { fireRoad, lavaAt, fireHeight, firePaint, buildFire } from './fire.js';
import { starClamp, buildStar, starGate } from './star.js';
import { buildForts } from './forts.js';
import { confine, buildGates, passDist } from './pass.js';
import { prop, raw, size, cart } from './props.js';
import { dungeonCollide, dungeonWall } from './dungeon.js';
import { fieldHeight, groundHeight, fieldPaint, buildField, drawFieldMap, edge, pathX, roadDist, riverDist } from './field.js';
import { addCell, cullCells, offRoad, Grid } from './terrain.js';
import { SUN, U, buildSky, pointMat } from './look.js';
import { fernGeo, leafGeo, bladeGeo, grassMat, buildLawn, flowerGeo, pineGeo, oakGeo, rockGeo, leafy } from './nature.js';

// 산줄기(125~145m)에서 들판과 옆 지역의 땅 높이·색을 섞어 이음새 없이 잇는다
const mix = (x) => smooth(125, 145, Math.abs(x)), side = (x, a, b) => (x < 0 ? a : b), tone = new THREE.Color();
const ground = (x, z) => { const k = mix(x); return k <= 0 ? groundHeight(x, z) : lerp(k < 1 ? groundHeight(x, z) : 0, side(x, snowHeight, fireHeight)(x, z), k); };
const paint = (c, x, z) => { const k = mix(x); if (k < 1) fieldPaint(c, x, z); if (k > 0) { side(x, snowPaint, firePaint)(tone, x, z); if (k < 1) c.lerp(tone, k); else c.copy(tone); } };
const toRoad = (x, z) => Math.min(roadDist(x, z), side(x, snowRoad, fireRoad)(x, z));
export function heightAt(x, z) { return Math.abs(z) > AWAY || inDungeon(x) ? 0 : Math.abs(x) < FIELD.x ? fieldHeight(x, z) : ground(x, z); }

// ── 충돌: 원과 회전 박스 ──
const circles = [], boxes = []; let gridC = new Grid([]), gridB = new Grid([]); // 지형을 다 만든 뒤 칸별 목록으로 정리한다
export function collide(p, r) {
  if (inTrial(p)) { const dx = p.x - TRIAL.x, dz = p.z - TRIAL.z, l = Math.hypot(dx, dz), m = TRIAL.r - r; if (l > m) { p.x = TRIAL.x + (dx / l) * m; p.z = TRIAL.z + (dz / l) * m; } return; }
  if (inDungeon(p.x)) return dungeonCollide(p, r);
  for (const c of gridC.near(p.x, p.z)) {
    const dx = p.x - c.x, dz = p.z - c.z, m = c.r + r, d = dx * dx + dz * dz;
    if (d < m * m) { const l = Math.sqrt(d) || 0.001; p.x = c.x + (dx / l) * m; p.z = c.z + (dz / l) * m; }
  }
  for (const b of gridB.near(p.x, p.z)) {
    const dx = p.x - b.x, dz = p.z - b.z;
    let lx = dx * b.c - dz * b.s, lz = dx * b.s + dz * b.c;
    const hx = b.hx + r, hz = b.hz + r;
    if (Math.abs(lx) < hx && Math.abs(lz) < hz) {
      if (hx - Math.abs(lx) < hz - Math.abs(lz)) lx = Math.sign(lx || 1) * hx; else lz = Math.sign(lz || 1) * hz;
      p.x = b.x + lx * b.c + lz * b.s; p.z = b.z - lx * b.s + lz * b.c;
    }
  }
  if (inStar(p)) starClamp(p, r); else confine(p);
}
export function insideBuilding(x, y, z) {
  if (Math.abs(z) > AWAY) return false; if (inDungeon(x)) return y < 3 && dungeonWall(x, z);
  for (const b of gridB.near(x, z)) {
    if (y > b.h) continue;
    const dx = x - b.x, dz = z - b.z;
    if (Math.abs(dx * b.c - dz * b.s) < b.hx + 0.3 && Math.abs(dx * b.s + dz * b.c) < b.hz + 0.3) return true;
  }
  return false;
}

// 같은 도형을 많이 놓는다. 구역(CELL)별로 나눠 화면 밖 구역은 그리지 않는다. far 가 있으면 그보다 먼 구역은 숨긴다
const CELL = 36;
function instances(scene, geo, mat, list, shadow = true, far = 0) {
  const g = new THREE.Group(), by = new Map(), o = new THREE.Object3D(); scene.add(g);
  for (const q of list) { const k = Math.floor(q.x / CELL) + ',' + Math.floor(q.z / CELL); if (!by.has(k)) by.set(k, []); by.get(k).push(q); }
  for (const l of by.values()) {
    const m = new THREE.InstancedMesh(geo, mat, l.length);
    l.forEach((p, i) => {
      o.position.set(p.x, p.y ?? heightAt(p.x, p.z) - 0.08, p.z); o.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0); o.scale.setScalar(p.s || 1); if (p.sy) o.scale.y = p.sy;
      o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (p.c) m.setColorAt(i, p.c);
    });
    m.castShadow = shadow; m.receiveShadow = true; m.computeBoundingSphere(); m.boundingSphere.radius += 0.5; g.add(m); if (mat.fog) addCell(m, scene, far); // 구름처럼 안개를 받지 않는 것은 숨기지 않는다
  }
  return g;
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
    const a = R() * 6.28, d = 21 + R() * 13, x = ax + Math.sin(a) * d, z = az + Math.cos(a) * d; if (Math.abs(x - pathX(z)) < 3.5 || z < FIELD.north || CAMPS.some((c) => Math.hypot(c.x - x, c.z - z) < 4)) continue;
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
function beacons(scene, anim, reg) {
  for (const { x, z } of WAYPOINTS.filter((w) => (w.field ? 'field' : w.reg) === reg)) {
    const y = heightAt(x, z), p = [box(0.16, 2.2, 0.16, 0x5b3d27, x + 1.3, y + 1.1, z), box(1.1, 0.34, 0.07, 0x86603a, x + 1.45, y + 1.9, z), box(0.9, 0.3, 0.07, 0x9a7048, x + 1.15, y + 1.5, z, 0, 0.5, 0)]; for (let i = 0; i < 9; i++) p.push(at(tinted(new THREE.DodecahedronGeometry(0.24, 0), 0x86817a), x + Math.cos(i * 0.7) * 0.85, y + 0.1, z + Math.sin(i * 0.7) * 0.85)); for (let i = 0; i < 4; i++) p.push(cyl(0.1, 0.12, 1.1, 6, 0x4b3222, x, y + 0.2, z, 1.35, i * 1.57, 0));
    const m = new THREE.Mesh(mergeGeometries(p), vmat()); m.castShadow = m.receiveShadow = true; scene.add(m); circles.push({ x, z, r: 0.85 }, { x: x + 1.3, z, r: 0.25 }); flame(scene, anim, x, y + 0.1, z, 0.9, 0x5fb8ff);
  }
}

function flora(scene, mobile) {
  const R = rng(21), pines = [], oaks = [], dead = [], rocks = [], tufts = [], flowers = [];
  // 나무와 바위를 두지 않는 자리
  const keep = new Grid([{ ...VILLAGE, r: 23 }, { ...ARENA, r: 21 }, { ...CRYPT, r: 8 }, { ...FARM, r: 22 }, { ...OLDTOWN, r: 20 }, { ...HILL, r: 12 }, { ...STONES, r: 13 }, { ...LAKE, r: LAKE.r + 2 }, { x: -27, z: 45, r: 7 }, ...CLEAR, ...CAMPS.map((c) => ({ ...c, r: 6 })), ...CHESTS.map((c) => ({ ...c, r: 3 })), ...HERBS.map((c) => ({ ...c, r: 1.5 }))]);
  const bare = offRoad(paint), turf = (x, z, k) => { const c = new THREE.Color(); bare(c, x, z); return c.multiplyScalar(k); };
  const free = (x, z, m = 0) => roadDist(x, z) > 3.6 + m && riverDist(x, z) > 6.5 + m && passDist(x, z) > 9 && !keep.near(x, z).some((c) => Math.hypot(c.x - x, c.z - z) < c.r + m), W = FIELD.x * 2, L = FIELD.south - FIELD.north, mid = (FIELD.south + FIELD.north) / 2;
  const put = (x, z) => {
    const s = 0.8 + R() * 0.65, t = { x, z, ry: R() * 6.28, s };
    if (z < -140 && R() < 0.75) dead.push(t); else (R() < 0.55 ? pines : oaks).push({ ...t, c: new THREE.Color().setHSL(0.2 + R() * 0.12, 0.5, 0.27 + R() * 0.13) });
    circles.push({ x, z, r: 0.45 * s });
  };
  for (let i = 0; i < 5600; i++) {
    const x = (R() - 0.5) * (W + 28), z = mid + (R() - 0.5) * (L + 28), e = edge(x, z); if (!free(x, z, 1)) continue;
    if (R() < (e > -7 ? 0.7 : Math.hypot(x - FOREST.x, z - FOREST.z) < 32 ? 0.8 : 0.13)) put(x, z);
  }
  for (let i = 0; i < 500; i++) { const x = (R() - 0.5) * (W + 6), z = mid + (R() - 0.5) * (L + 6); if (!free(x, z)) continue; const s = 0.3 + R() * R() * 1.5; rocks.push({ x, z, s, ry: R() * 6, rx: R(), c: new THREE.Color(0x8b887f).multiplyScalar(0.8 + R() * 0.3) }); if (s > 0.6) circles.push({ x, z, r: s * 0.9 }); }
  for (let i = 0; i < 34000; i++) {
    const x = (R() - 0.5) * (W + 2), z = mid + (R() - 0.5) * (L - 4); if (Math.hypot(x - ARENA.x, z - ARENA.z) < 18 || Math.hypot(x, z - 50) < 10 || roadDist(x, z) < 2.8 || riverDist(x, z) < 6 || Math.hypot(x - LAKE.x, z - LAKE.z) < LAKE.r + 1.5) continue;
    if (Math.abs(x - FARM.x) < 14 && Math.abs(z - FARM.z) < 11) continue; // 밀은 따로 심는다
    if (Math.sin(x * 0.25) * Math.cos(z * 0.22) + R() * 1.2 < 0.5) continue;
    tufts.push({ x, z, ry: R() * 6, s: 0.7 + R() * 0.8, c: turf(x, z, 0.95 + R() * 0.3) });
    if (z > -110 && R() < 0.09) flowers.push({ x: x + 0.3, z, s: 0.8 + R() * 0.5, c: new THREE.Color([0xffdc4a, 0xffffff, 0xf27aa8, 0x8a9cff][Math.floor(R() * 4)]) });
  }
  for (let x = -12.5; x <= 12.5; x += 0.62) for (let z = -9.5; z <= 9.5; z += 0.95) if (Math.hypot(x - 2, z) > 1.2 && R() < 0.93) tufts.push({ x: FARM.x + x + R() * 0.3, z: FARM.z + z + R() * 0.3, ry: R() * 6, s: 1.5 + R() * 0.5, sy: 2.5 + R() * 0.7, c: new THREE.Color(0xe2ae3c).multiplyScalar(0.8 + R() * 0.3) });
  for (const l of [pines, oaks, dead, rocks, tufts, flowers, circles]) for (let i = l.length - 1; i >= 0; i--) if ([ALTAR, STAR.gate, ...WAYPOINTS.filter((w) => w.field).flatMap((w) => [w, { x: w.at.x, z: w.at.z + 7, r: 8 }])].some((q) => Math.hypot(l[i].x - q.x, l[i].z - q.z) < (q.r || 4))) l.splice(i, 1); // 제단·이정표 자리와 도착 시점의 카메라 자리 비우기
  const litter = []; { // 길가 자갈, 낙엽, 고사리
    const Q = rng(77), FERN = new THREE.Color(0.82, 1.08, 0.72), peb = [], fern = [], leafs = [], near = [...oaks, ...pines]; for (let i = 0; i < (mobile ? 30000 : 60000); i++) { const x = (Q() - 0.5) * W, z = mid + (Q() - 0.5) * L, d = roadDist(x, z), a = Q(), b = Q(); if (riverDist(x, z) < 5) { if (riverDist(x, z) > 3.6 && a < 0.6) peb.push({ x, z, s: 0.05 + b * b * 0.2, ry: a * 6, rx: b, c: new THREE.Color(0xa09a8c).multiplyScalar(0.7 + Q() * 0.5) }); continue; } if (d > 1.7 && d < 3 && a < 0.5) peb.push({ x, z, s: 0.09 + b * b * b * 0.3, ry: a * 12, rx: b * 2, c: new THREE.Color(0x9c9484).multiplyScalar(0.7 + Q() * 0.5) }); }
    for (const t of near) { const n = 1 + Math.floor(Q() * 3); for (let i = 0; i < n; i++) { const a = Q() * 6.28, r = 0.7 + Q() * 1.5, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r; if (roadDist(x, z) > 3 && riverDist(x, z) > 6) fern.push({ x, z, s: 1 + Q() * 0.8, ry: a, c: turf(x, z, 1.25 + Q() * 0.45).multiply(FERN) }); } }
    for (const t of oaks) for (let i = 0; i < 9; i++) { const a = Q() * 6.28, r = 0.6 + Q() * 2.8, x = t.x + Math.cos(a) * r, z = t.z + Math.sin(a) * r; leafs.push({ x, z, s: 0.8 + Q() * 0.7, ry: a * 3, c: new THREE.Color([0xe09a34, 0xc8642e, 0xeac050, 0xb09a44][Math.floor(Q() * 4)]).multiplyScalar(1.5) }); }
    for (const q of peb) q.y = heightAt(q.x, q.z) - q.s * 0.2; for (const q of leafs) q.y = heightAt(q.x, q.z) + 0.02; for (const q of fern) q.y = heightAt(q.x, q.z) - 0.02;
    litter.push(instances(scene, rockGeo(), std(0xffffff, { vertexColors: true }), peb, false, mobile ? 26 : 60), instances(scene, fernGeo(), grassMat(), fern, false, mobile ? 32 : 70), instances(scene, leafGeo(), std(0xffffff, { vertexColors: true, side: THREE.DoubleSide }), leafs, false, mobile ? 22 : 45));
  }
  drawFieldMap([...pines, ...oaks, ...dead], ground, paint);
  const bark = 0x70502f;
  const trunkP = mergeGeometries([cyl(0.2, 0.34, 2, 6, bark, 0, 1, 0)]), trunkO = mergeGeometries([cyl(0.22, 0.38, 2.6, 6, bark, 0, 1.3, 0), cyl(0.09, 0.15, 1.3, 5, bark, 0.45, 2.3, 0, 0, 0, -0.8)]);
  const pine = pineGeo(mobile), oak = oakGeo(mobile);
  const deadG = mergeGeometries([cyl(0.13, 0.36, 3.2, 6, 0x564a44, 0, 1.6, 0), cyl(0.05, 0.13, 1.8, 5, 0x564a44, 0.6, 2.8, 0, 0, 0, -0.8), cyl(0.04, 0.12, 1.6, 5, 0x564a44, -0.5, 3.4, 0.1, 0.2, 0, 0.7), cyl(0.04, 0.1, 1.4, 5, 0x564a44, 0, 3.4, -0.5, -0.8, 0, 0)]);
  const wood = seeThrough(vmat(), 0), leaf = leafy(seeThrough(std(0xffffff, { vertexColors: true, flatShading: false }), 0.012));
  instances(scene, trunkP, wood, pines.map(({ c, ...o }) => o)); instances(scene, pine, leaf, pines); instances(scene, trunkO, wood, oaks.map(({ c, ...o }) => o)); instances(scene, oak, leaf, oaks); instances(scene, deadG, wood, dead);
  instances(scene, rockGeo(), std(0xffffff, { vertexColors: true }), rocks);
  return [...litter, instances(scene, bladeGeo(5), grassMat(), tufts, false, mobile ? 40 : 80), instances(scene, flowerGeo(), grassMat(), flowers, false, mobile ? 45 : 80)];
}

export function buildWorld(root, mobile) {
  const anim = [], scene = new THREE.Group(); root.add(scene); // 던전에 들어가면 지상 전체를 숨긴다
  root.fog = new THREE.Fog(0xc9dbe0, 38, 120); root.background = new THREE.Color(0xc9dbe0);
  const hemi = new THREE.HemisphereLight(0xc2dcff, 0x8a7a52, 1.9), sun = new THREE.DirectionalLight(0xffe3b8, 2.9);
  sun.castShadow = true; sun.shadow.mapSize.setScalar(mobile ? 1024 : 2048); const sc = sun.shadow.camera; sc.left = sc.bottom = -26; sc.right = sc.top = 26; sc.near = 1; sc.far = 95; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  root.add(hemi, sun, sun.target); const sunP = SUN.clone().setLength(52), sunX = new THREE.Vector3(0, 1, 0).cross(sunP).normalize(), sunY = sunP.clone().cross(sunX).normalize();
  buildSky(root, mobile); buildField(scene, circles, boxes, ground, paint, toRoad); const gates = buildGates(scene, boxes, heightAt); village(scene, anim); forge(scene); arena(scene, anim); crypt(scene); nest(scene); const grass = flora(scene, mobile); altar(scene, anim); beacons(scene, anim, 'field'); const lawn = buildLawn(scene, mobile, heightAt, offRoad(paint), (x, z) => roadDist(x, z) > 2.5 && riverDist(x, z) > 5.6 && Math.abs(x) < FIELD.x + 8); grass.push(lawn.mesh);
  const snow = buildSnow(root, circles, boxes, instances, ground, paint, toRoad, mobile), gorge = buildFire(root, circles, boxes, instances, ground, paint, toRoad); beacons(snow.group, snow.anim, 'snow'); beacons(gorge.group, gorge.anim, 'fire');
  const isles = buildStar(root, circles, instances), gate = starGate(STAR.gate.x, STAR.gate.z, -0.5); gate.group.visible = false; gate.group.position.y = heightAt(STAR.gate.x, STAR.gate.z); scene.add(gate.group); anim.push(gate.tick);
  buildForts(scene, anim, circles, 'field', heightAt, (x, z) => roadDist(x, z) > 2.6 && riverDist(x, z) > 6); buildForts(snow.group, snow.anim, circles, 'snow', heightAt, (x, z) => snowRoad(x, z) > 2.6); buildForts(gorge.group, gorge.anim, circles, 'fire', heightAt, (x, z) => fireRoad(x, z) > 2.6 && !lavaAt({ x, z }));
  // 모닥불
  const logs = []; for (let i = 0; i < 5; i++) logs.push(cyl(0.12, 0.14, 1.3, 6, 0x5b3d27, 0, 0.2, 50, 1.35, i * 1.26, 0)); for (let i = 0; i < 9; i++) logs.push(at(tinted(new THREE.DodecahedronGeometry(0.24, 0), 0x86817a), Math.cos(i * 0.7) * 0.95, 0.1, 50 + Math.sin(i * 0.7) * 0.95));
  const fire = new THREE.Mesh(mergeGeometries(logs), vmat()); fire.castShadow = true; scene.add(fire); circles.push({ x: 0, z: 50, r: 0.9 }); flame(scene, anim, 0, 0.1, 50, 1.1, 0xff8a2b, 22);
  // 들판의 꽃가루. 해 질 녘 폐허에서는 반딧불이 된다
  const MN = mobile ? 60 : 140, MR = rng(3), mp = new Float32Array(MN * 3).map(() => MR() * 36), mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(mp, 3)); const mote = new THREE.Points(mg, pointMat(0xffffff, 0.1, 0.8)), DAY = new THREE.Color(1.5, 1.35, 0.95), FLY = new THREE.Color(1.5, 2.4, 0.5); mote.frustumCulled = false; scene.add(mote);
  const wrap = (v) => ((v % 36) + 36) % 36, motes = (t, dt, pos, g) => { mote.material.color.lerpColors(DAY, FLY, g); mote.material.size = 0.09 + g * 0.07; for (let i = 0; i < MN; i++) { const k = i * 3; mp[k] = pos.x - 18 + wrap(mp[k] + (0.35 + Math.sin(t * 0.7 + i) * 0.5) * dt - pos.x + 18); mp[k + 1] = pos.y + 0.3 + (((i * 0.37) % 1) * 4.5 + Math.sin(t * 0.8 + i * 1.7) * 0.4); mp[k + 2] = pos.z - 18 + wrap(mp[k + 2] + Math.cos(t * 0.6 + i * 2) * 0.45 * dt - pos.z + 18); } mg.attributes.position.needsUpdate = true; };
  // 날씨: 지평선(안개) 색, 안개 시작·끝, 햇빛 색·세기, 주변 빛 세기, 하늘 꼭대기 색, 구름, 먼 산, 해무리, 은하수
  const mood = (c, near, far, s, si, hi, top = 0, cloud = 0, ridge = 0, glow = 0, night = 0) => ({ c: new THREE.Color(c), near, far, s: new THREE.Color(s), si, hi, top: new THREE.Color(top), cloud, ridge, glow, night }), blend = (o, a, b, k) => { for (const q of ['c', 's', 'top']) o[q].lerpColors(a[q], b[q], k); for (const q of ['near', 'far', 'si', 'hi', 'cloud', 'ridge', 'glow', 'night']) o[q] = lerp(a[q], b[q], k); };
  const MOOD = {
    day: mood(0xbcc8cd, 38, 124, 0xffd2a0, 3.3, 1.65, 0x4a7499, 1.15, 1, 1), dusk: mood(0x6b5575, 26, 86, 0xffb48c, 2.5, 2, 0x2c2a55, 0.7, 1, 0.6, 0.25),
    snow: mood(0xd3e2f0, 30, 98, 0xffecd6, 2.5, 1.6, 0x4a8fd6, 0.8, 1, 0.8), storm: mood(0x8398bb, 20, 70, 0xd4e2ff, 1.9, 1.6, 0x4a608c, 1, 0.5, 0.15),
    fire: mood(0x9c4a30, 30, 100, 0xffb884, 3.3, 2.5, 0x35202e, 0.75, 1, 0.5), ash: mood(0x5c2a24, 24, 82, 0xffa874, 3.1, 2.5, 0x1d141f, 0.8, 1, 0.3),
    star: mood(0x1c1740, 44, 140, 0xdcd4ff, 2.9, 2.1, 0x080617, 0, 0, 0, 1), trial: mood(0x2a2352, 36, 100, 0xc9c0ff, 2.7, 1.7, 0x0c0920, 0, 0, 0, 1), under: mood(0x120f1b, 20, 52, 0x9aa0e0, 1.9, 1.7, 0x120f1b) };
  const A = mood(0, 0, 0, 0, 0, 0), B = mood(0, 0, 0, 0, 0, 0), SEAM = EAST, SIGHT = 46; let gloom = 0, haze = 1;
  const sky = (m) => { U.uHor.value.copy(m.c); U.uTop.value.copy(m.top); U.uSunC.value.copy(m.s); U.uCloud.value = m.cloud; U.uRidge.value = m.ridge; U.uGlow.value = m.glow; U.uNight.value = m.night; root.fog.color.copy(m.c); root.background.copy(m.c); root.fog.near = m.near * haze; root.fog.far = m.far * haze; sun.color.copy(m.s); sun.intensity = m.si; hemi.intensity = m.hi; };
  gridC = new Grid(circles); gridB = new Grid(boxes);
  return {
    sun, gate: gate.group, shown: () => [scene, snow.group, gorge.group].filter((g) => g.visible).length, haze(k) { haze = k; }, /* 시야 거리 배율: 줄이면 안개가 가까워지고 그만큼 덜 그린다 */ detail(k) { sun.castShadow = k < 2; for (const m of grass) m.visible = k < 1; }, // 0 전부, 1 풀 끔, 2 풀·그림자 끔
    update(t, dt, pos, cd, cam) { this.mood(t, dt, pos, cd); cullCells(cam, pos, root.fog.far); },
    mood(t, dt, pos, cd) {
      wind.value = t; camDist.value = cd; U.uFoot.value.copy(pos); const under = inDungeon(pos.x), trial = inTrial(pos), star = inStar(pos), away = under || trial || star, u = away ? 0 : Math.abs(pos.x), west = pos.x < 0, k = smooth(116, 154, u); // k: 옆 지역의 날씨가 섞이는 정도
      /* 산줄기에 가려 보이지 않는 지역은 숨긴다 */ scene.visible = !away && u < SEAM + SIGHT; snow.group.visible = !away && west && u > SEAM - SIGHT; gorge.group.visible = !away && !west && u > SEAM - SIGHT; if (!away) gates(dt);
      /* 그림자 한 칸 단위로 옮겨 걸을 때 그림자 가장자리가 떨리지 않게 한다 */ const px = 52 / sun.shadow.mapSize.x, P = sun.target.position.set(pos.x, 0, pos.z), a = P.dot(sunX), b = P.dot(sunY); P.addScaledVector(sunX, Math.round(a / px) * px - a).addScaledVector(sunY, Math.round(b / px) * px - b); sun.position.copy(P).add(sunP);
      isles.group.visible = star; if (star) isles.update(t, dt, pos); if (star) return sky(MOOD.star); if (trial) return sky(MOOD.trial); if (under) return sky(MOOD.under);
      if (scene.visible) { for (const f of anim) f(t); if (lawn.mesh.visible) lawn.update(pos); mote.visible = k < 0.5; if (mote.visible) motes(t, dt, pos, gloom); } if (snow.group.visible) snow.update(t, dt, pos, k); if (gorge.group.visible) gorge.update(t, dt, pos, k);
      gloom = lerp(gloom, smooth(-115, -165, pos.z) * (1 - k), 1 - Math.exp(-2 * dt)); blend(A, MOOD.day, MOOD.dusk, gloom);
      if (k > 0) { blend(B, ...(west ? [MOOD.snow, MOOD.storm] : [MOOD.fire, MOOD.ash]), smooth(-125, -165, pos.z)); blend(A, A, B, k); }
      sky(A);
    },
  };
}
