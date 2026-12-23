import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, tinted, at, vmat, seeThrough } from './geo.js';
import { prop, raw } from './props.js';
import { rng, clamp } from './util.js';
import { CRYPT_AT, inDungeon } from './data.js';

// ── 납골당 구조: 한 칸이 4m인 격자. y가 작아질수록 북쪽(안쪽)이다 ──
const DX = CRYPT_AT.x, T = 4;
const ROOMS = [
  { id: 'start', x: -1, y: 0, w: 3, h: 3 },
  { id: 'hall', name: '뼈의 회랑', x: -3, y: -9, w: 7, h: 6, gates: [[0, -3], [-4, -7], [4, -7]], waves: [['minion', 'minion', 'bat', 'bat'], ['minion', 'rogue', 'rogue']] },
  { id: 'vault', x: -10, y: -9, w: 4, h: 5 },
  { id: 'chapel', name: '저주받은 예배당', x: 7, y: -10, w: 7, h: 6, gates: [[6, -7], [10, -11]], waves: [['mage', 'minion', 'minion'], ['warrior', 'mage', 'bat']] },
  { id: 'barracks', name: '파수병의 방', x: 7, y: -20, w: 7, h: 6, gates: [[10, -14], [6, -18]], waves: [['warrior', 'rogue', 'rogue'], ['warrior', 'mage', 'minion', 'minion']] },
  { id: 'spring', x: -1, y: -20, w: 4, h: 5 },
  { id: 'boss', name: '왕관의 묘실', x: -4, y: -31, w: 9, h: 9, gates: [[0, -22]], boss: true },
];
const HALLS = [[0, -3, 1, 3], [-6, -7, 3, 1], [4, -7, 3, 1], [10, -14, 1, 4], [3, -18, 4, 1], [0, -22, 1, 2]];
const SPIKES = [[-5, -7], [10, -13], [10, -12], [5, -18], [4, -18]];
const key = (i, j) => i + ',' + j, floor = new Map(), closed = new Set(), pillars = [];
for (const r of ROOMS) for (let i = 0; i < r.w; i++) for (let j = 0; j < r.h; j++) floor.set(key(r.x + i, r.y + j), r.id);
for (const [x, y, w, h] of HALLS) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) floor.set(key(x + i, y + j), 'path');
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
    this.group = new THREE.Group(); this.group.visible = false; scene.add(this.group); this.chunks = []; this.torches = []; this.gates = []; this.spikes = []; this.state = {}; this.chests = []; this.build(); this.reset();
  }
  build() {
    // 24m 구역마다 바닥·벽은 인스턴스로, 기둥과 소품은 한 메시로 묶어 먼 곳은 그리지 않는다
    const R = rng(77), posts = new Set(), G = this.group, zones = new Map(), O = new THREE.Object3D(), trap = new Set(SPIKES.map(([i, j]) => key(i, j)));
    const zone = (x, z) => { const k = Math.floor(x / 24) + '|' + Math.floor(z / 24); if (!zones.has(k)) zones.set(k, { floor: [], wall: [], solid: [] }); return zones.get(k); };
    const add = (geo, x, z) => zone(x, z).solid.push(geo), solid = (name, i, j, ry, s, r) => { const x = wx(i), z = wz(j); add(prop(name, x, 0, z, ry, s), x, z); if (r) pillars.push({ x, z, r }); };
    for (const [k, id] of floor) {
      const [i, j] = k.split(',').map(Number), x = wx(i), z = wz(j);
      if (trap.has(k)) add(prop('trap', x, -0.2, z), x, z); else zone(x, z).floor.push({ x, y: -0.45, z, ry: Math.floor(R() * 4) * Math.PI / 2, sy: 1, c: new THREE.Color(id === 'boss' ? 0xe2d0f0 : id === 'spring' ? 0xa8e0e6 : 0xf2ecff).multiplyScalar(1.02 + R() * 0.3) });
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!floor.has(key(i + a, j + b))) {
        const px = x + a * 2.35, pz = z + b * 2.35, ry = Math.atan2(-a, -b), n = (((i * 3 + j * 5) % 4) + 4) % 4;
        zone(x, z).wall.push({ x: x + a * 2.36, y: -0.1, z: z + b * 2.36, ry, sy: 0.84, c: new THREE.Color(id === 'boss' ? 0xecd8f4 : id === 'spring' ? 0xb8dce0 : 0xffffff).multiplyScalar(0.85 + R() * 0.2) });
        add(box(a ? 0.2 : T, 3.3, a ? T : 0.2, 0x3b3644, x + a * 2.72, 1.6, z + b * 2.72), x, z); // 벽 모델은 앞면만 있어 뒤를 막는다
        add(box(a ? 0.95 : T, 0.3, a ? T : 0.95, 0x47434f, px, 3.3, pz), x, z);
        for (const s of [-1, 1]) { const vx = a ? px : x + s * 2, vz = a ? z + s * 2 : pz, q = Math.round(vx * 4) + '|' + Math.round(vz * 4); if (!posts.has(q)) { posts.add(q); add(box(1, 3.7, 1, 0x55505f, vx, 1.7, vz), vx, vz); add(box(1.2, 0.25, 1.2, 0x3d3945, vx, 3.6, vz), vx, vz); add(box(1.15, 0.4, 1.15, 0x3d3945, vx, 0.15, vz), vx, vz); } }
        if (n === 0 && id !== 'path') { add(prop('torch', x + a * 1.74, 1.45, z + b * 1.74, ry), x, z); this.torches.push({ x: x + a * 1.66, z: z + b * 1.66 }); }
        if (n === 2 && ['hall', 'chapel', 'boss'].includes(id)) add(prop('banner', x + a * 1.72, 0.65, z + b * 1.72, ry), x, z);
      }
    }
    const pil = (i, j, h = 3.6) => { const x = wx(i), z = wz(j); add(prop('column', x, 0, z, 0, 1.2, (h + 0.3) / 4.07), x, z); pillars.push({ x, z, r: 0.95 }); };
    for (const [i, j] of [[-2, -5], [2, -5], [-2, -8], [2, -8], [8, -6], [12, -6], [8, -9], [12, -9], [8, -16], [12, -16]]) pil(i, j); for (const [i, j] of [[-3, -24], [3, -24], [-3, -30], [3, -30]]) pil(i, j, 4.6);
    // 석관
    for (const [i, j, r] of [[-3, -6.6, 0], [3, -5.6, 0], [13, -8, 0], [13, -16.6, 0], [7.05, -19.9, 1.57], [-10, -5.1, 1.57]]) { const x = wx(i), z = wz(j); add(box(1.5, 0.8, 2.6, 0x7a7486, x, 0.4, z, 0, r, 0), x, z); add(box(1.7, 0.22, 2.8, 0x918b9c, x + 0.12, 0.9, z, 0, r + 0.08, 0), x, z); pillars.push({ x, z, r: 1.15 }); }
    // 방마다 다른 소품: 석상, 식탁, 의자, 통, 항아리
    for (const [i, j, r] of [[-1.7, -31, 0], [1.7, -31, 0], [-1.2, -0.25, 0.6], [1.2, -0.25, -0.6]]) solid('horse', i, j, r, 1, 1);
    solid('table', 10, -19.9, Math.PI / 2, 1); for (const k of [-0.2, 0.2]) pillars.push({ x: wx(10 + k), z: wz(-19.9), r: 0.85 }); for (const [i, r] of [[9.8, 3.3], [10.2, 2.9]]) solid('chair', i, -19.55, r, 1, 0.4);
    for (const [i, j] of [[13.25, -15.05], [13.3, -15.35], [13, -15.02], [-10.3, -9.25], [-10, -9.3], [-7.05, -9.25]]) solid('barrel', i, j, i * 3, 1, 0.55);
    for (const [i, j] of [[-10.3, -8.95], [13.28, -19.7]]) solid('vcrate', i, j, i, 1.15, 0.6);
    for (const [i, j] of [[-7.1, -5.05], [-7.3, -4.75], [1.95, -20.2], [2.25, -20.05], [2.2, -15.85], [7.05, -10.2], [-3.3, -9.25], [3.3, -9.25]]) solid('vase', i, j, j, 1.1, 0.4);
    for (const i of [8.6, 11.4]) solid('bench', i, -4.75, Math.PI, 1.15, 0.6);
    for (let n = 0; n < 60; n++) { const ks = [...floor.keys()], [i, j] = ks[Math.floor(R() * ks.length)].split(',').map(Number), x = wx(i) + (R() - 0.5) * 3.2, z = wz(j) + (R() - 0.5) * 3.2; const q = R(); if (!trap.has(key(i, j))) add(q < 0.45 ? cyl(0.05, 0.06, 0.5, 5, 0xd9d0b8, x, 0.06, z, Math.PI / 2, 0, R() * 3) : q < 0.6 ? prop('skull', x, 0, z, R() * 6) : at(tinted(new THREE.DodecahedronGeometry(0.1 + R() * 0.13, 0), 0x57515f), x, 0.05, z), x, z); }
    const s = D_SPRING; add(mergeGeometries([cyl(1.7, 1.9, 0.6, 12, 0x918b9c, s.x, 0.3, s.z), cyl(0.3, 0.4, 1.6, 8, 0xa19cab, s.x, 0.8, s.z)]), s.x, s.z); pillars.push({ x: s.x, z: s.z, r: 1.9 });
    for (let k = 0; k < 5; k++) add(box(3.4, 0.24, 0.8, 0x66606f, DX, 0.05 + k * 0.24, 8.6 + k * 0.45), DX, 8); pillars.push({ x: DX, z: 10.4, r: 1.4 });
    const fm = vmat(), wm = seeThrough(vmat(), 0);
    for (const c of zones.values()) {
      const list = []; for (const n of ['floor', 'wall']) if (c[n].length) { const q = new THREE.InstancedMesh(raw(n), n === 'wall' ? wm : fm, c[n].length); c[n].forEach((e, i) => { O.position.set(e.x, e.y, e.z); O.rotation.set(0, e.ry, 0); O.scale.set(1, e.sy, 1); O.updateMatrix(); q.setMatrixAt(i, O.matrix); q.setColorAt(i, e.c); }); q.receiveShadow = true; q.computeBoundingSphere(); list.push([q, q.boundingSphere]);
        if (n === 'floor') { const f = new THREE.InstancedMesh(plain(raw(n)), fm, c[n].length); f.instanceMatrix = q.instanceMatrix; f.instanceColor = q.instanceColor; f.boundingSphere = q.boundingSphere; f.visible = false; G.add(f); q.userData.far = f; } }
      if (c.solid.length) { const q = new THREE.Mesh(mergeGeometries(c.solid), wm); q.castShadow = q.receiveShadow = true; q.geometry.computeBoundingSphere(); list.push([q, q.geometry.boundingSphere]); }
      for (const [q, b] of list) { G.add(q); this.chunks.push({ q, x: b.center.x, z: b.center.z, r: b.radius }); }
    }
    const water = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 0.06, 16), new THREE.MeshBasicMaterial({ color: 0x7fe6ff })); water.position.set(s.x, 0.6, s.z); G.add(water);
    // 철문
    const bars = []; for (let k = -3; k <= 3; k++) bars.push(box(0.14, 3.3, 0.14, 0x34333d, k * 0.6, 1.6, 0)); for (const y of [0.6, 1.9, 3]) bars.push(box(4, 0.16, 0.2, 0x4a4954, 0, y, 0)); const bg = mergeGeometries(bars), bm = vmat();
    for (const r of ROOMS) for (const [i, j] of r.gates || []) { const m = new THREE.Mesh(bg, bm); m.castShadow = true; m.position.set(wx(i), -3.6, wz(j)); m.rotation.y = floor.has(key(i + 1, j)) || floor.has(key(i - 1, j)) ? Math.PI / 2 : 0; G.add(m); this.gates.push({ room: r.id, k: key(i, j), m }); }
    // 가시 함정
    const sg = prop('spikes', 0, 0, 0, 0, 1, 0.5), sm = vmat();
    SPIKES.forEach(([i, j], n) => { const m = new THREE.Mesh(sg, sm), pl = new THREE.Mesh(new THREE.PlaneGeometry(3.7, 3.7).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3a22, transparent: true, opacity: 0.12, depthWrite: false })); m.position.set(wx(i), -1.3, wz(j)); pl.position.set(wx(i), 0.08, wz(j)); G.add(m, pl); this.spikes.push({ i, j, m, pl, off: n * 1.5 }); });
    // 횃불: 불꽃은 인스턴스, 조명은 가까운 두 곳만 켠다
    this.fl = new THREE.InstancedMesh(new THREE.ConeGeometry(0.2, 0.7, 6), new THREE.MeshBasicMaterial({ color: 0xffa63d }), this.torches.length); this.fl.frustumCulled = false; G.add(this.fl); this.o = new THREE.Object3D();
    this.lights = [0, 1, 2].map((n) => { const l = new THREE.PointLight(n === 2 ? 0xffd9a8 : 0xff9a3d, n === 2 ? 9 : 34, n === 2 ? 12 : 19, 1.5); G.add(l); return l; });
    // 상자 · 귀환 문
    for (const [id, i, j, minR] of [['vault', -9.4, -7, 1], ['barracks', 12.6, -18, 1], ['boss', 0, -28.4, 2]]) { const m = makeChest(); m.position.set(wx(i), 0, wz(j)); m.rotation.y = id === 'vault' ? Math.PI / 2 : id === 'barracks' ? -Math.PI / 2 : 0; G.add(m); this.chests.push({ id, x: wx(i), z: wz(j), minR, mesh: m }); }
    this.portal = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.16, 8, 28), new THREE.MeshBasicMaterial({ color: 0x8fe6ff })); this.portal.position.set(D_PORTAL.x, 1.6, D_PORTAL.z); G.add(this.portal);
  }
  reset() { for (const r of ROOMS) this.state[r.id] = { s: r.gates ? 'idle' : 'clear', wave: 0 }; for (const c of this.chests) { c.open = false; c.mesh.userData.open(false); } this.checkpoint = false; closed.clear(); this.cur = ''; }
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
    this.group.visible = inDungeon(p.x); if (!this.group.visible) return; for (const c of this.chunks) { const d = Math.hypot(c.x - p.x, c.z - p.z) - c.r, f = c.q.userData.far, far = f && d > 12; c.q.visible = d < 54 && !far; if (f) f.visible = d < 54 && far; } // 먼 바닥은 단순한 타일로 그린다
    for (const q of this.gates) q.m.position.y += ((closed.has(q.k) ? 0 : -3.6) - q.m.position.y) * Math.min(1, dt * 9);
    this.torches.forEach((q, i) => { this.o.position.set(q.x, 2.55, q.z); const k = Math.sin(t * 11 + i * 2) * 0.15; this.o.scale.set(1 - k, 1 + k, 1 - k); this.o.updateMatrix(); this.fl.setMatrixAt(i, this.o.matrix); }); this.fl.instanceMatrix.needsUpdate = true;
    const n = [...this.torches].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)); this.lights.forEach((l, i) => { if (i < 2) { l.position.set(n[i].x, 2.6, n[i].z); l.intensity = 34 + Math.sin(t * 12 + i * 3) * 4; } else l.position.set(p.x, 3, p.z); });
    this.chests.forEach((c) => { c.mesh.visible = c.id === 'vault' || this.cleared(c.id); }); this.portal.visible = this.cleared('boss'); this.portal.rotation.y = t;
  }
  // 전체 지도용: 바닥 칸(path/clear/shut/dark)과, 들어가 본 방의 이름
  tiles(fn) { for (const [k, id] of floor) { const [i, j] = k.split(',').map(Number); fn(wx(i), wz(j), closed.has(k) ? 'shut' : id === 'path' ? 'path' : this.state[id].s === 'clear' ? 'clear' : 'dark'); } }
  rooms() { return ROOMS.filter((r) => r.name && this.state[r.id].s !== 'idle').map((r) => ({ name: r.name, x: wx(r.x + (r.w - 1) / 2), z: wz(r.y + (r.h - 1) / 2) })); }
  drawMap(c) { for (const [k, id] of floor) { const [i, j] = k.split(',').map(Number); c.fillStyle = closed.has(k) ? '#d0523f' : id === 'path' ? '#6d6779' : this.state[id].s === 'clear' ? '#8b8499' : '#5b4a63'; c.fillRect(wx(i) - 2, wz(j) - 2, 4.05, 4.05); } }
}

// 바닥 타일의 평균 색을 지닌 평평한 판
function plain(g) { const P = g.attributes.position, C = g.attributes.color, a = [0, 0, 0], B = new THREE.Box3().setFromBufferAttribute(P); let n = 0; for (let i = 0; i < P.count; i++) if (P.getY(i) > B.max.y - 0.12) { a[0] += C.getX(i); a[1] += C.getY(i); a[2] += C.getZ(i); n++; } const q = new THREE.PlaneGeometry(B.max.x - B.min.x, B.max.z - B.min.z).rotateX(-Math.PI / 2).translate((B.max.x + B.min.x) / 2, B.max.y - 0.03, (B.max.z + B.min.z) / 2); q.setAttribute('color', new THREE.Float32BufferAttribute([0, 1, 2, 3].flatMap(() => a.map((x) => x / n)), 3)); return q; }
let chestMat;
export function makeChest() {
  chestMat ||= vmat(); const g = new THREE.Group(), gold = []; for (let i = 0; i < 14; i++) gold.push(at(tinted(new THREE.IcosahedronGeometry(0.13, 0), 0xf0c040), ((i % 5) - 2) * 0.22, 0.6 + (i % 3) * 0.05, ((i % 3) - 1) * 0.2));
  const a = new THREE.Mesh(raw('chest'), chestMat), b = new THREE.Mesh(mergeGeometries([prop('chestOpen', 0, 0, -0.41), ...gold]), chestMat); a.castShadow = b.castShadow = true; b.visible = false; g.add(a, b); g.userData.open = (on) => { a.visible = !on; b.visible = on; }; return g;
}
