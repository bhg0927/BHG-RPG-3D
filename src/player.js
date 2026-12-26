import { makeHuman } from './characters.js';
import { GEAR, arms, shield } from './gear.js';
import { buzz } from './phone.js';
import { PLAYER, CLASSES, COMBO, TALENTS, TALENT_MAX, SKILLS, ULTS, TRIGS, cleanBuild, RUNES, RUNE_SLOTS, RUNE_NEED, MULTI, BOOM, runeLevel, runeFits, cleanRunes, cleanMast, runeOf, runeClash, ultsOf, KEYS, KEY_LV, KEY, VARS, VAR_NEED, skillsOf, START, VILLAGE, SNOW, FIRE, STAR, DIFF, PERFECT, RIDE_SPEED, expNeed } from './data.js';
import { collide, heightAt, insideBuilding } from './world.js';
import { lavaAt } from './fire.js';
import { wet } from './field.js';
import { input, moveVec } from './input.js';
import { turnTo, dist2, rand, angDiff, damp, lerp } from './util.js';
import { taste, stats, starter, valid, artNo, SLOTS, BAG_SIZE } from './items.js';
import { shape } from './itemart.js';
import { slash, spark, ring, burst, pillar, falling, area, beam, zap, mine, puff, boom, smash, swirl, hue } from './fx.js';
import { sfx } from './audio.js';
import { number, toast, banner } from './ui.js';
import { PORTAL_CAST } from './portal.js';

// 스킬마다 자동 조준 거리와 동작(이름, 빠르기)
const REACH = { spin: 4.5, wave: 14, slam: 5.5, dash: 7, throw: 9, nova: 4.5, rain: 15, pierce: 20, fan: 10, trap: 9, home: 17, meteor: 14, arc: 12, lance: 15, ray: 11 }, DASH = 21;
const ANIM = { spin: ['2H_Melee_Attack_Spinning', 1.9], ray: ['Spellcasting', 1.4], wave: ['1H_Melee_Attack_Slice_Horizontal', 1.6], slam: ['2H_Melee_Attack_Chop', 1.7], dash: ['1H_Melee_Attack_Slice_Diagonal', 1.7], throw: ['1H_Melee_Attack_Slice_Horizontal', 1.5], rain: ['2H_Ranged_Shoot', 1.8], pierce: ['2H_Ranged_Shoot', 1.5], fan: ['2H_Ranged_Shoot', 1.8], trap: ['Interact', 2.2], home: ['2H_Ranged_Shoot', 2.1], nova: ['Spellcast_Raise', 2.4], meteor: ['Spellcast_Raise', 1.8], arc: ['Spellcast_Shoot', 1.9], lance: ['Spellcast_Shoot', 2.2] };
const LOOP = ['spin', 'ray']; // 누르고 있는 동안 동작이 이어지는 스킬
export class Player {
  constructor(g) {
    this.g = g; this.cds = { dodge: { left: 0, max: 0.8 }, sub: { left: 0, max: 5 }, ult: { left: 0, max: 38 }, potion: { left: 0, max: 4 } }; this.load({});
  }
  // 이 값이 달라지면 몸을 새로 만든다
  fitKey() { const e = this.eq || {}, c = this.cls; return [c, e.weapon?.r || 0, shape(e.weapon, c), e.armor?.r || 0, e.shield ? e.shield.r + shape(e.shield, c) : ''].join('.'); }
  // 직업과 장비 등급에 맞는 몸을 만든다
  body() {
    const c = this.cls, w = this.eq?.weapon?.r || 0, a = this.eq?.armor?.r || 0, G = GEAR[c], q = shape(this.eq?.weapon, c), sh = this.eq?.shield, si = shape(sh, c); this.fit = this.fitKey();
    return makeHuman({ hero: true, kit: (k) => { if (q) arms(k, q, w); else if (w) G.weapon(k, w); if (sh) shield(k, +si, sh.r, c); if (a) G.armor(k, a); }, hairdo: c === 'warrior' && a === 3 ? 'cap' : undefined, ...{ warrior: { cloth: 0x2c4159, cloth2: 0x1f2f42, cape: 0x6e1f20, hair: 0x3d2a1f, pants: 0x35302c, boots: 0x3f2b1e, stubble: true, armor: true, sword: true }, ranger: { cloth: 0x454f35, cloth2: 0x2f3826, pants: 0x352c24, boots: 0x3a281c, cape: 0x2a3626, hair: 0x5e3820, stubble: true, gear: { from: 'rogue', hat: 'Skeleton_Rogue_Hood', tint: 0x6f7d5c, weapon: 'crossbow' } }, mage: { cloth: 0x38355f, cloth2: 0x232242, dress: true, cape: 0x1e1d38, hair: 0xb9b2a4, gear: { from: 'mage', hat: 'Skeleton_Mage_Hat', tint: 0x6468a8, weapon: 'staff' } } }[c] });
  }
  // 직업을 바꾸면 모델과 기술을 새로 만든다
  setClass(c) {
    if (!CLASSES[c]) c = 'warrior'; this.cls = c; this.C = CLASSES[c]; this.equipSkills(); for (const k of ['sub', 'ult']) { this.cds[k].max = this.sk[k].cd; this.cds[k].left = 0; } this.storm = 0; this.buff = this.aura = null; const old = this.actor;
    this.actor = this.body();
    this.pos = this.actor.root.position; this.g.scene.add(this.actor.root); if (old) { this.pos.copy(old.root.position); this.actor.root.rotation.copy(old.root.rotation); old.dispose(); } this.actor.play('Idle', { fade: 0 }); if (this.eq) { this.calc(); this.set('move'); }
  }
  // 등록한 빌드를 버튼과 연동 칸에 연결한다
  equipSkills() { const b = (this.build ||= cleanBuild())[this.cls]; this.main = b.main; taste.cls = this.cls; taste.main = b.main; this.sk = { sub: { id: b.sub, name: SKILLS[b.sub].name, icon: SKILLS[b.sub].icon, ...SKILLS[b.sub].aux }, ult: { id: b.ult, ...ULTS[b.ult] } }; }
  open(id) { return SKILLS[id]?.cls === this.cls && this.lv >= (SKILLS[id].lv || 1); }
  // 스킬 구성이 바뀐 뒤 정리: 쓰던 도중에 바뀌어도 어긋나지 않게 하고, 바꿔 가며 대기 시간을 건너뛰지 못하게 한다
  retune() { const u = this.cds.ult.left; this.combo = 0; if (['main', 'attack', 'shoot'].includes(this.state)) this.set('move'); this.buff = this.aura = null; this.storm = 0; this.linkT = this.huntT = 0; this.equipSkills(); this.calc(); this.cds.ult.left = Math.min(u, this.cds.ult.max); this.cds.sub.left = this.cds.sub.max; }
  // 주력으로 바꾸는 스킬이 연동에 있으면 서로 자리를 바꾼다
  setMain(id) { if (!this.open(id) || this.main === id) return false; const b = this.build[this.cls], old = b.main; b.main = id; if (b.sub === id) b.sub = SKILLS[old].aux ? old : skillsOf(this.cls).find((k) => SKILLS[k].aux && k !== id && this.open(k)); b.runes = b.runes.filter((r) => runeFits(r, id)); this.retune(); return true; }
  setSub(id) { const b = this.build[this.cls]; if (!this.open(id) || !SKILLS[id].aux || id === b.main || id === b.sub) return false; b.sub = id; this.retune(); return true; }
  setTrig(k) { const b = this.build[this.cls]; if (!Object.hasOwn(TRIGS, k) || b.trig === k) return false; b.trig = k; this.retune(); return true; }
  ultOpen(id) { return ULTS[id]?.cls === this.cls && this.lv >= ULTS[id].lv; }
  setUlt(id) { const b = this.build[this.cls]; if (!this.ultOpen(id) || b.ult === id) return false; b.ult = id; this.retune(); return true; }
  // 저장해 둔 다른 빌드로 바꾼다
  swapBuild(i) { const b = this.build[this.cls], { sets, n, ...now } = b, to = sets[i]; if (!to || i === n) return false; const L = [...sets]; L[n] = now; L[i] = null; this.build[this.cls] = { ...to, n: i, sets: L }; this.retune(); return true; }
  // 추천 빌드를 지금 칸에 넣는다. 아직 못 쓰는 룬·궁극기는 건너뛰고, 빠진 룬 이름을 돌려준다
  applyPreset(q) {
    if (!this.open(q.main)) return null; const b = this.build[this.cls], L = skillsOf(this.cls), miss = q.runes.filter((r) => !this.owns(r)); b.main = q.main; b.sub = [q.sub, ...L].find((k) => SKILLS[k].aux && k !== q.main && this.open(k)); b.trig = q.trig; if (this.ultOpen(q.ult)) b.ult = q.ult; b.runes = q.runes.filter((r) => this.owns(r)).slice(0, this.slots);
    b.keys = KEY_LV.map((l, i) => (this.lv >= l ? q.keys[i] : '')); this.retune(); return miss.map((r) => runeOf(r).name);
  }
  // ── 핵심 특성과 각인 ──
  has(k) { return this.lv >= KEYS[k].lv && this.build[this.cls].keys.includes(k); }
  // 고를 수 있는데 비어 있는 핵심 특성 수
  get keyFree() { return KEY_LV.filter((l, i) => this.lv >= l && !this.build[this.cls].keys[i]).length; }
  setKey(k) { const i = KEY_LV.indexOf(KEYS[k]?.lv); if (i < 0 || this.lv < KEY_LV[i]) return false; const L = this.build[this.cls].keys; L[i] = L[i] === k ? '' : k; this.linkT = this.huntT = 0; this.calc(); return true; }
  // 지금 효과가 있는 각인(전설 무기에 새겨진 스킬이 주력일 때)
  get engraved() { const w = this.eq?.weapon; return w?.r === 3 && w.q === this.main ? w.q : ''; }
  // 핵심 특성에 따른 피해 배율. M 이 없으면 연동·궁극기, proc 은 주력에서 나온 추가 피해
  power(M) {
    const main = M || this.proc, aux = !main && !this.blazing; let k = 1; if (this.has('solo')) k *= main ? KEY.solo : aux ? KEY.soloAux : 1; if (main && this.linkT > 0) k *= KEY.link; if (main && this.runesOn && this.worn.length && this.has('over')) k *= KEY.over;
    if (this.has('glass')) k *= KEY.glass; if (this.huntT > 0) k *= KEY.hunt; if (main && this.buff?.dmg) k *= this.buff.dmg; return k;
  }
  // r 안의 적을 (x, z) 쪽으로 당긴다. 보스는 꿈쩍 않고 덩치 큰 적은 덜 끌린다
  pull(x, z, r, v) { for (const e of this.g.targets()) { const dx = x - e.pos.x, dz = z - e.pos.z, d = Math.hypot(dx, dz); if (e.boss || e.dead || d > r || d < 1.2) continue; const k = Math.min(v, d * 4) * (e.def.poise ? 0.4 : 1) / d; e.kx = dx * k; e.kz = dz * k; } }
  // 불타는 땅: 3초 동안 0.5초마다 5%
  scorch(x, z, r, mult, M) { area(x, z, r, 0xff7a2a, 3); for (let i = 1; i <= 6; i++) this.after(i * 0.5, () => { burst(x + rand(-r, r) * 0.6, heightAt(x, z) + 0.2, z + rand(-r, r) * 0.6, 0xff8a2b, 4, { speed: 2, grav: -2 }); this.areaHit(x, z, r, mult * 0.05, false, 2, M); }); }
  // ── 룬 ──
  get slots() { return RUNE_SLOTS.filter((l) => this.lv >= l).length; }
  // 변형 룬은 그 스킬의 숙련으로 얻는다
  owns(id) { const v = VARS[id]; return v ? (this.mast[v.skill] || 0) >= v.need : this.runeLv(id) > 0; }
  practice(n) { const id = this.main, old = this.mast[id] || 0; if (old >= VAR_NEED[1]) return; const now = (this.mast[id] = Math.min(VAR_NEED[1], old + n)), L = VAR_NEED.map((x, i) => (old < x && now >= x ? VARS[`${id}_${i + 1}`].name : '')).filter(Boolean); if (L.length) { this.g.fresh = true; toast(`${SKILLS[id].name} 변형 룬 획득: ${L.join(', ')}`); sfx('quest'); pillar(this.pos.x, this.pos.z, 0xffd977, 0.8, 0.9); } }
  runeLv(id) { return runeLevel(this.runes[id] || 0); }
  // 지금 효과가 있는 룬(레벨로 열린 칸까지만)
  get worn() { return this.build[this.cls].runes.slice(0, this.slots); }
  get runeCost() { return this.worn.reduce((a, r) => a + runeOf(r).mp, 0) * (this.has('over') ? KEY.overMp : 1) * (this.worn.includes('thrift') ? 1 - RUNES.thrift.v[this.runeLv('thrift') - 1] : 1); }
  // 끼우거나 뺀다. 실패하면 이유를 돌려준다
  toggleRune(id) {
    const b = this.build[this.cls], i = b.runes.indexOf(id); if (i >= 0) { b.runes.splice(i, 1); return ''; } if (!this.owns(id)) return '아직 얻지 못한 룬입니다'; if (!runeFits(id, this.main)) return '지금 주력 스킬에는 맞지 않는 룬입니다';
    const L = b.runes.filter((r) => !runeClash(id, r)); if (L.length >= this.slots) return this.slots ? '룬 칸이 가득 찼습니다. 먼저 하나를 빼세요' : `룬 칸은 레벨 ${RUNE_SLOTS[0]}에 열립니다`; b.runes = [...L, id]; return '';
  }
  // i 번째 칸에 끼운다. 이미 룬이 있으면 바꿔 끼우고, 끼운 룬을 다시 고르면 뺀다
  putRune(id, i) { const b = this.build[this.cls], old = [...b.runes]; if (!old.includes(id) && i < this.slots) b.runes = old.filter((_, n) => n !== i); const w = this.toggleRune(id); if (w) b.runes = old; else if (!old.includes(id)) b.runes.splice(i, 0, b.runes.pop()); return w; }
  // 룬 하나를 얻는다. 아직 없는 룬이 더 잘 나온다. 모두 최고 단계면 골드로 준다
  giveRune(fit) {
    let L = Object.keys(RUNES).filter((r) => (this.runes[r] || 0) < RUNE_NEED[2]); if (!L.length) { this.gold += 150; return toast('모든 룬이 최고 단계입니다. 골드 +150'); } if (fit) { const q = L.filter((r) => !this.runes[r] && runeFits(r, this.main)); if (q.length) L = q; }
    L = L.flatMap((r) => (this.runes[r] ? [r] : [r, r, r])); const id = L[Math.floor(rand(L.length))], old = this.runeLv(id), n = (this.runes[id] = (this.runes[id] || 0) + 1), lv = this.runeLv(id), R = RUNES[id]; this.g.fresh = true;
    toast(lv > old ? (old ? `${R.name} 룬이 ${lv}단계가 됐습니다` : `새 룬 획득: ${R.name}`) : `${R.name} 룬 (${n}/${RUNE_NEED[lv]})`); sfx('quest'); if (this.pos) { pillar(this.pos.x, this.pos.z, 0xb98cff, 0.8, 0.9); number(this.pos, this.pos.y + 2.8, `${R.name}`, '#d9b8ff', true); } return id;
  }
  // 칸이 열릴 때마다 지금 주력에 맞는 룬을 하나 준다(예전 저장도 열린 칸만큼 받는다)
  grantRunes() { while (this.gift < this.slots) { this.gift++; this.giveRune(true); } }
  // 이번 공격에 적용할 룬 효과. booms·cnt 는 공격 한 번 동안만 센다
  mods() {
    const M = { dmg: 1, rad: 1, len: 1, booms: 0, cnt: new Map(), f: {}, q: this.engraved }; if (!this.runesOn) return M; for (const r of this.worn) { if (VARS[r]) { M.v = r; M.V = VARS[r]; continue; } M[r] = RUNES[r].v[this.runeLv(r) - 1]; M.dmg *= RUNES[r].dmg || 1; }
    M.dmg *= (M.multi || 1) * (M.focus || 1) * (M.gamble ? rand(0.6, M.gamble) : 1) * (M.rage ? 1 + M.rage * (1 - this.hp / this.maxHp) : 1); M.rad = (M.wide || 1) * (M.focus ? 0.75 : 1); M.len = M.focus ? 0.75 : 1; if (M.V) { M.dmg *= M.V.dmg || 1; M.rad *= M.V.rad || 1; M.len *= M.V.len || 1; } return M;
  }
  // 주력 공격 한 번. 메아리 룬이 있으면 세 번째마다 되풀이한다
  useMain(fn) { const M = this.mods(), R = M.V?.ramp; if (R) M.dmg *= 1 + Math.min(R[0], this.ramp * R[1]); fn(M, M.dmg); this.casts = (this.casts || 0) + 1; if (M.echo && this.casts % 3 === 0) this.later.push({ t: 0.14, fn: () => fn({ ...M, booms: 0, cnt: new Map(), f: {} }, M.dmg * M.echo) }); }
  // 투사체 n 발. 다중 발사 룬은 두 발을 더한다
  volley(n, gap, o, M) { const k = n + (M.multi ? 2 : 0); for (let i = 0; i < k; i++) this.fire({ ...o, yaw: this.yaw + (i - (k - 1) / 2) * gap, life: o.life * M.len, bounce: M.chain || 0, M, base: n, no: i }); }
  // 잠시 뒤 되풀이
  after(t, fn) { this.later.push({ t, fn }); }
  // 선분(폭 w) 위의 적. once 에 든 적은 다시 맞지 않는다
  onLine(a, b, w) { const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz || 1e-6; return this.g.targets().filter((e) => { const k = Math.min(1, Math.max(0, ((e.pos.x - a.x) * dx + (e.pos.z - a.z) * dz) / l)); return Math.hypot(e.pos.x - a.x - dx * k, e.pos.z - a.z - dz * k) < w + e.r; }); }
  // 적·투사체 사이를 지나가는 중인지(밀려나지 않는다)
  get ghost() { return this.state === 'dodge' || this.state === 'dash' || (this.state === 'main' && this.main === 'dash' && !this.fired); }
  rush(dt) { const t = this.state === 'main' && this.target; if (t && !t.dead && (this.pos.x - t.pos.x) * Math.sin(this.yaw) + (this.pos.z - t.pos.z) * Math.cos(this.yaw) > 1 + t.r) return; /* 주력일 때는 표적 바로 뒤에서 멈춘다. 끝까지 달리면 반격을 한 번도 받지 않는다 */ const x = this.pos.x + Math.sin(this.yaw) * DASH * dt, z = this.pos.z + Math.cos(this.yaw) * DASH * dt; if (this.g.hot && lavaAt({ x, z }) && !lavaAt(this.pos)) return; this.pos.x = x; this.pos.z = z; }
  // 변형 룬 가운데 적마다 피해가 달라지는 것
  vary(e, M) {
    if (M.v === 'shot_1') { this.mark = this.mark?.e === e ? { e, n: Math.min(6, this.mark.n + 1) } : { e, n: 0 }; return 1 + this.mark.n * 0.06; }
    if (M.q === 'fan' && dist2(this.pos, e.pos) - e.r < 4) return 1.35; if (M.v === 'pierce_1') return 1 + 0.5 * Math.min(1, Math.max(0, (dist2(this.pos, e.pos) - 3) / 6)); return 1;
  }
  // 투사체가 맞은 뒤의 변형 룬. 여기서 나온 투사체는 룬 효과를 다시 부르지 않는다
  onShot(s, e) {
    if (s.M?.q && !s.proc) this.etch(s, e);
    const M = s.M, { x, z } = e.pos, add = (n, gap, yaw, o) => { for (let i = 0; i < n; i++) this.g.shoot({ kind: s.kind, x, y: e.pos.y + 1.1, z, yaw: yaw + (i - (n - 1) / 2) * gap, friendly: true, pierce: true, soft: 2, proc: true, hit: new Set([e]), size: 0.5, ...o }); };
    if (M?.v === 'pierce_2' && !M.f.split) { M.f.split = 1; add(2, 1.1, s.yaw, { speed: 30, life: 0.35, mult: s.mult * 0.5 }); }
    if (M?.v === 'lance_2' && e.dead && !M.f.split) { M.f.split = 1; add(6, Math.PI / 3, s.yaw, { speed: 24, life: 0.28, mult: s.mult * 0.6 }); }
    if (M?.v === 'lance_1' && (M.f.ice = (M.f.ice || 0) + 1) <= 3) this.after(0.3, () => { ring(x, z, 1.9, 0x9fe6ff, 0.3); burst(x, heightAt(x, z) + 0.4, z, 0xbfeaff, 10, { speed: 5, up: 5 }); this.areaHit(x, z, 1.9, s.mult * 0.35, false, 2, M); });
  }
  // 투사체가 맞은 뒤의 각인 효과
  etch(s, e) {
    const M = s.M, q = M.q, { x, z } = e.pos; if (q === 'pierce') { s.m0 ||= s.mult; s.n = Math.min(4, (s.n || 0) + 1); s.mult = s.m0 * (1 + (0.15 * s.n) / 1.15); }
    if (q === 'throw' && s.turned && !e.boss) { const a = Math.atan2(this.pos.x - x, this.pos.z - z), k = e.def.poise ? 5 : 13; e.kx = Math.sin(a) * k; e.kz = Math.cos(a) * k; }
    if (q === 'home') this.g.shoot({ kind: 'bolt', x: x + Math.sin(s.yaw) * 1.6, y: e.pos.y + 1.1, z: z + Math.cos(s.yaw) * 1.6, yaw: s.yaw, friendly: true, proc: true, homing: 12, speed: 15, life: 1.4, mult: s.mult * 0.35, soft: 2, size: 0.55, goal: e, hit: new Set() });
    if (q === 'ball' && !M.f.ember) { M.f.ember = 1; for (let i = 0, a0 = rand(6.28); i < 3; i++) { const a = a0 + i * 2.09, u = x + Math.sin(a) * 1.5, w = z + Math.cos(a) * 1.5; falling(u, w, 0xffb45a, 0.25, 0.2 + i * 0.07, () => { ring(u, w, 1.7, 0xffa53a, 0.25); this.areaHit(u, w, 1.7, s.mult * 0.13, false, 2, M); }); } }
  }
  // 검 던지기가 끝에 닿아 되돌아올 때. 돌아오는 길은 새 공격으로 센다
  onTurn(s, m) { const { x, z } = m, M = s.M; if (!M) return; s.M = M.f.back ||= { ...M, cnt: new Map() }; if (M.q === 'wave') s.mult *= 0.35; if (M.v === 'throw_1') for (let i = 0; i < 3; i++) this.after(0.05 + i * 0.13, () => { ring(x, z, 2.2, 0xcfe8ff, 0.2, 0.9); this.areaHit(x, z, 2.2, s.mult * 0.25, false, 2, M); }); }
  // 추가 투사체가 같은 적에게 겹쳐 맞으면 피해를 줄인다
  overlap(s, e) { if (!s.M?.multi) return 1; const n = s.M.cnt.get(e) || 0; s.M.cnt.set(e, n + 1); return n >= s.base ? MULTI.overlap : 1; }
  // 맞은 뒤의 룬 효과. 룬이 만든 피해(proc)는 다른 룬·흡혈·전설 무기를 다시 발동하지 않는다
  afterHit(e, d, mult, M) {
    if (M.leech) this.hp = Math.min(this.maxHp, this.hp + d * M.leech); if (M.ice) { e.chill = 2; e.chillV = M.ice; } if (M.volt) { e.shock = 3; e.shockV = M.volt; } if (M.fire && !e.dead) { e.burn = ((e.burnT > 0 ? e.burn * e.burnT : 0) + d * M.fire) / 3; e.burnT = 3; }
    if (M.corpse && e.dead) { const { x, z } = e.pos; boom(x, z, 2.8, 0xff5a3a, { n: 8, smoke: 0x4a1f1c }); burst(x, heightAt(x, z) + 0.6, z, 0xe8e0cc, 8, { speed: 8, size: 0.14, dull: 1 }); this.after(0.08, () => { this.proc = true; this.areaHit(x, z, 3, M.corpse, false, 2); this.proc = false; }); }
    if (M.boom && M.booms < BOOM.max) { const { x, z } = e.pos, L = this.g.targets().filter((q) => q !== e && dist2(q.pos, { x, z }) < BOOM.radius + q.r); M.booms++; boom(x, z, BOOM.radius, hue(M, 0xff9a5a), { n: 5, smoke: 0 }); this.proc = true; for (const q of L) if (!q.dead) this.damage(q, mult * M.boom, false, 2); this.proc = false; }
  }
  load(s) { this.runes = cleanRunes(s.runes); this.mast = cleanMast(s.mast); this.ramp = 0; this.gift = Math.min(RUNE_SLOTS.length, Math.max(0, Math.floor(Number(s.gift) || 0))); this.runesOn = true; this.later = []; this.buff = this.aura = null; this.linkT = this.huntT = this.lastT = 0; this.build = cleanBuild(s.build);
    // 아직 열리지 않은 스킬과 얻지 않은 룬은 뺀다
    const ok = (k) => (s.lv || 1) >= (SKILLS[k].lv || 1); for (const [c, b] of Object.entries(this.build)) for (const q of [b, ...b.sets.filter(Boolean)]) { const L = skillsOf(c).filter(ok); if (!ok(q.main)) q.main = L[0]; if (!ok(q.sub) || q.sub === q.main) q.sub = L.find((k) => SKILLS[k].aux && k !== q.main); if ((s.lv || 1) < ULTS[q.ult].lv) q.ult = ultsOf(c)[0]; q.runes = q.runes.filter((r) => this.owns(r) && runeFits(r, q.main)); }
    this.setClass(s.cls); this.lv = s.lv || 1; this.setTalents(s.tal); this.exp = s.exp || 0; this.potions = s.potions ?? PLAYER.potions; this.gold = s.gold || 0; this.bag = (s.bag || []).filter(valid).slice(0, BAG_SIZE); this.eq = { weapon: starter(), shield: null, armor: null, ring: null }; if (s.eq) for (const k of Object.keys(SLOTS)) this.eq[k] = valid(s.eq[k]) ? s.eq[k] : null; for (const x of [...this.bag, ...Object.values(this.eq)]) if (x) x.g = artNo(x); this.calc(); this.home(); this.grantRunes(); }
  // 저장된 특성은 허용 범위로 다듬고, 점수를 넘으면 버린다
  setTalents(t) { this.tal = {}; let left = this.lv - 1; for (const k of Object.keys(TALENTS)) { const n = Math.min(TALENT_MAX, left, Math.max(0, Math.floor(Number(t?.[k]) || 0))); this.tal[k] = n; left -= n; } }
  get points() { return Math.min(this.lv - 1, Object.keys(TALENTS).length * TALENT_MAX) - Object.values(this.tal).reduce((a, b) => a + b, 0); }
  learn(k) { if (this.points > 0 && this.tal[k] < TALENT_MAX) { this.tal[k]++; this.calc(); return true; } return false; }
  bonus(k) { return this.tal[k] * TALENTS[k].v; }
  calc() { const n = this.lv - 1; this.maxHp = Math.round((PLAYER.hp + PLAYER.hpUp * n) * this.C.hp); this.maxMp = Math.round((PLAYER.mp + PLAYER.mpUp * n) * this.C.mp); this.atk = (PLAYER.atk + PLAYER.atkUp * n) * this.C.atk; this.need = expNeed(this.lv); this.crit = 0.08; this.ls = this.block = 0; this.spd = this.C.spd; this.cds.dodge.max = this.has('hunt') ? 0.6 : 0.8;
    for (const it of Object.values(this.eq)) { if (!it) continue; const s = stats(it); this.atk += s.atk || 0; this.maxHp += s.hp || 0; this.maxMp += s.mp || 0; this.crit += (s.crit || 0) / 100; this.ls += (s.ls || 0) / 100; this.spd += (s.spd || 0) / 100; this.block += (s.block || 0) / 100; } this.block = Math.min(0.4, this.block);
    this.atk *= 1 + this.bonus('atk'); this.maxHp = Math.round(this.maxHp * (1 + this.bonus('hp')) * (this.has('glass') ? KEY.glassHp : 1)); this.crit += this.bonus('crit'); for (const k of ['sub', 'ult']) this.cds[k].max = this.sk[k].cd * (k === 'sub' ? TRIGS[this.build[this.cls].trig].k : 1) * (1 - this.bonus('cdr')) * (this.eq.ring?.r === 3 ? 0.85 : 1);
    this.hp = Math.min(this.hp ?? this.maxHp, this.maxHp); this.mp = Math.min(this.mp ?? this.maxMp, this.maxMp); this.look(); }
  // 장비에 따라 검과 갑옷 색이 바뀐다
  look() { if (this.fit !== this.fitKey()) this.actor = this.body().swap(this.actor); const A = this.actor, c = [0xdfe6ee, 0x86b4d8, 0xa884cc, 0xe08a4c], e = [0, 0x123f6c, 0x451478, 0x9a3004], put = (m, col, em) => { if (!m) return; m.color.set(col); m.userData.e.set(em); m.userData.i = 1; m.emissive.set(em); m.emissiveIntensity = 1; }, w = this.eq.weapon, a = this.eq.armor; put(A.blade, w ? c[w.r] : 0xb8b2a6, w ? e[w.r] : 0); put(A.steel, a ? [0xb4bcc6, 0x6f93b8, 0xb0904c, 0x8e3326][a.r] : 0x9a8f80, 0); }
  equip(it) { const i = this.bag.indexOf(it); if (i < 0) return; const old = this.eq[it.k]; this.eq[it.k] = it; if (old) this.bag[i] = old; else this.bag.splice(i, 1); this.calc(); }
  unequip(k) { if (!this.eq[k] || this.bag.length >= BAG_SIZE) return false; this.bag.push(this.eq[k]); this.eq[k] = null; this.calc(); return true; }
  home(at = START) { this.pos.set(at.x, 0, at.z); this.yaw = Math.PI; input.yaw = Math.PI; input.pitch = 0.36; this.hp = this.maxHp; this.mp = this.maxMp; this.dead = false; this.inv = 0; this.combo = 0; this.buffer = null; this.speed = 0; this.storm = 0; this.buff = this.aura = null; this.later = []; this.runesOn = true; this.sinceHit = 9; for (const c of Object.values(this.cds)) c.left = 0; this.set('move'); this.actor.play('Idle', { fade: 0 }); this.actor.root.rotation.y = this.yaw; }
  // 말 위에 앉는 자세: 몸을 올리고 다리를 벌린다
  sit(on, lift = 0) { const A = this.actor, m = A.model; m.position.y = on ? this.ride.back + lift - 0.4 : 0; /* 길어진 다리만큼 안장에 내려 앉힌다 */ if (!on) return; const b = (A.legs ||= ['upperlegl', 'upperlegr', 'lowerlegl', 'lowerlegr'].map((n) => m.getObjectByName(n))); b.forEach((o, i) => { if (!o) return; const s = i % 2 ? -1 : 1; if (i < 2) { o.rotateX(-0.1); o.rotateZ(s * -0.6); } else { o.rotateX(0.2); o.rotateZ(s * 0.25); } }); }
  place(at, yaw) { this.pos.set(at.x, heightAt(at.x, at.z), at.z); this.yaw = yaw; input.yaw = yaw; this.actor.root.rotation.y = yaw; this.speed = 0; this.storm = 0; this.aura = null; this.later = []; this.set('move'); }
  set(s) { this.state = s; this.t = 0; this.fired = 0; }
  aim(r = 6) { // 가까운 적을 자동 조준, 없으면 이동(또는 시점) 방향
    let best = null, bs = 1e9; const mv = moveVec(), want = mv ? Math.atan2(mv.x, mv.z) : this.yaw; for (const e of this.g.targets()) { const d = dist2(this.pos, e.pos) - e.r; if (d > r) continue; const s = d + Math.abs(angDiff(want, Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z))) * 1.6; if (s < bs) { bs = s; best = e; } }
    if (best) this.yaw = Math.atan2(best.pos.x - this.pos.x, best.pos.z - this.pos.z); else if (mv) this.yaw = want; return best;
  }
  attack() { this.H = (this.mods().haste || 1) * (this.buff?.haste || 1); if (SKILLS[this.main].main) return this.castMain(); if (this.cls !== 'warrior') return this.shootBasic(); const c = COMBO[this.combo]; this.target = this.aim(); this.set('attack'); this.actor.play(c.anim, { once: true, restart: true, speed: c.speed * this.H, fade: 0.07 }); }
  dodge() { const m = moveVec(); if (m) this.yaw = Math.atan2(m.x, m.z); this.cds.dodge.left = this.cds.dodge.max; this.set('dodge'); this.trigger('dodge'); this.perfect = false; this.combo = 0; this.inv = 0.42; this.actor.play('Dodge_Forward', { once: true, restart: true, fade: 0.05, speed: 1 }); sfx('dodge'); burst(this.pos.x, this.pos.y + 0.2, this.pos.z, 0xcbbd98, 6, { size: 0.12, speed: 2 }); }
  shootBasic() { const r = this.cls === 'ranger'; this.target = this.aim(r ? 15 : 13); this.set('shoot'); if (r) this.actor.play('2H_Ranged_Shoot', { once: true, restart: true, speed: 2.3 * this.H, fade: 0.06 }); else this.actor.play('Spellcast_Shoot', { once: true, restart: true, speed: 2 * this.H, fade: 0.06 }); }
  fire(o) { this.g.shoot({ x: this.pos.x + Math.sin(this.yaw) * 0.8, y: this.pos.y + 1.1, z: this.pos.z + Math.cos(this.yaw) * 0.8, yaw: this.yaw, friendly: true, hit: new Set(), ...o }); }
  spot(r) { const t = this.aim(r); return t ? { x: t.pos.x, z: t.pos.z } : { x: this.pos.x + Math.sin(this.yaw) * 7, z: this.pos.z + Math.cos(this.yaw) * 7 }; }
  areaHit(x, z, r, mult, heavy, soft, M, once) { let n = 0; for (const e of this.g.targets()) if (!once?.has(e) && Math.hypot(e.pos.x - x, e.pos.z - z) < r + e.r) { once?.add(e); this.damage(e, mult, heavy, soft, M); n++; } return n; }
  // ── 연동 스킬 ── 조건 k 가 일어났을 때 부른다. 지금 고른 조건이고 대기가 끝났으면 저절로 나간다
  trigger(k) {
    const b = this.build[this.cls], c = this.cds.sub; if (b.trig !== k || c.left > 0 || this.dead || this.ride) return; const s = this.sk.sub, T = TRIGS[k];
    if (!this.g.targets().some((e) => dist2(e.pos, this.pos) - e.r < REACH[s.id])) return; // 닿을 적이 없으면 아껴 둔다
    c.left = c.max * (this.runesOn && this.worn.includes('sync') ? 1 - RUNES.sync.v[this.runeLv('sync') - 1] : 1) / (this.buff?.sub || 1); this.subN = (this.subN || 0) + 1; this.after(0.06, () => this.autoCast(s.id, { ...s, mult: s.mult * T.pow }));
  }
  // 주인공의 동작을 끊지 않고 연동 스킬을 쓴다
  autoCast(id, s) {
    if (this.dead) return; if (this.has('link')) this.linkT = KEY.linkT; const yaw = this.yaw, { x, z } = this.pos, hits = id === 'spin' ? s.hits : 1; this.aim(REACH[id]); ring(x, z, 1.1, 0xffd977, 0.3, 0.12);
    if (id === 'dash') { const a = { x, z }, b = { x: x + Math.sin(this.yaw) * 5, z: z + Math.cos(this.yaw) * 5 }; this.cut(a, b, s, true, 0); } // 그림자만 앞으로 베고 지나간다
    else for (let i = 0; i < hits; i++) if (i) this.after(i * 0.24, () => this.release(id, s, false)); else this.release(id, s, false);
    this.yaw = yaw;
  }
  // 스킬 하나를 실제로 쓴다. main = 주력으로 쓸 때: 작고 빠르며 적을 덜 밀어낸다. 아니면 연동으로 저절로 나갈 때
  release(id, s0, main, M, w = 1) {
    const s = M ? { ...s0, mult: s0.mult * w, radius: s0.radius * M.rad, size: s0.size * (M.V?.size || 1) } : s0, v = M?.v, P = this.pos,
      shot = (o, n = 1, gap = 0.16) => { if (M) return this.volley(n, gap, o, M); for (let i = 0; i < n; i++) this.fire({ ...o, yaw: this.yaw + (i - (n - 1) / 2) * gap, no: i }); }, soft = main ? 1 : 0, heavy = !main || !!s.heavy;
    if (v === 'spin_2' && this.casts % 4 === 3) { s.radius *= 1.6; s.mult *= 1.6; }
    if (id === 'spin') { swirl(this.actor.root, s.radius, hue(M, 0xa8dcff), main ? 0.34 : 0.45); puff(P.x, P.y + 0.2, P.z, 0xb09a78, main ? 3 : 8, { smoke: true, size: 0.9, speed: s.radius * 1.6, up: 0.5, spread: s.radius * 0.5, life: 0.5, alpha: 0.28 }); sfx('swing'); this.strike(s.radius, 9, s.mult, false, 2, M); if (M?.q === 'spin') this.pull(P.x, P.z, s.radius + 3.5, 7); }
    if (id === 'wave') { sfx('wave'); shot({ kind: 'wave', back: M?.q === 'wave', pierce: true, speed: 21, life: s.range / 21, mult: s.mult, size: s.size, heavy, soft }); }
    if (id === 'pierce') { this.aim(20); sfx(main ? 'shot' : 'wave'); shot({ kind: 'bolt', big: true, pierce: true, speed: 32, life: s.range / 32, mult: s.mult * (M?.q === 'pierce' ? 1.15 : 1), size: s.size, heavy, soft }); burst(P.x, P.y + 1.1, P.z, 0xa8e07a, main ? 5 : 14, { speed: 5 }); }
    if (id === 'rain') {
      const t = this.spot(15), drop = (n, r, q) => { for (let j = 0; j < n; j++) { const a = rand(6.28), d = rand(r); falling(t.x + Math.sin(a) * d, t.z + Math.cos(a) * d, 0xe8f5b8, 0.14, q); } }; sfx('shot');
      if (main) { area(t.x, t.z, s.radius, 0xa8e07a, s.delay); drop(5, s.radius, s.delay); const S = new Set(), tail = M.q === 'rain' && this.target, put = (x, z, r, k, d, q) => falling(x, z, 0xd8f0a0, 0.01, d, () => { if (tail && !tail.dead && x === t.x && z === t.z && dist2(tail.pos, t) < 8) { x = tail.pos.x; z = tail.pos.z; ring(x, z, r, 0xa8e07a, 0.25); } this.areaHit(x, z, r, s.mult * k * (M.q === 'rain' ? 1.15 : 1), false, soft, M, q); }); put(t.x, t.z, s.radius, 1, s.delay, v === 'rain_2' ? S : null);
        if (v === 'rain_1') { put(t.x, t.z, s.radius, 0.4, s.delay + 0.3); drop(4, s.radius, s.delay + 0.3); }
        if (v === 'rain_2') for (const e of this.g.targets().filter((e) => dist2(e.pos, t) > 1 && dist2(e.pos, t) < 8).sort((a, b) => dist2(a.pos, t) - dist2(b.pos, t)).slice(0, 2)) { const { x, z } = e.pos; area(x, z, s.radius * 0.8, 0xa8e07a, s.delay); falling(x, z, 0xe8f5b8, 0.14, s.delay); put(x, z, s.radius * 0.8, 0.7, s.delay + 0.02, S); }
      }
      else { area(t.x, t.z, s.radius, 0xa8e07a, 1.9); for (let i = 0; i < s.hits; i++) falling(t.x, t.z, 0xd8f0a0, 0.01, 0.4 + i * 0.25, () => { drop(5, s.radius, 0.16); this.areaHit(t.x, t.z, s.radius, s.mult); }); }
    }
    if (id === 'nova') { sfx(main ? 'fire' : 'boom'); const { x, z } = P; boom(x, z, s.radius, hue(M, 0xff8a2b), { n: main ? 10 : 18, crack: main ? 0 : true }); this.areaHit(x, z, s.radius, s.mult, heavy, soft, M);
      if (M?.q === 'nova') { const e = this.g.targets().sort((a, b) => dist2(P, a.pos) - dist2(P, b.pos))[0]; if (e && dist2(P, e.pos) < 9) this.after(0.2, () => { const u = e.pos.x, w = e.pos.z, r = s.radius * 0.7; boom(u, w, r, 0xffa53a, { n: 6 }); this.areaHit(u, w, r, s.mult * 0.35, false, 2, M); }); }
      if (v === 'nova_1') this.after(0.28, () => { boom(x, z, s.radius, 0xffc05a, { n: 7 }); this.areaHit(x, z, s.radius, s.mult * 0.4, false, 2, M); });
      if (v === 'nova_2') for (const e of this.g.targets()) if (!e.boss && Math.hypot(e.pos.x - x, e.pos.z - z) < s.radius + e.r) { const a = Math.atan2(e.pos.x - x, e.pos.z - z), k = (e.def.poise ? 6 : 15) / e.def.scale; e.kx = Math.sin(a) * k; e.kz = Math.cos(a) * k; }
    }
    if (id === 'meteor') { const t = this.spot(14), d = v === 'meteor_1' ? 0.4 : s.delay || 0.75; sfx('cast'); area(t.x, t.z, s.radius, 0xffa53a, d); falling(t.x, t.z, 0xff9a3a, main ? 0.65 : 0.95, d, () => { sfx('boom'); this.g.shake(main ? 0.22 : 0.5); boom(t.x, t.z, s.radius + (main ? 0.3 : 0.8), hue(M, 0xff7a2a), { n: main ? 14 : 22, crack: true }); this.g.hitStop(0.04); this.areaHit(t.x, t.z, s.radius, s.mult, heavy, soft, M); if (M?.q === 'meteor') this.scorch(t.x, t.z, s.radius, s.mult, M); if (v === 'meteor_2') for (let i = 0, a0 = rand(6.28); i < 3; i++) { const a = a0 + i * 2.09, x = t.x + Math.sin(a) * 2.4, z = t.z + Math.cos(a) * 2.4; falling(x, z, 0xffb45a, 0.3, 0.25 + i * 0.08, () => { ring(x, z, 2, 0xffa53a, 0.3); this.areaHit(x, z, 2, s.mult * 0.35, false, 2, M); }); } }); }
    if (id === 'slam') {
      const yaw = this.yaw, at = (d) => ({ x: P.x + Math.sin(yaw) * d, z: P.z + Math.cos(yaw) * d }), p0 = at(2.2), S = v === 'slam_2' ? new Set() : null;
      const hit = ({ x, z }, k) => { sfx('boom'); this.g.shake(main ? 0.2 : 0.5); smash(x, z, s.radius, hue(M, 0)); if (this.areaHit(x, z, s.radius, s.mult * k, heavy && k === 1, soft, M, S) && k === 1) this.g.hitStop(0.05); };
      if (main) hit(p0, 1); else { area(p0.x, p0.z, s.radius, 0xe8b877, 0.3); this.after(0.3, () => hit(p0, 1)); }
      if (M?.q === 'slam') this.scorch(p0.x, p0.z, s.radius, s.mult, M); if (v === 'slam_1') this.after(0.45, () => hit(p0, 0.4)); if (S) for (const i of [1, 2]) { const q = at(2.2 + 3.4 * i); this.after(0.12 * i, () => hit(q, 1)); }
    }
    if (id === 'dash') {
      const a = { ...this.from }, b = { x: P.x, z: P.z }; this.cut(a, b, s, heavy, soft, M); if (M?.q === 'dash') this.after(0.12, () => { ring(b.x, b.z, 2.8, 0xffa53a, 0.3); burst(b.x, heightAt(b.x, b.z) + 0.5, b.z, 0xff8a2b, 12, { speed: 7 }); this.areaHit(b.x, b.z, 2.8, s.mult * 0.3, false, 2, M); }); if (v === 'dash_1') this.after(0.35, () => { beam(a, b, 1.6, 0x8f7bff, 0.25); for (const e of this.onLine(a, b, s.radius + 0.9)) this.damage(e, s.mult * 0.35, false, 2, M); });
    }
    if (id === 'throw') { sfx('swing'); shot({ kind: 'blade', back: true, pierce: true, speed: 15, life: s.range / 15, mult: s.mult, size: s.size, soft }, v === 'throw_2' ? 2 : 1, v === 'throw_2' ? 0.3 : 0.16); }
    if (id === 'fan') { sfx('shot'); const all = v === 'fan_2', n = all ? 12 : 5; shot({ kind: 'bolt', speed: 24, life: s.range / 24, mult: s.mult, size: s.size, soft }, n, all ? (Math.PI * 2) / (n + (M.multi ? 2 : 0)) : v === 'fan_1' ? 0.08 : 0.16); }
    if (id === 'home') { sfx('shot'); const m = s.mult * (v === 'home_1' && this.casts % 4 === 3 ? 2.4 : 1), n = main ? (v === 'home_2' ? 3 : 1) : s.hits; shot({ kind: 'bolt', homing: 9, big: m > s.mult, speed: 15, life: s.range / 15, mult: m, size: s.size, soft }, n, main ? 0.5 : 0.55); }
    if (id === 'lance') { sfx('shot'); if (M?.q === 'lance' && this.casts % 3 === 2) { s.mult *= 2; s.size *= 2; } shot({ kind: 'lance', pierce: true, speed: 26, life: s.range / 26, mult: s.mult, size: s.size, heavy, soft }); }
    if (id === 'trap') {
      const { x, z } = this.spot(REACH.trap), hit = (k) => { sfx('boom'); this.g.shake(main ? 0.15 : 0.4); boom(x, z, s.radius, hue(M, 0xffa53a), { n: main ? 11 : 18, crack: true }); this.areaHit(x, z, s.radius, s.mult * k, heavy && k === 1, soft, M); if (v === 'trap_2') for (const e of this.g.targets()) if (Math.hypot(e.pos.x - x, e.pos.z - z) < s.radius + e.r) { e.chill = 2.5; e.chillV = 0.6; } };
      sfx('ui'); if (M?.q === 'trap') this.after(s.delay - 0.35, () => { ring(x, z, s.radius + 3, 0xb98cff, 0.3); this.pull(x, z, s.radius + 3, 13); }); area(x, z, s.radius, 0xffc05a, s.delay); mine(x, z, s.delay, () => { hit(1); if (v === 'trap_1') this.after(0.35, () => hit(0.4)); });
    }
    if (id === 'arc') this.lightning(s, soft, M);
    if (id === 'ray') {
      if (!main || !this.rayT || this.g.time - this.rayT > 0.35) { sfx('cast'); this.rayT = this.g.time; } else this.rayT = this.g.time; const S = new Set();
      for (const o of v === 'ray_2' ? [0, -0.4, 0.4] : [0]) { const y = this.yaw + o, dx = Math.sin(y), dz = Math.cos(y), n = s.range * (M?.len || 1); let l = 1; while (l < n && !insideBuilding(P.x + dx * l, P.y + 1.1, P.z + dz * l)) l += 0.5; const b = { x: P.x + dx * l, z: P.z + dz * l }; beam({ x: P.x + dx * 0.7, z: P.z + dz * 0.7 }, b, s.radius, 0x8fe0ff, main ? 0.2 : 0.45); for (const e of this.onLine(P, b, s.radius)) if (!S.has(e)) { S.add(e); this.damage(e, s.mult, heavy, main ? 2 : 0, M); }
        if (M?.q === 'ray' && !o && S.size) { const [e] = S, L = this.g.targets().filter((q) => !S.has(q) && dist2(q.pos, e.pos) < 5 + q.r).slice(0, 2); for (const q of S) if (!(q.chill > 0 && q.chillV > 0.4)) { q.chill = 1; q.chillV = 0.4; } for (const q of L) { S.add(q); zap(e.pos, q.pos, 0x8fe0ff); this.damage(q, s.mult * 0.5, false, 2, M); } } }
    }
  }
  cut(a, b, s, heavy, soft, M) { sfx('swing'); const C = hue(M, 0xc4e8ff); beam(a, b, s.radius, C, 0.28); for (let i = 0; i <= 5; i++) { const x = a.x + (b.x - a.x) * i / 5, z = a.z + (b.z - a.z) * i / 5, y = heightAt(x, z); puff(x, y + 0.2, z, 0xb09a78, 1, { smoke: true, size: 0.9, up: 0.8, life: 0.55, alpha: 0.35 }); puff(x, y + 1, z, C, 1, { size: 0.9, up: 0.4, life: 0.3, alpha: 0.6 }); } slash(this.actor.root, 1, 1.05, C); const L = this.onLine(a, b, s.radius), k = M?.v === 'dash_2' && L.length === 1 ? 1.35 : 1; for (const e of L) this.damage(e, s.mult * k, heavy, soft, M); if (L.length) this.g.hitStop(heavy ? 0.06 : 0.03); }
  // 연쇄 번개: 가까운 적에게 바로 맞고 옆으로 튄다. 다중 발사 룬은 다른 적에서 시작하는 줄기를 더한다
  lightning(s, soft, M) {
    const P = this.pos, v = M?.v, len = M?.len || 1, first = this.target && !this.target.dead && dist2(P, this.target.pos) < s.range * len + this.target.r ? this.target : null, L = this.g.targets().filter((e) => e !== first && dist2(P, e.pos) < s.range * len + e.r).sort((a, b) => dist2(P, a.pos) - dist2(P, b.pos)); if (first) L.unshift(first); sfx('cast');
    if (!L.length) return zap(P, { x: P.x + Math.sin(this.yaw) * 6, y: P.y, z: P.z + Math.cos(this.yaw) * 6 }, 0xffe97a);
    for (let i = 0; i < (M?.multi ? 3 : 1); i++) {
      const hit = new Set(), n = s.jump + (M?.chain || 0) + (v === 'arc_2' ? 3 : 0); let e = L[i] || L[0], from = P.clone(), k = 1; if (e.dead) continue;
      for (let j = 0; e && j <= n; j++) { const at = e.pos.clone(), c = M?.cnt.get(e) || 0; M?.cnt.set(e, c + 1); zap(from, at, 0xffe97a); hit.add(e); this.damage(e, s.mult * k * (M?.multi && c ? MULTI.overlap : 1), !M && !j, soft, M); if (M?.q === 'arc') { k *= 1.2; e.shock = 2; e.shockV = Math.max(0.12, M.volt || 0); } else if (v !== 'arc_2') k *= 0.85; from = at; let b = null, d = 5.5; for (const q of this.g.targets()) { const x = dist2(at, q.pos) - q.r; if (!q.dead && !hit.has(q) && x < d) { d = x; b = q; } } if (!b && !j && v === 'arc_1' && !i) { const t = e; this.after(0.12, () => { if (!t.dead) { zap(P, t.pos, 0xfff3b0); this.damage(t, s.mult * 0.45, false, 2, M); } }); } e = b; }
    }
  }
  // 주력으로 등록한 스킬. 공격 버튼을 누르고 있는 동안 반복한다
  castMain() {
    const id = this.main, again = this.state === 'main'; this.ramp = again ? this.ramp + 1 : 0; this.target = id === 'spin' && moveVec() ? null : this.aim(REACH[id]); this.set('main'); if (id === 'dash') { this.from = { x: this.pos.x, z: this.pos.z }; sfx('dodge'); } const [anim, speed] = ANIM[id];
    this.actor.play(anim, LOOP.includes(id) ? { speed: speed * this.H, restart: !again, fade: 0.08 } : { once: true, restart: true, speed: speed * this.H, fade: 0.07 });
  }
  ultimate(s) {
    const up = 1 + this.bonus('ult'), m = (s.mult || 0) * up, id = s.id; this.set('cast'); this.inv = Math.max(this.inv, 0.8); this.g.shake(0.3); pillar(this.pos.x, this.pos.z, 0xffe6a0, 1.3, 0.8); banner(s.name, '', 900); const pose = (a, speed) => this.actor.play(a, { once: true, restart: true, speed });
    if (id === 'judge') { const t = this.spot(11); pose('2H_Melee_Attack_Chop', 1.3); sfx('cast'); area(t.x, t.z, s.radius, 0xffe08a, 0.6); falling(t.x, t.z, 0xfff0b8, 1.5, 0.6, () => { sfx('boom'); this.g.shake(0.8); this.g.hitStop(0.09); boom(t.x, t.z, s.radius + 1, 0xffe08a, { n: 26, crack: true }); pillar(t.x, t.z, 0xffe08a, 3, 0.6); this.areaHit(t.x, t.z, s.radius, m, true); }); }
    if (id === 'storm') { this.aim(18); this.storm = s.shots; this.stormT = 0.1; this.stormM = m; pose('2H_Ranged_Shoot', 1.2); sfx('wave'); }
    if (id === 'meteors') { const t = this.spot(15); pose('Spellcast_Raise', 1.6); sfx('cast'); area(t.x, t.z, s.radius, 0xffa53a, 2.8); for (let i = 0; i < 11; i++) { const a = rand(6.28), q = i % 3 ? rand(s.radius - 2) : 0, x = t.x + Math.sin(a) * q, z = t.z + Math.cos(a) * q; falling(x, z, 0xff9a3a, 0.42, 0.6 + i * 0.2, () => { sfx('boom'); this.g.shake(0.35); boom(x, z, 3.3, 0xff7a2a, { n: 11, crack: true }); this.areaHit(x, z, 3.2, m, true); }); } }
    if (id === 'minefield') {
      const t = this.spot(13), L = this.g.targets().filter((e) => dist2(e.pos, t) < 7).sort((a, b) => dist2(a.pos, t) - dist2(b.pos, t)); pose('Interact', 1.6); sfx('shot');
      for (let i = 0; i < s.shots; i++) { const e = L[i % Math.max(1, L.length)], c = e ? e.pos : t, a = i * 2.4, q = i < L.length || !(i % 2) ? 0.4 : 1.8, x = c.x + Math.sin(a) * q, z = c.z + Math.cos(a) * q, d = 0.6 + i * 0.16; area(x, z, s.radius, 0xffc05a, d); mine(x, z, d, () => { sfx('boom'); this.g.shake(0.3); boom(x, z, s.radius, 0xffa53a, { n: 11, crack: true }); this.areaHit(x, z, s.radius, m, true); }); }
    }
    // 몸에 두르는 궁극기와 강화 궁극기. '비전' 특성은 앞쪽은 피해를, 뒤쪽은 지속 시간을 늘린다
    if (s.every) { this.aura = { s, m, t: s.dur, next: 0.25 }; pose(this.cls === 'mage' ? 'Spellcast_Raise' : '2H_Melee_Attack_Spinning', 1.8); sfx('cast'); }
    if (s.buff) { this.buff = { ...s.buff, t: s.dur * up, icon: s.icon }; pose('Spellcast_Raise', 1.9); sfx('level'); ring(this.pos.x, this.pos.z, 5, 0xffe08a, 0.6); }
  }
  // 이어지는 궁극기의 시간 흐름
  auraTick(dt) {
    const A = this.aura, B = this.buff, { x, y, z } = this.pos;
    if (B) { if ((B.t -= dt) <= 0) this.buff = null; else { if (B.crit) this.focus = Math.max(this.focus, 0.1); if (Math.random() < dt * 16) burst(x, y + 0.4, z, { warrior: 0xff7a3a, ranger: 0xffe08a, mage: 0xb98cff }[this.cls], 2, { speed: 1.4, grav: -3, life: 0.6, spread: 0.4 }); } }
    if (!A) return; A.t -= dt; if ((A.next -= dt) <= 0) {
      A.next += A.s.every; const r = A.s.radius, ice = A.s.chill; ring(x, z, r, ice ? 0xbfeaff : 0x9fdcff, 0.35, 0.8); this.areaHit(x, z, r, A.m, false, 2);
      if (ice) { puff(x, y + 1.2, z, 0xcfeaff, 7, { smoke: true, size: 1.6, speed: r * 1.4, up: 0.6, spread: r * 0.7, life: 0.8, alpha: 0.3 }); for (let i = 0; i < 7; i++) { const a = rand(6.28), d = rand(r); falling(x + Math.sin(a) * d, z + Math.cos(a) * d, 0xd8f4ff, 0.13, 0.25); } for (const e of this.g.targets()) if (dist2(e.pos, this.pos) < r + e.r) { e.chill = Math.max(e.chill || 0, 1); e.chillV = Math.max(e.chillV || 0, ice); } } else { const a = this.g.time * 9; for (const o of [0, 2.09, 4.19]) beam({ x: x + Math.sin(a + o) * 1.2, z: z + Math.cos(a + o) * 1.2 }, { x: x + Math.sin(a + o) * r, z: z + Math.cos(a + o) * r }, 0.45, 0xc4e8ff, 0.3); sfx('swing'); this.pull(x, z, r + 3, 6); }
    }
    if (A.t <= 0) this.aura = null;
  }
  skill() { const s = this.sk.ult, c = this.cds.ult; if (c.left > 0 || this.lv < PLAYER.ultLevel) return; if (this.mp < s.mp) { toast('마나가 부족합니다'); this.buffer = null; return; } this.mp -= s.mp; c.left = c.max; this.combo = 0; this.ultimate(s); }
  // 적을 쓰러뜨렸을 때
  slain(e) { this.trigger('kill'); }
  potion() { if (this.cds.potion.left > 0) return; if (!this.potions) return toast('물약이 없습니다. 마을 치유사에게 채울 수 있습니다'); if (this.hp >= this.maxHp) return toast('체력이 가득합니다'); this.potions--; this.cds.potion.left = 4; this.heal(this.maxHp * PLAYER.potionHeal); }
  heal(n) { this.hp = Math.min(this.maxHp, this.hp + n); number(this.pos, this.pos.y + 2.4, '+' + Math.round(n), '#8df08a', true); sfx('heal'); burst(this.pos.x, this.pos.y + 1, this.pos.z, 0x8df08a, 14, { grav: -2, speed: 1.5, life: 0.9 }); }
  // soft: 0 = 보통, 1 = 주력 스킬(경직을 가끔만), 2 = 빠른 연타(경직·화면 멈춤 없음)
  strike(range, arc, mult, heavy, soft, M) {
    let n = 0; for (const e of this.g.targets()) { const d = dist2(this.pos, e.pos) - e.r; if (d > range || (arc < 3 && d > 0.5 && Math.abs(angDiff(this.yaw, Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z))) > arc)) continue; this.damage(e, mult, heavy, soft, M); n++; } if (n && soft !== 2) this.g.hitStop(heavy ? 0.07 : 0.035); return n;
  }
  // M: 주력 공격일 때 이번 공격의 룬 효과(mods)
  damage(e, mult, heavy, soft, M) { const up = (M?.exec && e.hp < e.maxHp * 0.35 ? 1 + M.exec : 1) * (e.shock > 0 ? 1 + e.shockV : 1) * (M ? this.vary(e, M) : 1) * this.power(M), gd = e.guard ? e.guard(this.pos) : 1, crit = this.focus > 0 || Math.random() < this.crit, d = Math.max(1, Math.round((this.atk * mult * up * rand(0.9, 1.1) * (crit ? 1.7 : 1) * gd) / (e.boss ? this.g.diff.boss : 1))), h = e.boss ? 3.2 : (e.def.h ? e.def.h * 0.7 : 1.8) * e.def.scale; number(e.pos, e.pos.y + h, gd < 1 ? `막힘 ${d}` : d, gd < 1 ? '#9fd6f5' : crit || gd > 1 ? '#ffb03a' : '#fff6e0', crit || gd > 1, e); burst(e.pos.x, e.pos.y + 1.1, e.pos.z, crit ? 0xffb03a : hue(M, 0xfff0c8), soft === 2 ? 4 : 9, { speed: 7, life: 0.28 }); if (soft !== 2 || crit) puff(e.pos.x, e.pos.y + 1.1, e.pos.z, crit ? 0xffb03a : hue(M, 0xcfe4ff), 1, { size: crit ? 2 : 1.3, speed: 0, up: 0, life: 0.14, alpha: 0.7 }); if (soft !== 2 || crit) spark(e.pos.x, e.pos.y + (e.boss ? 2 : 1.1), e.pos.z, crit ? 0xffc050 : hue(M, 0xffffff), (crit ? 1.6 : 0.75) * (heavy ? 1.3 : 1)); this.g.hit(); if (crit && soft !== 2) this.g.shake(0.12); sfx(crit || heavy ? 'crit' : 'hit'); if (heavy) this.g.shake(0.16); e.hurt(d, this.pos, heavy, soft); const ls = this.proc ? 0 : this.ls + (M && this.buff?.leech ? this.buff.leech : 0); if (ls) this.hp = Math.min(this.maxHp, this.hp + d * ls); if (crit && M) this.trigger('crit');
    if (crit && this.eq.weapon?.r === 3 && !this.blazing && !this.proc) { this.blazing = true; const { x, y, z } = e.pos; ring(x, z, 3.2, 0xff9a3d, 0.3, 0.6); burst(x, y + 0.8, z, 0xff8a2b, 12, { speed: 6 }); for (const q of this.g.targets()) if (q !== e && dist2(q.pos, { x, z }) < 3.2 + q.r) this.damage(q, mult * 0.45); this.blazing = false; } if (M) this.afterHit(e, d, mult, M); }
  // 방패로 막았을 때. 전설 방패는 주변에 반격한다
  parry() { const { x, y, z } = this.pos; burst(x, y + 1.2, z, 0xcfe6ff, 10, { speed: 5 }); if (this.eq.shield?.r !== 3) return; ring(x, z, 4, 0xffc866, 0.35, 0.6); this.g.shake(0.15); for (const e of this.g.targets()) if (!e.dead && dist2(e.pos, this.pos) < 4 + e.r) this.damage(e, 0.9); }
  hurt(d, from, ice) {
    if (this.dead || this.inv > 0) { if (!this.dead && this.state === 'dodge' && !this.perfect) { if (this.t < PERFECT.window && from !== this.pos) { this.perfect = true; this.focus = PERFECT.crit; this.trigger('perfect'); if (this.has('hunt')) this.huntT = KEY.huntT; this.mp = Math.min(this.maxMp, this.mp + PERFECT.mp); this.g.slowT = PERFECT.slow; number(this.pos, this.pos.y + 2.5, '완벽 회피!', '#ffe08a', true); sfx('perfect'); buzz(18); ring(this.pos.x, this.pos.z, 5, 0xa9dcff, 0.5); } else number(this.pos, this.pos.y + 2.3, '회피', '#a9dcff'); } return; } d = Math.max(1, Math.round(d * rand(0.9, 1.1) * (this.eq.armor?.r === 3 ? 0.85 : 1) * this.g.diff.hurt)); const guard = Math.random() < this.block; if (guard) d = Math.max(1, Math.round(d * 0.5)); this.g.combo = 0; if (this.ride) this.g.explore.ride(false); this.hp -= d; this.inv = 0.45; this.sinceHit = 0; if (this.state === 'portal') { this.set('move'); toast('공격받아 포탈이 끊겼습니다'); } if (this.hp > 0) this.trigger('hurt'); if (ice) { this.slow = 1.6; burst(this.pos.x, this.pos.y + 1, this.pos.z, 0xbfeaff, 8); } this.actor.hitFlash(0xff3020, 0.14); number(this.pos, this.pos.y + 2.3, guard ? `막기 ${d}` : d, guard ? '#9fd6f5' : '#ff6a55', true); sfx('hurt'); if (guard) this.parry(); buzz(d > this.maxHp * 0.15 ? 70 : 35); this.g.shake(0.25); this.g.hurtFx = 1;
    if (this.hp <= 0 && this.has('undying') && !(this.lastT > 0)) { this.lastT = KEY.undyingCd; this.hp = this.maxHp * 0.3; this.inv = 1.5; number(this.pos, this.pos.y + 2.8, '불굴!', '#ffe08a', true); sfx('level'); pillar(this.pos.x, this.pos.z, 0xffe08a, 1.1, 1); ring(this.pos.x, this.pos.z, 5, 0xffe08a, 0.6); return; }
    if (this.hp <= 0) { this.hp = 0; this.dead = true; this.set('dead'); this.actor.play('Death_A', { once: true }); this.g.died(); } else if (this.state === 'move' && this.speed < 1) { this.actor.play('Hit_A', { once: true, restart: true, speed: 1.6 }); this.set('hit'); }
  }
  gain(n) { if (this.lv >= PLAYER.maxLevel) return; this.exp += Math.round(n * this.g.diff.gain); let up = false; while (this.exp >= this.need && this.lv < PLAYER.maxLevel) { this.exp -= this.need; this.lv++; this.calc(); up = true; } const open = this.gift < this.slots, news = up && skillsOf(this.cls).find((k) => SKILLS[k].lv === this.lv), newUlt = up && this.lv > PLAYER.ultLevel && ultsOf(this.cls).find((k) => ULTS[k].lv === this.lv); if (up) this.grantRunes(); if (this.lv >= PLAYER.maxLevel) this.exp = 0; if (up) { this.hp = this.maxHp; this.mp = this.maxMp; this.g.fresh = true; const u = PLAYER.ultLevel, n = this.lv >= u && !this.g.st.ult; if (n) this.g.st.ult = 1; banner('레벨 ' + this.lv, n ? `궁극기 '${this.sk.ult.name}' 해금!` : `체력 ${this.maxHp} · 공격력 ${Math.round(this.atk)}${KEY_LV.includes(this.lv) ? ' · 핵심 특성 선택(T)' : newUlt ? ` · 새 궁극기: ${ULTS[newUlt].name}` : news ? ` · 새 스킬: ${SKILLS[news].name}` : open ? ' · 룬 칸 열림' : this.points ? ' · 특성 포인트 ' + this.points : ''}`, n ? 3500 : 2000); sfx('level'); pillar(this.pos.x, this.pos.z, 0xffd977, 1.1, 1.1); ring(this.pos.x, this.pos.z, 4, 0xffd977, 0.8); this.g.checkLevel(); /* 의뢰 보상으로 올라도 목표가 넘어가게 */ } }
  update(dt) {
    const A = this.actor, P = input.pressed, busy = ['main', 'attack', 'shoot'].includes(this.state); this.t += dt * (busy ? this.H || 1 : 1); this.inv -= dt; this.focus = Math.max(0, (this.focus || 0) - dt); this.sinceHit += dt; for (const k of ['linkT', 'huntT', 'lastT']) if (this[k] > 0) this[k] -= dt; for (const c of Object.values(this.cds)) c.left = Math.max(0, c.left - dt);
    if (this.dead) { A.update(dt); return; } this.mp = Math.min(this.maxMp, this.mp + PLAYER.mpRegen * this.C.mp * (1 + this.bonus('regen')) * dt);
    // 룬은 공격하는 동안 마나를 쓴다. 바닥나면 룬만 꺼지고 25%까지 차면 다시 켜진다
    if (this.aura || this.buff) this.auraTick(dt); if (busy) this.trigger('beat'); const cost = this.buff?.free ? 0 : this.runeCost; if (busy && this.runesOn && cost) { this.mp -= cost * dt; if (this.mp <= 0) { this.mp = 0; this.runesOn = false; number(this.pos, this.pos.y + 2.6, '룬 꺼짐', '#9fb6d6'); } } if (!this.runesOn && (this.mp >= this.maxMp * 0.25 || !cost)) this.runesOn = true;
    if (this.later.length) { const L = this.later; this.later = []; for (const l of L) if ((l.t -= dt) <= 0) l.fn(); else this.later.push(l); }
    if (this.storm > 0 && (this.stormT -= dt) <= 0) { this.stormT = 0.13; this.storm--; const l = this.g.targets().filter((e) => dist2(e.pos, this.pos) < 20), e = l[Math.floor(rand(l.length))]; sfx('shot'); this.fire({ kind: 'bolt', yaw: e ? Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z) : this.yaw + rand(-0.5, 0.5), speed: 30, life: 0.75, mult: this.stormM, size: 0.8, pierce: true }); } this.slow = Math.max(0, (this.slow || 0) - dt);
    const camp = Math.min(Math.hypot(this.pos.x - VILLAGE.x, this.pos.z - VILLAGE.z), ...[SNOW, FIRE, STAR].map((s) => Math.hypot(this.pos.x - s.camp.x, this.pos.z - s.camp.z))); if ((camp < 18 || this.g.explore.resting(this.pos)) && this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * (camp < 5 ? 0.2 : 0.05) * dt);
    if (P.has('ride')) this.g.explore.ride(!this.ride); if (this.ride && ['ult', 'attack', 'dodge', 'portal'].some((k) => P.has(k) || (k === 'attack' && input.held.has(k)))) this.g.explore.ride(false);
    if (P.has('portal')) this.g.openPortal(); for (const k of ['ult', 'attack', 'dodge']) if (P.has(k)) { this.buffer = k; this.bt = 0.35; } if (P.has('potion')) this.potion(); if (this.buffer && (this.bt -= dt) < 0) this.buffer = null;
    const cancel = (this.state === 'attack' && this.t > COMBO[this.combo].hit + 0.05) || (this.state === 'shoot' && this.fired) || (this.state === 'main' && (this.fired || LOOP.includes(this.main))), free = ['move', 'hit', 'portal'].includes(this.state);
    if (this.buffer === 'dodge' && this.state !== 'dodge' && this.cds.dodge.left <= 0) { this.buffer = null; this.dodge(); }
    else if ((free || cancel) && this.buffer === 'ult' && this.cds.ult.left <= 0) { this.buffer = null; this.skill(); }
    else if (free && (this.buffer === 'attack' || input.held.has('attack'))) { this.buffer = null; if (this.t > 0.45) this.combo = 0; this.attack(); }
    const mv = moveVec(); let sp = 0;
    // 질주: 전투 밖에서 1초 넘게 계속 달리면 저절로 빨라진다
    this.wet = this.g.inField && wet(this.pos); this.jog = mv && mv.m > 0.9 && this.state === 'move' && !this.wet && this.slow <= 0 && !this.g.under && !this.g.trial.on && !this.g.fighting() ? (this.jog || 0) + dt : 0; this.dashK = damp(this.dashK || 0, this.jog > 1 ? 1 : 0, this.jog > 1 ? 2.5 : 10, dt);
    if (this.wet && mv && Math.random() < dt * 14) burst(this.pos.x, this.pos.y + 0.75, this.pos.z, 0xbfe6f2, 2, { speed: 2, life: 0.4, size: 0.09 });
    if (this.state === 'move' || this.state === 'hit') {
      if (this.state === 'hit' && (mv || this.t > 0.35)) this.set('move');
      if (mv) { sp = PLAYER.speed * this.spd * mv.m * (this.slow > 0 || this.wet ? 0.62 : 1) * (this.ride ? RIDE_SPEED : lerp(1, PLAYER.sprint, this.dashK)); this.yaw = turnTo(this.yaw, Math.atan2(mv.x, mv.z), 13 * dt); } this.speed = damp(this.speed, sp, this.ride ? 4 : 14, dt); if (this.speed > 0.15) { const y = mv ? Math.atan2(mv.x, mv.z) : this.yaw; this.pos.x += Math.sin(y) * this.speed * dt; this.pos.z += Math.cos(y) * this.speed * dt; }
      if (this.state === 'move' && this.ride) A.play('Idle'); else if (this.state === 'move') { /* 경계에서 걷기와 달리기가 번갈아 바뀌지 않게 여유를 둔다 */ const go = A.cur === 'Running_A' || A.cur === 'Walking_A', at = (len) => (go ? A.phase() * len : 0); if (this.speed > (A.cur === 'Running_A' ? 2.9 : 3.8)) A.play('Running_A', { speed: this.speed / 5.6, at: at(0.8) }); else if (this.speed > 0.4) A.play('Walking_A', { speed: this.speed / 1.8, at: at(1.0667) }); else A.play('Idle'); }
      if (this.speed > 3.4 && (this.foot = (this.foot || 0) + this.speed * dt) > (this.ride ? 3.6 : 2.5)) { this.foot = 0; sfx('step'); if (this.dashK > 0.5 || this.ride) burst(this.pos.x, this.pos.y + 0.15, this.pos.z, 0xcbbd98, 3, { size: 0.1, speed: 1.5, life: 0.4 }); }
    } else if (this.state === 'shoot' || this.state === 'cast') {
      const r = this.cls === 'ranger', dur = this.state === 'cast' ? 0.5 : r ? 0.4 : 0.48; if (mv) { this.pos.x += mv.x * PLAYER.speed * 0.45 * dt; this.pos.z += mv.z * PLAYER.speed * 0.45 * dt; }
      if (this.state === 'shoot' && !this.fired && this.t > 0.13) {
        this.fired = 1; if (this.target && !this.target.dead) this.yaw = Math.atan2(this.target.pos.x - this.pos.x, this.target.pos.z - this.pos.z); const last = this.combo === 2;
        this.useMain((M, w) => { if (r) { sfx('shot'); this.volley(last ? 3 : 1, last ? 0.13 : 0.16, { kind: 'bolt', pierce: M.v === 'shot_2', speed: 27, life: 0.6, mult: (last ? 0.62 : 0.82) * w }, M); if (last && M.q === 'shot') this.volley(2, 0.9, { kind: 'bolt', homing: 9, speed: 17, life: 1.1, mult: 0.5 * w, soft: 2 }, M); } else { sfx('fire'); this.volley(1, 0.16, { kind: 'fire', speed: 18, life: 0.78, mult: (last ? 1.5 : 0.95) * w, splash: M.v === 'ball_1' ? 0 : (last ? 2.7 : 1.9) * (M.v === 'ball_2' ? 1.5 : 1), sp: M.v === 'ball_2' ? 0.75 : 0.5, big: last }, M); } });
      }
      if (this.t >= dur) { if (this.state === 'shoot') this.combo = (this.combo + 1) % 3; if (this.state === 'shoot' && (this.buffer === 'attack' || input.held.has('attack'))) { this.buffer = null; this.attack(); } else this.set('move'); }
    } else if (this.state === 'attack') {
      const c = COMBO[this.combo]; if (!this.fired && this.t >= c.hit) { this.fired = 1; const i = this.combo; this.useMain((M, w) => { sfx('swing'); const big = i === 2 && M.v === 'combo_2', k = M.rad * (big ? 1.35 : 1); slash(A.root, i, k, hue(M, 0xa8dcff)); if (i === 2) { const u = this.pos.x + Math.sin(this.yaw) * 1.9, w = this.pos.z + Math.cos(this.yaw) * 1.9; smash(u, w, 1.5 * k, hue(M, 0)); } if (big) ring(this.pos.x, this.pos.z, c.range * k, 0xc4e8ff, 0.3, 0.9); this.strike(c.range * k, big ? 9 : c.arc, c.mult * w, c.heavy, 0, M); if (i === 2 && M.q === 'combo') { const t = this.target && !this.target.dead ? this.target.pos : { x: this.pos.x + Math.sin(this.yaw) * 2, z: this.pos.z + Math.cos(this.yaw) * 2 }, { x, z } = t; falling(x, z, 0xfff0b8, 0.5, 0.25, () => { sfx('boom'); ring(x, z, 2.8, 0xffe08a, 0.35); burst(x, heightAt(x, z) + 0.4, z, 0xffe08a, 14, { speed: 7 }); this.areaHit(x, z, 2.8, 0.8 * w, false, 1, M); }); } if (i === 2 && M.v === 'combo_1') this.volley(1, 0, { kind: 'wave', pierce: true, speed: 21, life: 0.5, mult: 1.2 * w, size: 1.1, soft: 1 }, M); }); }
      if (this.t < c.hit) { const d = this.target && !this.target.dead ? dist2(this.pos, this.target.pos) - this.target.r : 9, s = this.target ? (d > 1.5 ? 8 : 0) : 3; this.pos.x += Math.sin(this.yaw) * s * dt; this.pos.z += Math.cos(this.yaw) * s * dt; }
      if (this.t >= c.dur) { this.combo = (this.combo + 1) % COMBO.length; if (this.buffer === 'attack' || input.held.has('attack')) { this.buffer = null; this.attack(); } else this.set('move'); }
    } else if (this.state === 'dodge') { const s = 13.5 * Math.max(0, 1 - this.t / 0.5); this.pos.x += Math.sin(this.yaw) * s * dt; this.pos.z += Math.cos(this.yaw) * s * dt; if (this.t > 0.42) this.set('move'); }
    else if (this.state === 'portal') { this.speed = 0; if (mv) { this.set('move'); toast('움직여서 포탈이 끊겼습니다'); } else if (this.t >= PORTAL_CAST) { this.set('move'); this.g.portal.spawn(); } }
    else if (this.state === 'main') {
      const s = SKILLS[this.main].main; if (this.main === 'dash' && !this.fired) this.rush(dt * (this.H || 1)); else if (mv) { const k = PLAYER.speed * this.spd * s.move * (this.slow > 0 ? 0.62 : 1) * dt * mv.m; this.pos.x += mv.x * k; this.pos.z += mv.z * k; if (this.main === 'spin') this.yaw = turnTo(this.yaw, Math.atan2(mv.x, mv.z), 13 * dt); }
      if (!this.fired && this.t >= s.hit) { this.fired = 1; const id = this.main; if (this.target && !this.target.dead && id !== 'dash') this.yaw = Math.atan2(this.target.pos.x - this.pos.x, this.target.pos.z - this.pos.z); this.useMain((M, w) => this.release(id, s, true, M, w)); }
      if (this.t >= s.t) { if (this.buffer === 'attack' || input.held.has('attack')) { const over = Math.min(this.t - s.t, 0.05); this.buffer = null; this.attack(); this.t = over; } else this.set('move'); }
    }
    collide(this.pos, 0.42); this.pos.y = heightAt(this.pos.x, this.pos.z); const vis = A.root.rotation.y; A.root.rotation.y = turnTo(vis, this.yaw, 26 * dt); A.update(dt); if (this.ride) { const h = this.ride.root; h.position.copy(this.pos); h.rotation.y = A.root.rotation.y; this.sit(true, this.ride.update(dt, this.speed)); }
    if (A.sway) { const s = this.state === 'dodge' ? 1.2 : this.speed / PLAYER.speed; this.sw = damp(this.sw || 0, s, 6, dt); A.sway.rotation.x = 0.06 + this.sw * 0.55 + Math.sin(this.g.time * 9) * 0.06 * (0.3 + this.sw); }
  }
}
