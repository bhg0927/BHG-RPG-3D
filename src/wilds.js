// 지역 전용 몬스터: 모양(WildActor)과 공격 방식(WILD)
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Actor } from './characters.js';
import { box, cyl, tinted, at, vmat } from './geo.js';
import { heightAt, collide } from './world.js';
import { dist2, turnTo, rand, damp } from './util.js';
import { burst, telegraph, telegraphLine, cancelFx, ring, ray } from './fx.js';
import { sfx } from './audio.js';

// ── 모양: 부위별 도형은 한 번만 만들어 모두가 나눠 쓴다 ──
const oct = (r, c, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) => at(tinted(new THREE.OctahedronGeometry(r).scale(sx, sy, sz), c), x, y, z, rx, ry, rz);
const ico = (r, c, x, y, z, sx = 1, sy = 1, sz = 1) => at(tinted(new THREE.IcosahedronGeometry(r, 1).scale(sx, sy, sz), c), x, y, z);
const cone = (r, h, c, x, y, z, rx = 0, ry = 0, rz = 0) => at(tinted(new THREE.ConeGeometry(r, h, 5), c), x, y, z, rx, ry, rz);
const F = 0xdfe9f5, F2 = 0x6d8ab0, D = 0x33405a, I1 = 0x9fd6f5, I2 = 0x6fa8d8, R1 = 0x6f7f96, S1 = 0x6b3a3a, S2 = 0xa4523a, HOT = 0xff8a2c, V1 = 0x3a3266, V2 = 0x5a4f92, PL = 0xcfc6ff, ST = 0xffe08a;
// 각 부위 = [기준점 x, y, z, 도형들, 빛나는 부위인가]
const SHAPES = {
  wolf: () => ({
    body: [0, 0.82, 0, [box(0.5, 0.5, 0.62, F, 0, 0.04, 0.3), box(0.4, 0.4, 0.66, F2, 0, 0, -0.26), oct(0.3, F, 0, 0.26, 0.4, 1.1, 0.9, 1.1), cone(0.12, 0.34, I1, 0, 0.42, 0.24, -0.5), cone(0.1, 0.28, I1, 0, 0.34, -0.06, -0.5), cone(0.08, 0.22, I1, 0, 0.27, -0.34, -0.5)]],
    head: [0, 1.08, 0.6, [box(0.36, 0.32, 0.34, F, 0, 0.04, 0.1), box(0.2, 0.17, 0.32, F2, 0, -0.03, 0.38), box(0.09, 0.07, 0.06, D, 0, 0.04, 0.55), cone(0.09, 0.24, F2, 0.13, 0.28, 0.02), cone(0.09, 0.24, F2, -0.13, 0.28, 0.02)]],
    eyes: [0, 1.08, 0.6, [box(0.07, 0.05, 0.03, 0x7fe3ff, 0.1, 0.09, 0.275), box(0.07, 0.05, 0.03, 0x7fe3ff, -0.1, 0.09, 0.275)], 1],
    tail: [0, 0.94, -0.55, [cone(0.15, 0.62, F, 0, 0.1, -0.26, -1.9)]],
    ...Object.fromEntries([['fl', 0.18, 0.42], ['fr', -0.18, 0.42], ['bl', 0.16, -0.42], ['br', -0.16, -0.42]].map(([k, x, z]) => [k, [x, 0.74, z, [box(0.15, 0.44, 0.18, F2, 0, -0.2, 0), box(0.11, 0.34, 0.12, F, 0, -0.52, 0.02), box(0.14, 0.09, 0.2, D, 0, -0.69, 0.05)]]])),
  }),
  golem: () => ({
    body: [0, 1.55, 0, [oct(0.95, I2, 0, 0.3, 0, 1.15, 0.95, 0.85), oct(0.6, R1, 0, -0.45, 0, 1.1, 0.8, 0.9), oct(0.42, I1, 0.75, 0.75, -0.1, 0.8, 1.7, 0.8, 0, 0, -0.45), oct(0.42, I1, -0.75, 0.75, -0.1, 0.8, 1.7, 0.8, 0, 0, 0.45), oct(0.3, I1, 0.25, 1, -0.4, 0.8, 2, 0.8, -0.4), oct(0.26, I1, -0.25, 0.9, -0.42, 0.8, 1.8, 0.8, -0.5)]],
    head: [0, 2.45, 0.35, [oct(0.36, R1, 0, 0, 0, 1, 0.95, 0.95), box(0.5, 0.1, 0.16, I1, 0, 0.12, 0.2)]],
    eyes: [0, 2.45, 0.35, [box(0.1, 0.06, 0.05, 0x9ff0ff, 0.12, 0, 0.27), box(0.1, 0.06, 0.05, 0x9ff0ff, -0.12, 0, 0.27)], 1],
    core: [0, 1.85, 0.55, [oct(0.3, 0xffd27a, 0, 0, 0, 1, 1.2, 0.8)], 1],
    al: [0.95, 2.05, 0, [oct(0.3, R1, 0.1, -0.35, 0, 1, 1.7, 1), oct(0.46, I2, 0.18, -1.15, 0.06, 1, 1.15, 1), oct(0.2, I1, 0.45, -1.05, 0.05, 1, 1.6, 1, 0, 0, -0.8)]],
    ar: [-0.95, 2.05, 0, [oct(0.3, R1, -0.1, -0.35, 0, 1, 1.7, 1), oct(0.46, I2, -0.18, -1.15, 0.06, 1, 1.15, 1), oct(0.2, I1, -0.45, -1.05, 0.05, 1, 1.6, 1, 0, 0, 0.8)]],
    bl: [0.42, 0.95, 0, [oct(0.33, R1, 0, -0.3, 0, 1, 1.5, 1), box(0.5, 0.26, 0.62, I2, 0, -0.8, 0.06)]], br: [-0.42, 0.95, 0, [oct(0.33, R1, 0, -0.3, 0, 1, 1.5, 1), box(0.5, 0.26, 0.62, I2, 0, -0.8, 0.06)]],
  }),
  scorpion: () => ({
    body: [0, 0.5, 0, [ico(0.5, S1, 0, 0.05, 0.12, 1.05, 0.62, 1.1), ico(0.42, S2, 0, 0.06, -0.42, 1, 0.6, 0.9), box(0.6, 0.1, 0.24, S2, 0, 0.32, 0.12), box(0.5, 0.1, 0.2, S2, 0, 0.3, -0.3)]],
    eyes: [0, 0.5, 0, [box(0.08, 0.08, 0.05, HOT, 0.14, 0.16, 0.63), box(0.08, 0.08, 0.05, HOT, -0.14, 0.16, 0.63), box(0.5, 0.05, 0.05, HOT, 0, 0.33, -0.08), box(0.4, 0.05, 0.05, HOT, 0, 0.31, -0.5)], 1],
    tail: [0, 0.6, -0.72, [ico(0.24, S1, 0, 0.1, -0.16), ico(0.22, S2, 0, 0.42, -0.36), ico(0.2, S1, 0, 0.8, -0.38), ico(0.19, S2, 0, 1.13, -0.18), ico(0.18, S1, 0, 1.3, 0.14)]],
    sting: [0, 0.6, -0.72, [cone(0.15, 0.55, HOT, 0, 1.2, 0.46, 2.2)], 1],
    al: [0.42, 0.5, 0.42, [box(0.16, 0.16, 0.5, S1, 0.14, 0, 0.2, 0, 0.5), ico(0.24, S2, 0.32, 0, 0.55, 0.8, 0.7, 1.2), cone(0.08, 0.36, S1, 0.23, 0, 0.88, 1.57), cone(0.08, 0.36, S1, 0.42, 0, 0.88, 1.57)]],
    ar: [-0.42, 0.5, 0.42, [box(0.16, 0.16, 0.5, S1, -0.14, 0, 0.2, 0, -0.5), ico(0.24, S2, -0.32, 0, 0.55, 0.8, 0.7, 1.2), cone(0.08, 0.36, S1, -0.23, 0, 0.88, 1.57), cone(0.08, 0.36, S1, -0.42, 0, 0.88, 1.57)]],
    ...legs(3, 0.42, 0.5, 0.66, S1),
  }),
  shade: () => ({
    body: [0, 1.15, 0, [cone(0.52, 1.5, V1, 0, -0.1, 0), cone(0.4, 0.9, V2, 0, 0.35, 0.02), oct(0.34, V1, 0, 0.78, 0, 1, 1.15, 1), cone(0.26, 0.6, V1, 0, 1.1, -0.12, -0.5)]],
    eyes: [0, 1.15, 0, [box(0.09, 0.05, 0.04, ST, 0.11, 0.78, 0.29), box(0.09, 0.05, 0.04, ST, -0.11, 0.78, 0.29), oct(0.1, ST, 0, 0.35, 0.36)], 1],
    al: [0.42, 1.5, 0.05, [oct(0.14, V2, 0.06, -0.15, 0.08, 1, 1.8, 1), box(0.05, 0.14, 0.95, PL, 0.1, -0.4, 0.55), cone(0.08, 0.3, PL, 0.1, -0.4, 1.15, 1.57)]],
    ar: [-0.42, 1.5, 0.05, [oct(0.14, V2, -0.06, -0.15, 0.08, 1, 1.8, 1), box(0.05, 0.14, 0.95, PL, -0.1, -0.4, 0.55), cone(0.08, 0.3, PL, -0.1, -0.4, 1.15, 1.57)]],
  }),
  sentinel: () => ({
    body: [0, 1.7, 0, [oct(0.62, V2, 0, 0, 0, 1, 1.25, 1), oct(0.2, 0xe8c06a, 0, 1, 0, 1, 1.6, 1), oct(0.2, 0xe8c06a, 0, -1, 0, 1, 1.6, 1)]],
    core: [0, 1.7, 0, [ico(0.27, ST, 0, 0, 0.42)], 1],
    orbit: [0, 1.7, 0, [0, 1, 2, 3].map((i) => box(0.2, 0.62, 0.1, 0xe8c06a, Math.sin(i * 1.571) * 1.05, 0, Math.cos(i * 1.571) * 1.05, 0, i * 1.571))],
  }),
  beetle: () => ({
    body: [0, 0.5, 0, [ico(0.5, S1, 0, 0.12, -0.12, 1, 0.8, 1.15), ico(0.27, S2, 0, 0, 0.5, 1.1, 0.8, 0.9), cone(0.07, 0.42, 0xd9b48a, 0, 0.18, 0.74, 0.9), box(0.05, 0.05, 0.3, S2, 0.14, 0.12, 0.8, -0.4, 0.4), box(0.05, 0.05, 0.3, S2, -0.14, 0.12, 0.8, -0.4, -0.4)]],
    core: [0, 0.62, -0.12, [box(0.06, 0.06, 1.0, HOT, 0, 0.4, -0.02), box(0.7, 0.06, 0.06, HOT, 0, 0.35, 0.18), box(0.7, 0.06, 0.06, HOT, 0, 0.35, -0.22), ico(0.1, HOT, 0.12, -0.06, 0.8), ico(0.1, HOT, -0.12, -0.06, 0.8)], 1],
    ...legs(3, 0.36, 0.42, 0.44, S1),
  }),
};
function legs(n, x, y, len, c) { const o = {}; for (const [k, s] of [['bl', 1], ['br', -1]]) { const l = []; for (let i = 0; i < n; i++) { const z = 0.32 - i * 0.32; l.push(box(len, 0.09, 0.09, c, s * len * 0.4, 0.06, z, 0, s * (i - 1) * 0.35, s * 0.35), box(0.08, 0.5, 0.08, c, s * len * 0.82, -0.12, z - (i - 1) * 0.14, 0, 0, s * 0.2)); } o[k] = [s * x, y, 0, l]; } return o; }
const geos = {};
export class WildActor extends Actor {
  constructor(kind) {
    const G = (geos[kind] ||= Object.fromEntries(Object.entries(SHAPES[kind]()).map(([k, [x, y, z, l, glow]]) => [k, { p: [x, y, z], glow, g: mergeGeometries(l) }]))), g = new THREE.Group(), P = {}, body = vmat(), glow = vmat(); glow.emissive.set(kind === 'shade' || kind === 'sentinel' ? 0xc08a30 : kind === 'wolf' || kind === 'golem' ? 0x3fa8e0 : 0xff6a10); glow.emissiveIntensity = 0.9;
    for (const [k, o] of Object.entries(G)) { const m = (P[k] = new THREE.Mesh(o.g, o.glow ? glow : body)); m.position.set(...o.p); m.userData.y = o.p[1]; g.add(m); }
    super(g); this.kind = kind; this.P = P; this.t = rand(9); this.act = ''; this.mv = 0; this.k = 1; this.sink = 0; this.name = 'Idle';
  }
  play(n) { this.name = n; if (/Awaken/.test(n)) this.k = 0.05; }
  update(dt) {
    super.update(dt); this.t += dt; const P = this.P, a = this.act, t = this.t, dead = /Death/.test(this.name), run = /Run/.test(this.name), walk = run || /Walk/.test(this.name), S = (o, q, v, k = 14) => { o[q] = damp(o[q], v, k, dt); };
    this.mv = damp(this.mv, walk && !a ? 1 : 0, 10, dt); this.k = Math.min(1, this.k + dt * 0.8); const w = t * (this.kind === 'golem' ? 5 : run ? 15 : 8), M = this.model, sw = Math.sin(w) * this.mv, br = Math.sin(t * 2.6) * 0.03; let px = 0, pz = 0, y = 0;
    const float = this.kind === 'shade' || this.kind === 'sentinel';
    if (dead) { pz = this.kind === 'golem' ? 0 : 1.5; px = this.kind === 'golem' ? -1.35 : 0; y = this.kind === 'golem' ? 0.3 : 0.25; }
    if (this.kind === 'wolf') {
      const leap = a === 'leap', cr = a === 'crouch'; P.fl.rotation.x = leap ? -1.1 : cr ? -0.5 : sw * 0.8; P.fr.rotation.x = leap ? -0.9 : cr ? -0.35 : -sw * 0.8; P.bl.rotation.x = leap ? 1.1 : cr ? 0.5 : -sw * 0.8; P.br.rotation.x = leap ? 0.9 : cr ? 0.35 : sw * 0.8;
      if (!dead) y = leap ? 0.5 : cr ? -0.22 : a === 'tired' ? -0.12 : Math.abs(Math.sin(w)) * 0.1 * this.mv; if (leap) px = -0.15; for (const h of [P.head, P.eyes]) S(h.rotation, 'x', cr ? 0.3 : a === 'tired' ? 0.65 + Math.sin(t * 11) * 0.1 : br * 2); P.tail.rotation.y = Math.sin(t * (a === 'tired' ? 2 : 6)) * 0.35; P.tail.rotation.x = cr ? 0.7 : 0;
    } else if (this.kind === 'golem') {
      const up = a === 'raise', dn = a === 'tired'; for (const [k, s] of [['al', 1], ['ar', -1]]) { S(P[k].rotation, 'x', up ? -2.7 : dn ? -0.9 : sw * 0.45 * s, dn ? 26 : 8); S(P[k].rotation, 'z', up ? -0.25 * s : 0.1 * s); } P.bl.rotation.x = -sw * 0.4; P.br.rotation.x = sw * 0.4; if (!dead) { px = up ? -0.18 : dn ? 0.32 : 0; pz = sw * 0.05; } const c = P.core; c.rotation.y += dt * (dn ? 7 : 1.5); S(c.scale, 'x', dn ? 1.7 : 0.7); c.scale.y = c.scale.z = c.scale.x; P.body.position.y = P.body.userData.y + br;
    } else if (this.kind === 'scorpion') {
      const st = a === 'sting' ? -0.75 : a === 'stung' ? 1.15 : a === 'tired' ? 0.5 : br * 2; for (const k of ['tail', 'sting']) S(P[k].rotation, 'x', st, a === 'stung' ? 30 : 9); P.al.rotation.y = -(P.ar.rotation.y = a === 'sting' ? -0.4 : Math.sin(t * 3) * 0.12); P.bl.rotation.y = sw * 0.35; P.br.rotation.y = sw * 0.35; P.bl.rotation.z = Math.abs(sw) * 0.12; P.br.rotation.z = -Math.abs(sw) * 0.12;
      if (a === 'dig') P.body.rotation.z = Math.sin(t * 40) * 0.05; else P.body.rotation.z = 0;
    } else if (float) {
      if (!dead) { y = Math.sin(t * 2.2) * 0.12; px = this.mv * 0.22; }
      if (this.kind === 'shade') { const up = a === 'strike'; for (const [k, s] of [['al', 1], ['ar', -1]]) { S(P[k].rotation, 'x', up ? -2.2 : a === 'tired' ? 0.9 : 0.25 + br, a === 'tired' ? 30 : 10); S(P[k].rotation, 'y', up ? 0.5 * s : 0.1 * s); } this.fd = damp(this.fd ?? 1, a === 'fade' ? 0.02 : 1, 12, dt); }
      else { P.orbit.rotation.y += dt * (a === 'aim' ? 9 : a === 'tired' ? 0.4 : 1.6); S(P.core.scale, 'x', a === 'aim' ? 1.7 : 1); P.core.scale.y = P.core.scale.z = P.core.scale.x; }
    } else { const f = a === 'fuse' ? 1 + 0.22 * Math.abs(Math.sin(t * 22)) : 1; for (const k of ['body', 'core']) P[k].scale.setScalar(f); P.bl.rotation.y = sw * 0.5; P.br.rotation.y = sw * 0.5; if (!dead) y = Math.abs(Math.sin(w)) * 0.06 * this.mv; }
    this.sink = damp(this.sink, a === 'dig' || a === 'under' ? 1 : 0, a === 'up' ? 22 : 9, dt); y -= this.sink * 1.9;
    S(M.rotation, 'x', px, dead ? 6 : 14); S(M.rotation, 'z', pz, 8); S(M.position, 'y', y, 18); M.scale.setScalar(this.k * (this.fd ?? 1));
  }
}

// ── 공격 방식 ──  start: 공격 시작, tick: 특수 상태 진행(true 면 처리함)
const front = (e, k) => ({ x: e.pos.x + Math.sin(e.yaw) * k, z: e.pos.z + Math.cos(e.yaw) * k });
const tired = (e, t) => { e.set('spent'); e.rest = t; e.actor.act = 'tired'; e.cool = rand(...e.def.cool); };
const boom = (e) => {
  const { x, z } = e.pos, g = e.g, r = e.def.blast; sfx('boom'); g.shake(0.35); ring(x, z, r, 0xff9a3d, 0.35, 0.5); burst(x, e.pos.y + 0.6, z, 0xff8a2b, 26, { speed: 8 }); burst(x, e.pos.y + 0.6, z, 0x4a3a3a, 12, { speed: 5 }); e.actor.root.visible = false;
  if (dist2(g.player.pos, e.pos) < r) g.player.hurt(e.atk * 1.7, e.pos); for (const o of [...g.targets()]) if (o !== e && !o.boss && dist2(o.pos, e.pos) < r + o.r) o.hurt(Math.round(e.atk * 5), e.pos, true); // 다른 적도 휘말린다
};
export const WILD = {
  // 서리 늑대: 주위를 돌다가 직선으로 덮친다. 빗나가면 숨을 고른다
  wolf: {
    start(e, to) { e.yaw = to; e.set('crouch'); e.actor.act = 'crouch'; e.mark = telegraphLine(e.pos.x, e.pos.z, to, 8, 1.7, 0.7); sfx('cast'); },
    tick(e, dt, p) {
      if (e.state === 'crouch') { if (e.t > 0.7) { e.set('leap'); e.bit = false; e.actor.act = 'leap'; sfx('swing'); } }
      else if (e.state === 'leap') { e.pos.x += Math.sin(e.yaw) * 23 * dt; e.pos.z += Math.cos(e.yaw) * 23 * dt; if (!e.bit && dist2(e.pos, p.pos) < 1.35) { e.bit = true; p.hurt(e.atk, e.pos, true); } if (e.t > 0.35) tired(e, e.bit ? 0.6 : 1.3); }
    },
  },
  // 얼음 골렘: 앞쪽은 얼음 갑옷으로 막는다. 내려친 뒤 핵이 드러나면 약하다
  golem: {
    start(e, to, d) {
      e.yaw = to; e.set('raise'); e.actor.act = 'raise'; sfx('cast'); const far = d > 5, L = far ? [3, 5.6, 8.2, 10.8] : [2.4], r = far ? 1.7 : 3.9;
      L.forEach((k, i) => { const c = front(e, k), mk = telegraph(c.x, c.z, r, 1.15 + i * 0.16, () => { if (e.dead && !i) return; sfx(i ? 'ice' : 'boom'); if (!i) e.g.shake(0.35); ring(c.x, c.z, r, 0x9fe0ff, 0.3); burst(c.x, heightAt(c.x, c.z) + 0.3, c.z, 0xc8ecff, far ? 10 : 22, { speed: 6 }); const p = e.g.player; if (dist2(p.pos, c) < r) p.hurt(e.atk, c, true); }); if (!i) e.mark = mk; });
    },
    tick(e) { if (e.state === 'raise' && e.t > 1.15) tired(e, 2.3); },
    guard(e, from) { if (e.state === 'spent') return 1.35; return Math.cos(Math.atan2(from.x - e.pos.x, from.z - e.pos.z) - e.yaw) > 0.45 ? 0.4 : 1; },
  },
  // 용암 전갈: 가까우면 독침, 멀면 땅속으로 파고들어 발밑에서 솟는다
  scorpion: {
    start(e, to, d) { e.yaw = to; if (d < 3.4 && Math.random() < 0.6) { e.set('sting'); e.actor.act = 'sting'; const c = (e.spot = front(e, 1.9)); e.mark = telegraph(c.x, c.z, 1.6, 0.65); } else { e.set('dig'); e.actor.act = 'dig'; sfx('step'); burst(e.pos.x, e.pos.y + 0.3, e.pos.z, 0x5a4644, 14); } },
    tick(e, dt, p, to) {
      if (e.state === 'sting') { if (e.t > 0.65) { sfx('swing'); burst(e.spot.x, e.pos.y + 0.3, e.spot.z, HOT, 10); if (dist2(p.pos, e.spot) < 1.6) p.hurt(e.atk, e.pos); tired(e, 0.7); e.actor.act = 'stung'; } }
      else if (e.state === 'dig') { if (e.t > 0.5) { e.set('under'); e.actor.act = 'under'; } }
      else if (e.state === 'under') { e.walk(to, 6.8, dt); e.yaw = to; if ((e.dust = (e.dust || 0) - dt) < 0) { e.dust = 0.09; burst(e.pos.x, e.pos.y + 0.1, e.pos.z, 0x6a5450, 3, { speed: 2 }); sfx('step'); } if (e.t > 2.6 || dist2(e.pos, p.pos) < 0.8) { e.set('erupt'); e.mark = telegraph(e.pos.x, e.pos.z, 2.5, 0.75); } }
      else if (e.state === 'erupt') { if (e.t > 0.75) { sfx('boom'); e.g.shake(0.25); e.actor.act = 'up'; ring(e.pos.x, e.pos.z, 2.5, 0xff9a3d, 0.3); burst(e.pos.x, e.pos.y + 0.3, e.pos.z, HOT, 20, { speed: 7 }); if (dist2(p.pos, e.pos) < 2.5) p.hurt(e.atk * 1.25, e.pos); tired(e, 1.5); e.actor.act = 'up'; } }
    },
  },
  // 별그림자: 사라졌다가 등 뒤에 나타나 주위를 벤다
  shade: {
    start(e) { e.set('fade'); e.actor.act = 'fade'; sfx('wave'); burst(e.pos.x, e.pos.y + 1, e.pos.z, 0xb39cff, 12, { speed: 4 }); },
    tick(e, dt, p) {
      if (e.state === 'fade') { if (e.t > 0.5) { const a = p.yaw + Math.PI + rand(-0.5, 0.5); e.pos.x = p.pos.x + Math.sin(a) * 1.9; e.pos.z = p.pos.z + Math.cos(a) * 1.9; collide(e.pos, e.r); e.pos.y = heightAt(e.pos.x, e.pos.z); e.yaw = Math.atan2(p.pos.x - e.pos.x, p.pos.z - e.pos.z); e.set('strike'); e.actor.act = 'strike'; e.mark = telegraph(e.pos.x, e.pos.z, 2.6, 0.7); sfx('cast'); } }
      else if (e.state === 'strike' && e.t > 0.7) { sfx('swing'); ring(e.pos.x, e.pos.z, 2.6, 0xc9b8ff, 0.25, 0.9); if (dist2(p.pos, e.pos) < 2.6) p.hurt(e.atk * 1.15, e.pos); tired(e, 1.5); }
    },
  },
  // 별 파수기: 가는 선으로 조준한 뒤 빛줄기를 쏜다. 맞으면 조준이 풀린다
  sentinel: {
    start(e, to) { e.yaw = to; e.aim = to; e.set('aim'); e.actor.act = 'aim'; e.mark = telegraphLine(e.pos.x, e.pos.z, to, 15, 1.3, 0.95); sfx('cast'); },
    tick(e, dt, p) { if (e.state !== 'aim' || e.t < 0.95) return; const dx = p.pos.x - e.pos.x, dz = p.pos.z - e.pos.z, f = dx * Math.sin(e.aim) + dz * Math.cos(e.aim), q = Math.abs(dx * Math.cos(e.aim) - dz * Math.sin(e.aim)); ray(e.pos.x, e.pos.y + 1.4, e.pos.z, e.aim, 15, 0xffe6a0); sfx('ice'); if (f > 0 && f < 15 && q < 0.95) p.hurt(e.atk * 1.1, e.pos); tired(e, 1.2); },
  },
  // 폭탄 딱정벌레: 달려와 터진다. 쓰러뜨려도 잠시 뒤 터지므로 적 무리 속에서 터뜨리면 이득
  beetle: {
    start(e) { e.set('fuse'); e.actor.act = 'fuse'; e.mark = telegraph(e.pos.x, e.pos.z, e.def.blast, 1.0); sfx('cast'); },
    tick(e) { if (e.state === 'fuse' && e.t > 1) { e.blown = true; boom(e); e.die(); e.actor.root.visible = false; } },
    death(e) { if (!e.blown) { e.actor.act = 'fuse'; e.mark = telegraph(e.pos.x, e.pos.z, e.def.blast, 0.7, () => { e.blown = true; boom(e); }); } },
  },
};
export const HIDDEN = (e) => e.state === 'under' || e.state === 'erupt' || e.state === 'fade'; // 땅속에서는 맞지 않는다
export const BUSY = ['leap', 'dig', 'under', 'erupt', 'fuse', 'raise', 'sting', 'crouch', 'fade', 'strike', 'aim', 'spent'];
export function dropMark(e) { cancelFx(e.mark); e.mark = null; if (e.actor?.act !== undefined) e.actor.act = ''; }
