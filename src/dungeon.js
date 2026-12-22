import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, tinted, at, vmat, seeThrough } from './geo.js';
import { rng, clamp } from './util.js';

// ── 납골당 구조: 한 칸이 4m인 격자. y가 작아질수록 북쪽(안쪽)이다 ──
const DX = 400, T = 4;
const ROOMS = [
  { id: 'start', x: -1, y: 0, w: 3, h: 3 },
  { id: 'hall', name: '뼈의 회랑', x: -3, y: -9, w: 7, h: 6, gates: [[0, -3], [-4, -7], [4, -7]], waves: [['minion', 'minion', 'minion'], ['minion', 'rogue', 'rogue']] },
  { id: 'vault', x: -10, y: -9, w: 4, h: 5 },
  { id: 'chapel', name: '저주받은 예배당', x: 7, y: -10, w: 7, h: 6, gates: [[6, -7], [10, -11]], waves: [['mage', 'minion', 'minion'], ['warrior', 'mage']] },
  { id: 'barracks', name: '파수병의 방', x: 7, y: -20, w: 7, h: 6, gates: [[10, -14], [6, -18]], waves: [['warrior', 'rogue', 'rogue'], ['warrior', 'mage', 'minion', 'minion']] },
  { id: 'spring', x: -1, y: -20, w: 4, h: 5 },
  { id: 'boss', name: '왕관의 묘실', x: -4, y: -31, w: 9, h: 9, gates: [[0, -22]], boss: true },
];
const HALLS = [[0, -3, 1, 3], [-6, -7, 3, 1], [4, -7, 3, 1], [10, -14, 1, 4], [3, -18, 4, 1], [0, -22, 1, 2]];
const SPIKES = [[-5, -7], [10, -13], [10, -12], [5, -18], [4, -18]];
const key = (i, j) => i + ',' + j, floor = new Map(), closed = new Set(), pillars = [];
for (const r of ROOMS) for (let i = 0; i < r.w; i++) for (let j = 0; j < r.h; j++) floor.set(key(r.x + i, r.y + j), r.id);
for (const [x, y, w, h] of HALLS) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) floor.set(key(x + i, y + j), 'path');
export const inDungeon = (x) => x > 200;
const wx = (i) => DX + i * T, wz = (j) => j * T, ti = (x) => Math.round((x - DX) / T), tj = (z) => Math.round(z / T);
const blocked = (i, j) => !floor.has(key(i, j)) || closed.has(key(i, j));
export const dungeonWall = (x, z) => blocked(ti(x), tj(z));
export function dungeonCollide(p, r) {
  let i = ti(p.x), j = tj(p.z);
  if (blocked(i, j)) { let b = null, d = 1e9; for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) if (!blocked(i + a, j + c)) { const q = Math.hypot(wx(i + a) - p.x, wz(j + c) - p.z); if (q < d) { d = q; b = [i + a, j + c]; } } if (!b) return; [i, j] = b; p.x = clamp(p.x, wx(i) - T / 2 + r, wx(i) + T / 2 - r); p.z = clamp(p.z, wz(j) - T / 2 + r, wz(j) + T / 2 - r); }
  for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) {
    if ((!a && !c) || !blocked(i + a, j + c)) continue; const cx = clamp(p.x, wx(i + a) - T / 2, wx(i + a) + T / 2), cz = clamp(p.z, wz(j + c) - T / 2, wz(j + c) + T / 2), dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
    if (d < r && d > 1e-5) { p.x = cx + (dx / d) * r; p.z = cz + (dz / d) * r; } else if (d <= 1e-5) { if (a) p.x = wx(i) + a * (T / 2 - r); else p.z = wz(j) + c * (T / 2 - r); }
  }
  for (const c of pillars) { const dx = p.x - c.x, dz = p.z - c.z, m = c.r + r, d = Math.hypot(dx, dz); if (d < m) { p.x = c.x + (dx / (d || 1)) * m; p.z = c.z + (dz / (d || 1)) * m; } }
}
const center = (r) => ({ x: wx(r.x + (r.w - 1) / 2), z: wz(r.y + (r.h - 1) / 2) });
export const CRYPT_ARENA = { ...center(ROOMS[6]), r: 17 };
export const D_START = { x: DX, z: 5 }, D_EXIT = { x: DX, z: 9.2 }, D_SPRING = { x: wx(-1), z: wz(-18) }, D_PORTAL = { x: DX, z: wz(-30) };

export class Dungeon {
  constructor(scene) {
    this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group); this.torches = []; this.gates = []; this.spikes = []; this.state = {}; this.chests = []; this.build(); this.reset();
  }
  build() {
    const R = rng(77), P = [], W = [], posts = new Set(), G = this.group;
    for (const [k, id] of floor) {
      const [i, j] = k.split(',').map(Number), x = wx(i), z = wz(j), big = id === 'boss';
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.push(box(1.94, 0.3, 1.94, new THREE.Color(big ? 0x5b5068 : id === 'spring' ? 0x5c7076 : 0x625e6b).multiplyScalar(0.82 + R() * 0.3), x + a, -0.17 - R() * 0.03, z + b));
      P.push(box(T, 0.1, T, 0x2a2731, x, -0.27, z));
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!floor.has(key(i + a, j + b))) {
        const c = new THREE.Color(0x6e6878).multiplyScalar(0.88 + R() * 0.2), px = x + a * 2.35, pz = z + b * 2.35, sx = a ? 0.7 : T, sz = a ? T : 0.7;
        W.push(box(sx, 3.2, sz, c, px, 1.5, pz), box(a ? 0.9 : T, 0.3, a ? T : 0.9, 0x4a4553, px, 3.2, pz), box(a ? 0.8 : T, 0.35, a ? T : 0.8, 0x4a4553, px - a * 0.05, 0.12, pz - b * 0.05));
        for (const s of [-1, 1]) { const vx = a ? px : x + s * 2, vz = a ? z + s * 2 : pz, q = Math.round(vx * 4) + '|' + Math.round(vz * 4); if (!posts.has(q)) { posts.add(q); W.push(box(1, 3.75, 1, 0x57515f, vx, 1.7, vz), box(1.2, 0.25, 1.2, 0x423d4a, vx, 3.6, vz)); } }
        const mid = (i * 3 + j * 5) % 4 === 0; if (mid && id !== 'path') { const tx = x + a * 1.75, tz = z + b * 1.75; W.push(box(0.16, 0.7, 0.16, 0x5b3d27, tx, 1.75, tz, b * 0.25, 0, -a * 0.25)); this.torches.push({ x: tx - a * 0.1, z: tz - b * 0.1 }); }
      }
    }
    const pil = (i, j, h = 3.6) => { const x = wx(i), z = wz(j); W.push(box(1.7, 0.5, 1.7, 0x4a4553, x, 0.2, z), cyl(0.6, 0.7, h, 8, 0x7a7486, x, h / 2, z), box(1.5, 0.4, 1.5, 0x4a4553, x, h, z)); pillars.push({ x, z, r: 0.95 }); };
    for (const [i, j] of [[-2, -5], [2, -5], [-2, -8], [2, -8], [8, -6], [12, -6], [8, -9], [12, -9], [8, -16], [12, -16]]) pil(i, j); for (const [i, j] of [[-3, -24], [3, -24], [-3, -30], [3, -30]]) pil(i, j, 4.6);
    // 석관 · 뼈 · 제단 소품
    for (const [i, j, r] of [[-3, -6.6, 0], [3, -5.6, 0], [13, -8, 0], [13, -16.6, 0], [7.05, -19.9, 1.57], [-10, -5.1, 1.57]]) { const x = wx(i), z = wz(j); P.push(box(1.5, 0.8, 2.6, 0x7a7486, x, 0.4, z, 0, r, 0), box(1.7, 0.22, 2.8, 0x918b9c, x + 0.12, 0.9, z, 0, r + 0.08, 0)); pillars.push({ x, z, r: 1.15 }); }
    for (let n = 0; n < 60; n++) { const ks = [...floor.keys()], [i, j] = ks[Math.floor(R() * ks.length)].split(',').map(Number), x = wx(i) + (R() - 0.5) * 3.2, z = wz(j) + (R() - 0.5) * 3.2; P.push(R() < 0.5 ? cyl(0.05, 0.06, 0.5, 5, 0xd9d0b8, x, 0.06, z, Math.PI / 2, 0, R() * 3) : at(tinted(new THREE.DodecahedronGeometry(0.1 + R() * 0.13, 0), 0x57515f), x, 0.05, z)); }
    const s = D_SPRING; P.push(cyl(1.7, 1.9, 0.6, 12, 0x918b9c, s.x, 0.3, s.z), cyl(0.3, 0.4, 1.6, 8, 0xa19cab, s.x, 0.8, s.z)); pillars.push({ x: s.x, z: s.z, r: 1.9 });
    for (let k = 0; k < 5; k++) P.push(box(3.4, 0.24, 0.8, 0x7a7486, DX, 0.05 + k * 0.24, 8.6 + k * 0.45)); pillars.push({ x: DX, z: 10.4, r: 1.4 });
    for (const [m, l] of [[vmat(), P], [seeThrough(vmat(), 0), W]]) { const q = new THREE.Mesh(mergeGeometries(l), m); q.castShadow = l === W; q.receiveShadow = true; G.add(q); }
    const water = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.06, 16), new THREE.MeshBasicMaterial({ color: 0x7fe6ff })); water.position.set(s.x, 0.6, s.z); G.add(water);
    // 철문
    const bars = []; for (let k = -3; k <= 3; k++) bars.push(box(0.14, 3.3, 0.14, 0x34333d, k * 0.6, 1.6, 0)); for (const y of [0.6, 1.9, 3]) bars.push(box(4, 0.16, 0.2, 0x4a4954, 0, y, 0)); const bg = mergeGeometries(bars), bm = vmat();
    for (const r of ROOMS) for (const [i, j] of r.gates || []) { const m = new THREE.Mesh(bg, bm); m.castShadow = true; m.position.set(wx(i), -3.6, wz(j)); m.rotation.y = floor.has(key(i + 1, j)) || floor.has(key(i - 1, j)) ? Math.PI / 2 : 0; G.add(m); this.gates.push({ room: r.id, k: key(i, j), m }); }
    // 가시 함정
    const sp = []; for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) sp.push(at(tinted(new THREE.ConeGeometry(0.16, 1.1, 5), 0xc4c6d2), -1.5 + a * 0.75, 0.5, -1.5 + b * 0.75)); const sg = mergeGeometries(sp), sm = vmat();
    SPIKES.forEach(([i, j], n) => { const m = new THREE.Mesh(sg, sm), pl = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 3.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3a22, transparent: true, opacity: 0.12, depthWrite: false })); m.position.set(wx(i), -1.3, wz(j)); pl.position.set(wx(i), 0.05, wz(j)); G.add(m, pl); this.spikes.push({ i, j, m, pl, off: n * 1.5 }); });
    // 횃불: 불꽃은 인스턴스, 조명은 가까운 두 곳만 켠다
    this.fl = new THREE.InstancedMesh(new THREE.ConeGeometry(0.2, 0.7, 6), new THREE.MeshBasicMaterial({ color: 0xffa63d }), this.torches.length); this.fl.frustumCulled = false; G.add(this.fl); this.o = new THREE.Object3D();
    this.lights = [0, 1, 2].map((n) => { const l = new THREE.PointLight(n === 2 ? 0xffd9a8 : 0xff9a3d, n === 2 ? 9 : 34, n === 2 ? 12 : 19, 1.5); G.add(l); return l; });
    // 상자 · 귀환 문
    for (const [id, i, j, minR] of [['vault', -9.4, -7, 1], ['barracks', 12.6, -18, 1], ['boss', 0, -28.4, 2]]) { const m = makeChest(); m.position.set(wx(i), 0, wz(j)); m.rotation.y = id === 'vault' ? Math.PI / 2 : id === 'barracks' ? -Math.PI / 2 : 0; G.add(m); this.chests.push({ id, x: wx(i), z: wz(j), minR, mesh: m }); }
    this.portal = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.16, 8, 28), new THREE.MeshBasicMaterial({ color: 0x8fe6ff })); this.portal.position.set(D_PORTAL.x, 1.6, D_PORTAL.z); G.add(this.portal);
  }
  reset() { for (const r of ROOMS) this.state[r.id] = { s: r.gates ? 'idle' : 'clear', wave: 0 }; for (const c of this.chests) { c.open = false; c.mesh.userData.lid.rotation.x = 0; } this.checkpoint = false; closed.clear(); this.cur = ''; }
  // 전투 중 사망: 끝내지 못한 방만 되돌린다
  retry() { for (const r of ROOMS) if (this.state[r.id].s === 'fight') this.state[r.id] = { s: 'idle', wave: 0 }; closed.clear(); }
  room(p) { return floor.get(key(ti(p.x), tj(p.z))) || ''; }
  cleared(id) { return this.state[id].s === 'clear'; }
  next() { const r = ROOMS.find((q) => q.gates && !this.cleared(q.id)); return r ? center(r) : D_PORTAL; }
  // 격자 길찾기: 목표까지 다음에 밟을 칸의 중심
  step(from, to) {
    const a = key(ti(from.x), tj(from.z)), b = key(ti(to.x), tj(to.z)); if (a === b) return to; const prev = new Map([[b, null]]), q = [b];
    while (q.length) { const c = q.shift(); if (c === a) break; const [i, j] = c.split(',').map(Number); for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = key(i + u, j + v); if (floor.has(n) && !prev.has(n)) { prev.set(n, c); q.push(n); } } }
    const n = prev.get(a); if (!n) return to; const [i, j] = n.split(',').map(Number); return { x: wx(i), z: wz(j) };
  }
  update(dt, t, g) {
    const p = g.player;
    for (const r of ROOMS) {
      const s = this.state[r.id]; if (!r.gates || s.s === 'clear') continue;
      const inside = p.pos.x > wx(r.x) - 1 && p.pos.x < wx(r.x + r.w - 1) + 1 && p.pos.z > wz(r.y) - 1 && p.pos.z < wz(r.y + r.h - 1) + 1;
      if (s.s === 'idle' && inside && !p.dead) { s.s = 'fight'; s.wave = 0; s.wait = 0.5; for (const q of this.gates) if (q.room === r.id) closed.add(q.k); g.onRoom(r); }
      if (s.s !== 'fight') continue; let done = false;
      if (r.boss) done = g.guardian.dead; else if (s.wait > 0) { s.wait -= dt; if (s.wait <= 0) { const c = center(r); r.waves[s.wave].forEach((k, n) => { let x, z, tries = 0; do { x = c.x + (Math.random() - 0.5) * (r.w - 2) * T; z = c.z + (Math.random() - 0.5) * (r.h - 2) * T; } while (tries++ < 20 && (Math.hypot(x - p.pos.x, z - p.pos.z) < 5 || pillars.some((q) => Math.hypot(q.x - x, q.z - z) < 1.8))); g.spawnTemp(k, x, z, false); }); s.wave++; } }
      else if (!g.enemies.some((e) => e.temp && !e.dead)) { if (s.wave < r.waves.length) s.wait = 0.8; else done = true; }
      if (done) { s.s = 'clear'; for (const q of this.gates) if (q.room === r.id) closed.delete(q.k); g.onClear(r); }
    }
    if (this.room(p.pos) === 'spring' && !this.checkpoint) { this.checkpoint = true; g.onCheckpoint(); }
    for (const s of this.spikes) {
      const c = (t + s.off) % 3, up = c > 2 && c < 2.75; s.pl.material.opacity = c > 1.2 && c <= 2 ? 0.2 + (c - 1.2) * 0.45 : 0.1; s.m.position.y += ((up ? 0 : -1.3) - s.m.position.y) * Math.min(1, dt * (up ? 26 : 8));
      if (up && !p.dead && Math.abs(p.pos.x - wx(s.i)) < 1.9 && Math.abs(p.pos.z - wz(s.j)) < 1.9 && p.state !== 'dodge') p.hurt(p.maxHp * 0.12, { x: wx(s.i), z: wz(s.j) });
    }
  }
  draw(dt, t, p) {
    this.group.visible = inDungeon(p.x); if (!this.group.visible) return;
    for (const q of this.gates) q.m.position.y += ((closed.has(q.k) ? 0 : -3.6) - q.m.position.y) * Math.min(1, dt * 9);
    this.torches.forEach((q, i) => { this.o.position.set(q.x, 2.35, q.z); const k = Math.sin(t * 11 + i * 2) * 0.15; this.o.scale.set(1 - k, 1 + k, 1 - k); this.o.updateMatrix(); this.fl.setMatrixAt(i, this.o.matrix); }); this.fl.instanceMatrix.needsUpdate = true;
    const n = [...this.torches].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); this.lights.forEach((l, i) => { if (i < 2) { l.position.set(n[i].x, 2.6, n[i].z); l.intensity = 34 + Math.sin(t * 12 + i * 3) * 4; } else l.position.set(p.x, 3, p.z); });
    this.chests.forEach((c) => { c.mesh.visible = c.id === 'vault' || this.cleared(c.id); }); this.portal.visible = this.cleared('boss'); this.portal.rotation.y = t;
  }
  drawMap(c) { for (const [k, id] of floor) { const [i, j] = k.split(',').map(Number); c.fillStyle = closed.has(k) ? '#d0523f' : id === 'path' ? '#6d6779' : this.state[id].s === 'clear' ? '#8b8499' : '#5b4a63'; c.fillRect(wx(i) - 2, wz(j) - 2, 4.05, 4.05); } }
}

export function makeChest() {
  const g = new THREE.Group(), m = vmat(), b = new THREE.Mesh(mergeGeometries([box(1.5, 0.75, 1, 0x8a5a30, 0, 0.42, 0), box(1.56, 0.14, 1.06, 0x5b3d27, 0, 0.1, 0), box(0.14, 0.8, 1.06, 0xd8a840, -0.55, 0.42, 0), box(0.14, 0.8, 1.06, 0xd8a840, 0.55, 0.42, 0)]), m), l = new THREE.Mesh(mergeGeometries([box(1.54, 0.34, 1.04, 0x9c6a3a, 0, 0.17, 0.52), box(0.16, 0.38, 1.08, 0xd8a840, -0.55, 0.17, 0.52), box(0.16, 0.38, 1.08, 0xd8a840, 0.55, 0.17, 0.52), box(0.26, 0.3, 0.12, 0xf0c860, 0, 0.02, 1.07)]), m);
  l.position.set(0, 0.8, -0.52); b.castShadow = l.castShadow = true; g.add(b, l); g.userData.lid = l; return g;
}
