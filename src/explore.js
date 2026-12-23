// 돌아다니는 재미: 야영지 점령, 숨은 보물, 돌발 전투, 필드 보스, 말타기, 지도 안개
import * as THREE from 'three';
import { FORTS, TREASURES, CHAMPS, CAMPS, SNOW_CAMPS, FIRE_CAMPS, WAYPOINTS, ARENA, SNOW, FIRE, VILLAGE, REGION, FIELD, EVENT, RIDE_STAGE } from './data.js';
import { Enemy } from './enemy.js';
import { setFlag, makeMound, FORT_R } from './forts.js';
import { makeHorse } from './horse.js';
import { makeChest } from './dungeon.js';
import { makeHuman } from './characters.js';
import { heightAt, collide } from './world.js';
import { lavaAt } from './fire.js';
import { roll } from './items.js';
import { banner, toast } from './ui.js';
import { burst, pillar, ring } from './fx.js';
import { sfx } from './audio.js';
import { dist2, rand, clamp } from './util.js';

// ── 지도 안개 ── 20m 칸. 가 본 곳만 지도에 드러난다
const C = 20, X0 = -360, Z0 = -240, NX = 36, NZ = 17, SEE = 48, HEX = Math.ceil((NX * NZ) / 4);
const land = []; for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = Math.abs(X0 + (i + 0.5) * C), z = Z0 + (j + 0.5) * C; if ((x < FIELD.x && z > FIELD.north && z < FIELD.south) || (x > REGION.near && x < REGION.far && z > REGION.north && z < REGION.south)) land.push(j * NX + i); }
const ARENAS = [ARENA, SNOW.arena, FIRE.arena], ALL = [...CAMPS, ...SNOW_CAMPS, ...FIRE_CAMPS];
const open = (x, z) => { const q = { x, z }; collide(q, 0.8); return Math.hypot(q.x - x, q.z - z) < 0.2 && !lavaAt(q) && heightAt(x, z) > -0.7; };

export const explore = {
  event: null, wait: EVENT.first, fog: new Uint8Array(NX * NZ), horse: null, quiet: false,
  init(g) {
    this.g = g; const S = g.scene, T = g.things; this.guest = { x: 0, z: 5000, r: 0 };
    // 점령하면 열리는 상자
    this.chests = FORTS.map((f, i) => { const m = makeChest(); m.position.set(f.chest.x, f.chest.y, f.chest.z); m.rotation.y = f.face; S.add(m); T.push({ x: f.chest.x, z: f.chest.z, r: 2.4, label: `${f.fort} 상자`, ok: () => !this.mine(i), on: () => toast('적을 모두 쓰러뜨리면 열립니다') }); return m; });
    this.mounds = TREASURES.map((t, i) => { const m = makeMound(); m.position.set(t.x, heightAt(t.x, t.z), t.z); S.add(m); T.push({ ...t, r: 2.3, label: '파헤치기', ok: () => !this.has('dig', i), on: () => this.dig(i) }); return m; });
    const u = this.guest; T.push({ get x() { return u.x; }, get z() { return u.z; }, r: 3, label: '상인의 답례 받기', ok: () => this.event?.type === 'merchant' && this.event.won, on: () => this.thank() });
  },
  has(k, i) { return (this.g.st[k] || []).includes(i); }, mine(i) { return this.has('forts', i); },
  // 저장을 불러온 뒤: 깃발, 상자, 안개를 저장에 맞춘다
  begin() {
    const st = this.g.st; for (const k of ['forts', 'dig', 'champs']) st[k] ||= []; this.stop(); this.wait = EVENT.first; FORTS.forEach((f, i) => { setFlag(i, this.mine(i)); this.chests[i].userData.open(this.mine(i)); });
    this.fog.fill(0); if (st.fog) for (let i = 0; i < NX * NZ; i++) this.fog[i] = (parseInt(st.fog[i >> 2], 16) >> (i & 3)) & 1; for (const w of WAYPOINTS) if (w.id === 'village' || (st.wp || []).includes(w.id)) this.reveal(w); this.pack();
  },
  // 저장 전에 지금 목록으로 필드 몬스터를 만든다. 점령한 야영지는 비워 둔다
  spawn(add) { CHAMPS.forEach((c, i) => add(new Enemy(this.g, c.kind, c.lv, { x: c.x, z: c.z }, c.skin, true, { champ: i, hp: c.hp, atk: c.atk, exp: c.exp, tint: c.tint, def: { name: c.name, scale: c.scale, r: c.r, sight: 17, poise: true, respawn: 600 } }))); },
  // ── 야영지 점령 ──
  killed(e) {
    const g = this.g, st = g.st, p = g.player;
    if (e.fort >= 0 && !this.mine(e.fort) && !g.enemies.some((q) => q.fort === e.fort && !q.dead)) this.capture(e.fort);
    if (e.champ >= 0) { const first = !this.has('champs', e.champ); if (first) st.champs.push(e.champ); g.gold(e.lv * 45, e.pos); g.dropItem(roll(e.lv + 2, first ? 2 : 1), { x: e.pos.x, z: e.pos.z + 2.5 }); if (Math.random() < 0.12 || (first && st.champs.length === CHAMPS.length)) g.dropItem(roll(e.lv + 2, 3), { x: e.pos.x + 2.5, z: e.pos.z }); g.shake(0.7); sfx('level'); ring(e.pos.x, e.pos.z, 12, 0xffd977, 1); banner(`${e.def.name} 처치`, first ? `필드 보스 ${st.champs.length}/${CHAMPS.length}` : '10분 뒤 다시 나타납니다', 3200); }
    const E = this.event; if (E?.type === 'gold' && e === E.mob) { g.gold(40 + e.lv * 30, e.pos); g.dropItem(roll(e.lv + 1, Math.random() < 0.3 ? 2 : 1), { x: e.pos.x, z: e.pos.z }); banner('황금 슬라임을 잡았다', '', 1800); sfx('level'); p.gain(e.lv * 12); this.event = null; }
  },
  capture(i) {
    const g = this.g, f = FORTS[i], st = g.st; st.forts.push(i); setFlag(i, true); sfx('level'); g.shake(0.4); pillar(f.x, f.z, 0x7fc0ff, 2.2, 1.2); ring(f.x, f.z, FORT_R + 2, 0x7fc0ff, 0.9);
    g.enemies = g.enemies.filter((e) => e.fort !== i || !(e.dead && e.t > 5)); g.openChest(this.chests[i], 1, f.lv + 1); g.player.gain(40 + f.lv * 30); const L = FORTS.map((q, k) => k).filter((k) => FORTS[k].reg === f.reg), all = L.every((k) => this.mine(k));
    banner(`${f.fort} 점령`, all ? '이 지역의 야영지를 모두 되찾았습니다! 특별한 장비가 나타났습니다' : `되찾은 야영지 ${st.forts.length}/${FORTS.length} · 이제 이곳 모닥불에서 쉴 수 있습니다`, 3600); if (all) g.dropItem(roll(f.lv + 3, 2), { x: f.x + 2, z: f.z + 2 }); g.save();
  },
  // 되찾은 야영지는 쉬는 곳이 된다
  resting(p) { return FORTS.some((f, i) => this.mine(i) && dist2(f, p) < 7); },
  // ── 숨은 보물 ──
  dig(i) { const g = this.g, t = TREASURES[i]; g.st.dig.push(i); sfx('quest'); burst(t.x, heightAt(t.x, t.z) + 0.4, t.z, 0x8a6a48, 22, { speed: 5 }); burst(t.x, heightAt(t.x, t.z) + 0.8, t.z, 0xffd977, 26, { speed: 5 }); g.gold(30 + t.lv * 22, t); g.dropItem(roll(t.lv + 1, Math.random() < 0.3 ? 2 : 1), { x: t.x + 1.6, z: t.z }); banner('숨은 보물', `${g.st.dig.length}/${TREASURES.length}`, 2000); g.save(); },
  // ── 돌발 전투 ── 싸우지 않고 돌아다닌 시간만 센다
  roam(dt) {
    const g = this.g, p = g.player.pos, st = g.st; if (this.event) return g.vent || g.boss.active ? this.stop() : this.play(dt); // 이야기 전투가 시작되면 돌발 전투는 끝난다
    if (this.quiet || st.stage < 1 || g.player.lv < 2 || !(g.inField || g.cold || g.hot) || g.boss.active || g.vent || g.fighting() || g.player.speed < 3) return; if (Math.abs(p.x) > FIELD.x - 6 && Math.abs(p.x) < REGION.near + 6) return;
    if (dist2(p, VILLAGE) < 38 || [SNOW.camp, FIRE.camp].some((c) => dist2(c, p) < 28) || ARENAS.some((a) => dist2(a, p) < 45) || CHAMPS.some((c) => dist2(c, p) < 35) || FORTS.some((c) => dist2(c, p) < 22)) return;
    if ((this.wait -= dt) > 0) return; const L = ['ambush', 'merchant', 'gold'].filter((k) => k !== this.last); this.start(L[Math.floor(rand(L.length))]);
  },
  add(kind, x, z, lv, o) { const g = this.g, e = new Enemy(g, kind, lv, { x, z }, g.hot ? 'fire' : g.cold, false, o); e.temp = e.guest = true; /* guest: 용암 심장의 수호자로 세지 않는다 */ e.spawn(!o); e.pos.set(x, heightAt(x, z), z); g.enemies.push(e); return e; },
  around(c, r0, r1, a) { for (let n = 0; n < 24; n++) { const b = a + (n % 2 ? 1 : -1) * n * 0.26, r = rand(r0, r1), x = c.x + Math.sin(b) * r, z = c.z + Math.cos(b) * r; if (open(x, z)) return { x, z }; } return null; },
  start(type) {
    const g = this.g, p = g.player, c = ALL.reduce((a, b) => (dist2(a, p.pos) < dist2(b, p.pos) ? a : b)), lv = c.lv, mobs = c.mobs.filter((k) => !['dragon', 'golem', 'beetle'].includes(k)); while (mobs.length < 3) mobs.push(g.cold ? 'wolf' : 'minion'); this.wait = 6;
    const far = type === 'ambush' ? 0 : 15, at = far ? this.around(p.pos, 13, 17, p.yaw) : { x: p.pos.x, z: p.pos.z }; if (!at) return; const E = { type, x: at.x, z: at.z, t: 0, won: false, lv };
    if (type === 'gold') { E.mob = this.add('slime', at.x, at.z, lv, { hp: Math.round(p.atk * 7), exp: 10, tint: 0xffd040, flee: true, def: { name: '황금 슬라임', speed: 7.4, sight: 0 } }); banner('황금 슬라임이다!', '달아나기 전에 잡으세요', 2400); sfx('perfect'); }
    else { const L = mobs.slice(0, 3).map((k, i) => { const q = this.around(at, type === 'ambush' ? 7 : 3, type === 'ambush' ? 9 : 5, p.yaw + i * 2.1); return q && { k, q }; }).filter(Boolean); if (L.length < 2) return; E.mobs = L.map(({ k, q }) => { const e = this.add(k, q.x, q.z, lv, type === 'ambush' ? undefined : {}); pillar(q.x, q.z, 0xff6a50); return e; }); }
    if (type === 'ambush') { banner('습격이다!', '숨어 있던 적이 나타났습니다', 2000); sfx('boom'); }
    if (type === 'merchant') { this.npc ||= makeHuman({ cloth: 0x7a4f8a, cloth2: 0xc9a35a, dress: true, hood: 0xc9a35a, skin: 0xe8bf98 }); this.npc.root.position.set(at.x, heightAt(at.x, at.z), at.z); g.scene.add(this.npc.root); this.guest.x = at.x; this.guest.z = at.z; banner('도와주세요!', '떠돌이 상인이 몬스터에게 둘러싸였습니다', 2600); sfx('hurt'); }
    this.last = type; this.event = E;
  },
  play(dt) {
    const g = this.g, E = this.event, p = g.player; E.t += dt; const away = dist2(E.mob ? E.mob.pos : E, p.pos);
    if (E.type === 'gold') { if (E.t > EVENT.gold || away > 60) { if (away < 60) { burst(E.mob.pos.x, E.mob.pos.y + 0.6, E.mob.pos.z, 0xffd040, 24); toast('황금 슬라임이 사라졌습니다'); } this.stop(); } return; }
    if (away > 55) { toast(E.type === 'merchant' && !E.won ? '상인과 멀어졌습니다' : '적을 따돌렸습니다'); return this.stop(); }
    if (!E.won && !E.mobs.some((e) => !e.dead)) { E.won = true; const n = 25 + E.lv * 12; p.gain(n); if (E.type === 'ambush') { g.gold(20 + E.lv * 9, p.pos); if (p.potions < 5) { p.potions++; } banner('습격을 물리쳤다', '물약과 골드를 얻었습니다', 2000); sfx('quest'); this.event = null; } else { banner('상인을 구했다', '상인에게 말을 걸어 보세요', 2400); sfx('quest'); } }
  },
  thank() { const g = this.g, E = this.event, p = g.player; toast('상인: “덕분에 살았습니다! 약소하지만 받아 주세요.”'); p.potions = Math.min(5, p.potions + 2); g.gold(40 + E.lv * 20, p.pos); g.give(roll(E.lv + 1, 1)); sfx('level'); burst(E.x, heightAt(E.x, E.z) + 1, E.z, 0xffd977, 24); this.event = null; this.hideNpc(); g.save(); },
  hideNpc() { this.npc?.root.removeFromParent(); this.guest.z = 5000; },
  stop() { const E = this.event; if (E) { const L = [E.mob, ...(E.mobs || [])]; this.g.enemies = this.g.enemies.filter((e) => { if (L.includes(e)) { e.dispose(); return false; } return true; }); } this.event = null; this.wait = rand(...EVENT.wait); this.hideNpc(); },
  text() { const E = this.event; if (!E) return ''; const n = E.mobs?.filter((e) => !e.dead).length; return E.type === 'gold' ? `황금 슬라임 잡기 (${Math.ceil(EVENT.gold - E.t)}초)` : E.won ? '상인에게 말 걸기' : `${E.type === 'ambush' ? '습격 물리치기' : '상인 구하기'} (남은 적 ${n})`; },
  // 싸우는 중인 필드 보스는 화면 위에 체력을 보여 준다
  foe() { const p = this.g.player.pos; return this.g.enemies.find((e) => e.champ >= 0 && !e.dead && e.actor && !['idle', 'wander', 'return', 'rise'].includes(e.state) && dist2(e.pos, p) < 32) || null; },
  // ── 말타기 ──
  canRide() { const g = this.g; return g.st.stage >= RIDE_STAGE && (g.inField || g.cold || g.hot) && !g.player.dead; },
  ride(on) {
    const g = this.g, p = g.player; if (!!on === !!p.ride) return; if (on) { if (!this.canRide()) return toast(g.st.stage < RIDE_STAGE ? '재의 군주를 쓰러뜨리면 마을에서 말을 빌려줍니다' : '이곳에서는 말을 탈 수 없습니다'); if (g.fighting()) return toast('전투 중에는 말을 부를 수 없습니다'); this.horse ||= makeHorse(); g.scene.add(this.horse.root); p.ride = this.horse; sfx('quest'); burst(p.pos.x, p.pos.y + 0.4, p.pos.z, 0xcbbd98, 12); }
    else { p.ride.root.removeFromParent(); p.ride = null; p.sit(false); burst(p.pos.x, p.pos.y + 0.4, p.pos.z, 0xcbbd98, 8); }
  },
  // ── 지도 안개 ──
  reveal(p) { let n = 0; const a = clamp(Math.floor((p.x - SEE - X0) / C), 0, NX - 1), b = clamp(Math.floor((p.x + SEE - X0) / C), 0, NX - 1); for (let j = Math.max(0, Math.floor((p.z - SEE - Z0) / C)); j <= Math.min(NZ - 1, Math.floor((p.z + SEE - Z0) / C)); j++) for (let i = a; i <= b; i++) { const k = j * NX + i; if (!this.fog[k] && Math.hypot(X0 + (i + 0.5) * C - p.x, Z0 + (j + 0.5) * C - p.z) < SEE) { this.fog[k] = 1; n++; } } if (n) this.veil = null; return n; },
  pack() { let s = ''; for (let i = 0; i < HEX; i++) { let v = 0; for (let b = 0; b < 4; b++) v |= (this.fog[i * 4 + b] || 0) << b; s += v.toString(16); } this.g.st.fog = s; },
  seen(q) { if (Math.abs(q.z) > 600 || Math.abs(q.x) > 600) return true; const i = Math.floor((q.x - X0) / C), j = Math.floor((q.z - Z0) / C); return i < 0 || j < 0 || i >= NX || j >= NZ || !!this.fog[j * NX + i]; },
  get known() { return Math.floor((land.filter((k) => this.fog[k]).length / land.length) * 100); },
  // 지도 위에 덮는 안개 그림. 칸을 부드럽게 늘려 그린다
  cover(c) { if (!this.veil) { const v = (this.veil = document.createElement('canvas')); v.width = NX + 8; v.height = NZ + 8; const x = v.getContext('2d'); x.fillStyle = '#2b2735'; x.fillRect(0, 0, NX + 8, NZ + 8); /* 바깥 4칸은 늘 가린다 */ for (let k = 0; k < NX * NZ; k++) if (this.fog[k]) x.clearRect((k % NX) + 4, Math.floor(k / NX) + 4, 1, 1); } c.globalAlpha = 0.95; c.imageSmoothingEnabled = true; c.drawImage(this.veil, X0 - 4 * C, Z0 - 4 * C, (NX + 8) * C, (NZ + 8) * C); c.globalAlpha = 1; },
  marks() { const L = []; FORTS.forEach((f, i) => { if (this.seen(f)) L.push({ x: f.x, z: f.z, c: this.mine(i) ? '#6fb8ff' : '#ff8a5a', n: f.fort }); }); CHAMPS.forEach((c) => { if (this.seen(c)) L.push({ x: c.x, z: c.z, c: '#ff5ad0', n: c.name }); }); if (this.event) L.push({ x: this.event.mob?.pos.x ?? this.event.x, z: this.event.mob?.pos.z ?? this.event.z, c: '#ffe65a' }); return L; },
  log() { const st = this.g.st; return `<div><h3>탐험 기록</h3>지도 ${this.known}% · 되찾은 야영지 ${st.forts.length}/${FORTS.length} · 숨은 보물 ${st.dig.length}/${TREASURES.length} · 필드 보스 ${st.champs.length}/${CHAMPS.length}</div>`; },
  step(dt) {
    const g = this.g, p = g.player; if (g.mode !== 'play') return; if (p.ride && !this.canRide()) this.ride(false); if (g.under || g.star || g.trial.on || Math.abs(p.pos.z) > 600) return;
    this.roam(dt); if ((this.look = (this.look || 0) - dt) <= 0) { this.look = 0.3; if (this.reveal(p.pos)) this.pack(); }
    // 가까운 보물은 반짝임으로 알린다
    if ((this.glint = (this.glint || 0) - dt) <= 0) { this.glint = 0.45; TREASURES.forEach((t, i) => { if (dist2(t, p.pos) < 32 && !this.has('dig', i)) burst(t.x, heightAt(t.x, t.z) + 0.6, t.z, 0xffe08a, 3, { speed: 1.2, grav: -1.5, life: 1.3, size: 0.09, up: 1, spread: 0.7 }); }); }
  },
  draw(dt) { const p = this.g.player.pos; TREASURES.forEach((t, i) => { this.mounds[i].visible = !this.has('dig', i) && dist2(t, p) < 70; }); FORTS.forEach((f, i) => { this.chests[i].visible = dist2(f, p) < 90; }); if (this.npc?.root.parent) { this.npc.play(this.event?.won ? 'Interact' : 'Hit_A', { speed: this.event?.won ? 0.7 : 0.6 }); this.npc.root.rotation.y = Math.atan2(p.x - this.guest.x, p.z - this.guest.z); this.npc.update(dt); } },
};
