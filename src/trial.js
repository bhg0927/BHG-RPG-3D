// 시련의 제단: 끝없이 강해지는 적을 단계별로 막아 내는 도전 공간
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, tinted, at, vmat, flame } from './geo.js';
import { TRIAL as T, PLAYER, DUEL } from './data.js';
import { rng, rand } from './util.js';
import { Enemy, Boss } from './enemy.js';
import { clock } from './altar.js';
import { roll } from './items.js';
import { pillar, ring } from './fx.js';
import { banner } from './ui.js';
import { sfx } from './audio.js';

export class Trial {
  constructor(scene) {
    const g = (this.group = new THREE.Group()), R = rng(77), p = []; this.anim = []; this.on = false; this.wave = 0; g.visible = false; scene.add(g);
    p.push(cyl(T.r + 1.4, T.r - 1, 2.4, 28, 0x5d5870, T.x, -1.2, T.z), cyl(T.r - 1, 6, 9, 14, 0x3b3650, T.x, -6.8, T.z), cyl(12, 12, 0.06, 28, 0x726c88, T.x, 0.03, T.z), cyl(11.4, 11.4, 0.08, 28, 0x57526a, T.x, 0.03, T.z), cyl(4, 4, 0.1, 20, 0x8a7fb0, T.x, 0.03, T.z), cyl(3.5, 3.5, 0.12, 20, 0x4a4560, T.x, 0.03, T.z));
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283 + 0.26, x = T.x + Math.sin(a) * (T.r + 0.7), z = T.z + Math.cos(a) * (T.r + 0.7), h = 1.6 + R() * 3.4; p.push(box(1.3, 0.5, 1.3, 0x4a4560, x, 0.25, z, 0, a, 0), cyl(0.42, 0.5, h, 7, 0x7d7694, x, 0.5 + h / 2, z)); if (i % 3 === 0) flame(g, this.anim, x, 0.5 + h, z, 1, 0x8f7bff, i % 6 ? 0 : 30); }
    for (let i = 0; i < 26; i++) { const a = R() * 6.28, d = 30 + R() * 38, s = 0.8 + R() * 3; p.push(at(tinted(new THREE.DodecahedronGeometry(s, 0), 0x4b4560), T.x + Math.sin(a) * d, -9 + R() * 18, T.z + Math.cos(a) * d, R(), R() * 6, 0)); }
    const m = new THREE.Mesh(mergeGeometries(p), vmat()); m.castShadow = m.receiveShadow = true; g.add(m);
    const n = 500, s = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = R() * 6.28, y = R() * 1.7 - 0.7, c = Math.cos(y); s.set([T.x + Math.sin(a) * c * 140, Math.sin(y) * 140, T.z + Math.cos(a) * c * 140], i * 3); }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(s, 3)); g.add(new THREE.Points(q, new THREE.PointsMaterial({ color: 0xd8d0ff, size: 2, sizeAttenuation: false, fog: false })));
    this.gate = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.16, 6, 20), new THREE.MeshBasicMaterial({ color: 0xa9c8ff })); this.gate.position.set(T.exit.x, 1.6, T.exit.z); g.add(this.gate);
  }
  // 기억의 결투
  startDuel(g, id, r) { const c = DUEL.list.find((q) => q.id === id), b = new Boss(g, id), lv = g.player.lv; this.stop(); this.on = true; this.wave = 0; this.duel = b; this.rank = r; this.time = 0; this.skin = c.skin || false; b.cfg = { ...b.cfg, arena: { x: T.x, z: T.z, r: T.r }, need: 0, wait: 9 }; b.maxHp = Math.round(DUEL.hp(lv, r)); b.dmg = DUEL.atk(lv, r) / b.def.atk; b.exp = Math.round(b.def.exp * 0.3); b.lv = lv; b.duel = true; b.reset(); g.enemies.push(b); g.bosses.push(b); this.g = g; banner('기억의 결투', `${c.name} · ${r}단계`, 2400); }
  title() { return this.duel ? `결투 ${this.rank}단계` : `시련 ${this.wave || 1}단계`; }
  start(g) { this.stop(); this.on = true; this.wave = 0; this.wait = 3; this.lv = Math.max(1, g.player.lv - 1); this.best0 = g.st.best || 0; banner('시련의 제단', `단계마다 적이 강해집니다 · 최고 기록 ${this.best0}단계`, 2800); }
  stop() { this.on = false; const b = this.duel, g = this.g; if (!b) return; this.duel = null; b.dispose(); g.enemies = g.enemies.filter((e) => e !== b); g.bosses = g.bosses.filter((e) => e !== b); }
  // 단계별 적 구성. 난이도는 여기와 data.js 의 TRIAL 에서 조정한다
  mobs(w) {
    if (w % 5 === 0) return [...Array(Math.min(3, w / 5)).fill('dragon'), 'mage', 'rogue'];
    const pool = ['slime', 'minion', 'bat', ...(w > 2 ? ['rogue', 'minion'] : []), ...(w > 5 ? ['warrior', 'mage', 'wolf', 'beetle'] : []), ...(w > 7 ? ['spirit', 'warrior', 'scorpion', 'golem'] : []), ...(w > 10 ? ['shade', 'sentinel', 'shade'] : [])];
    return Array.from({ length: Math.min(9, 3 + Math.floor(w / 2)) }, () => pool[Math.floor(rand(pool.length))]);
  }
  spawn(g) {
    const w = ++this.wave, lv = this.lv + Math.floor((w - 1) * T.lvUp + (w - 1) ** 2 * T.lvUp2), list = this.mobs(w), frost = w % 5 === 4; banner(`${w}단계`, w % 5 === 0 ? '강적이 나타났습니다' : frost ? '서리의 단계 · 맞으면 느려집니다' : '', 1500); sfx('boom');
    list.forEach((k, i) => { const a = (i / list.length) * 6.283 + rand(0.6), x = T.x + Math.sin(a) * 12, z = T.z + Math.cos(a) * 12, e = new Enemy(g, k, lv, { x: T.x, z: T.z }, frost); e.temp = e.minor = true; e.exp = Math.round(e.exp * T.exp); e.pos.set(x, 0, z); e.set('chase'); e.cool = 1.2 + rand(1.2); g.enemies.push(e); pillar(x, z, 0x9f8bff, 1.1, 0.8); });
  }
  clear(g) {
    const w = this.wave, p = g.player; this.wait = 3.5; g.st.best = Math.max(g.st.best || 0, w); sfx('quest'); ring(T.x, T.z, 15, 0xffd977, 0.8); p.gold += 10 + w * 8; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.15); p.mp = Math.min(p.maxMp, p.mp + p.maxMp * 0.3); let t = `골드 +${10 + w * 8}`;
    if (w % 2 === 0 && p.potions < PLAYER.maxPotions) { p.potions++; t += ' · 물약 +1'; } if (w % 5 === 0) { g.give(roll(p.lv + 1, w >= 15 ? 3 : w >= 10 ? 2 : 1)); p.giveRune(); t += ' · 장비와 룬 획득'; } banner(`${w}단계 돌파`, t + (w > this.best0 ? ' · 최고 기록!' : ''), 2300); g.save();
  }
  get left() { return this.g.enemies.filter((e) => e.temp && !e.dead).length; }
  text() { if (this.duel) return this.duel.dead ? `승리 · ${clock(this.time)}` : clock(this.time); return this.wait > 0 ? `다음 단계까지 ${Math.ceil(this.wait)}초` : `남은 적 ${this.left}`; }
  update(dt, g) { this.g = g; if (!this.on || g.player.dead) return; if (this.duel) { if (this.duel.active) this.time += dt; return; } if (this.wait > 0) { this.wait -= dt; if (this.wait <= 0) this.spawn(g); } else if (!this.left) this.clear(g); }
  draw(t, v) { this.group.visible = v; if (!v) return; for (const f of this.anim) f(t); this.gate.rotation.y = t; }
}
