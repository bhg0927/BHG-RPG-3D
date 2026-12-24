import * as THREE from 'three';
import { loadProps } from './props.js';
import { loadCharacters, makeHuman } from './characters.js';
import { buildWorld, collide, heightAt, insideBuilding } from './world.js';
import { drawFace } from './portrait.js';
import { corners, icon, paintIcons } from './icons.js';
import { Player } from './player.js';
import { Enemy, Boss, projectile } from './enemy.js';
import { route, IN } from './pass.js';
import { explore } from './explore.js';
import { starStep, starOn } from './star.js';
import { autoLook, buzz } from './phone.js';
import { GATES, CAMPS, RESPAWN, ARENA, STAGES, TALK, PLAYER, SIDE, CLASSES, SKILLS, RUNE_DROP, VAR_BOSS, skillsOf, STORY, SNOW, SEALS, SNOW_CAMPS, CART, CRYPT, CHESTS, HERBS, TRIAL, ALTAR, inTrial, FIRE, FIRE_CAMPS, VENTS, REPORT, DIFF, DUEL, PERFECT, WAYPOINTS, PLACES, inFire, inSnow, inDungeon, STAR, STAR_CAMPS, LAMPS, LAMP, inStar, ENEMIES, FORTS, TREASURES, CHAMPS } from './data.js';
import { Dungeon, makeChest, D_START, D_EXIT, D_SPRING, D_PORTAL, CRYPT_ARENA } from './dungeon.js';
import { roll, score, RARITY, BAG_SIZE, price } from './items.js';
import { panel } from './panel.js';
import { HIDDEN, BUSY } from './wilds.js';
import { openAltar, duelWon, clock } from './altar.js';
import { initSave } from './save.js';
import { guide } from './guide.js';
import { Trial } from './trial.js';
import { initOptions, opt } from './options.js';
import { music } from './music.js';
import { Post } from './look.js';
import { lavaAt } from './fire.js';
import { input, clearInput, lock, unlock as unlockPointer, isTouch } from './input.js';
import { initFx, updateFx, view, burst, pillar, ring, clearFx } from './fx.js';
import { $, show, hud, overlay, minimap, banner, toast, setOpt, loot, number, skillIcons, resizeUi, clearNumbers } from './ui.js';
import { sfx, unlock as unlockAudio } from './audio.js';
import { dist2, damp, chase, rand, turnTo } from './util.js';

const KEY = 'bhg-rpg-3d-save', NPC = [
  { id: 'elder', name: '촌장 에단', x: 2.6, z: 47.6, look: { cloth: 0x6b5a86, cloth2: 0x54466c, dress: true, beard: true, hair: 0xe6e4de } },
  { id: 'healer', name: '치유사 리나', x: -3.4, z: 48.6, look: { cloth: 0xf0ead9, cloth2: 0x7fa98a, dress: true, hood: 0x7fa98a, skin: 0xf6cfb0 } },
  { id: 'guard', name: '경비병 토르', x: 4.6, z: 32.5, look: { cloth: 0x7a4a38, cloth2: 0x55382c, armor: true, hair: 0x2f2724, skin: 0xd9a37c } },
  { id: 'scout', name: '정찰병 세라', x: SNOW.camp.x - 3, z: SNOW.camp.z - 2.4, look: { cloth: 0x4f7f9f, cloth2: 0x36586f, hood: 0x36586f, cape: 0x2f4a5f, skin: 0xf0c8a8 } },
  { id: 'miner', name: '광부 하루', x: FIRE.camp.x - 3, z: FIRE.camp.z - 2.4, look: { cloth: 0x9a6a3a, cloth2: 0x4a3a34, pants: 0x3a3330, hood: 0x7a4a2a, skin: 0xd8a27c } },
  { id: 'keeper', name: '별지기 노아', x: STAR.camp.x - 3, z: STAR.camp.z - 2.4, look: { cloth: 0x4a4490, cloth2: 0xe8c06a, dress: true, hood: 0x3a3478, skin: 0xe8c4a8 } },
  { id: 'smith', name: '대장장이 브란', x: 9.6, z: 48.4, look: { cloth: 0x8a4a2c, cloth2: 0x3f3a3a, pants: 0x3a3330, hair: 0x8c3f1f, skin: 0xe0a780 } },
];
document.body.classList.toggle('t', isTouch); paintIcons(); for (const e of document.querySelectorAll('.frame')) e.innerHTML = corners();

const G = {
  mode: 'load', time: 0, enemies: [], shots: [], drops: [], npcs: [], st: { stage: 0, kills: 0, side: {}, chests: [] }, things: [], shakeA: 0, stop: 0, hurtFx: 0, camPos: new THREE.Vector3(),
  async init() {
    let r; try { r = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: !isTouch, powerPreference: 'high-performance' }); } catch { $('.sub').textContent = '이 브라우저에서 WebGL을 사용할 수 없습니다. 하드웨어 가속을 켜 주세요.'; return; }
    this.r = r; r.shadowMap.enabled = true; r.shadowMap.type = isTouch ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap; r.toneMapping = THREE.CustomToneMapping; r.toneMappingExposure = 1; this.post = new Post(r); this.pr = Math.min(devicePixelRatio, isTouch ? 1.5 : 2);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(55, 1, 0.1, 320); this.resize(); addEventListener('resize', () => this.resize());
    await loadProps(); await loadCharacters((k) => { $('#load i').style.transform = `scaleX(${k * 0.8})`; }); await new Promise((f) => setTimeout(f, 20));
    this.world = buildWorld(this.scene, isTouch); this.dun = new Dungeon(this.scene); this.trial = new Trial(this.scene); this.makeThings(); this.explore = explore; explore.init(this); initFx(this.scene); this.player = new Player(this);
    for (const n of NPC) { const a = makeHuman(n.look); a.root.position.set(n.x, heightAt(n.x, n.z), n.z); a.play('Idle'); a.root.rotation.y = n.id === 'guard' ? Math.PI : n.id === 'scout' || n.id === 'miner' || n.id === 'keeper' ? 2.6 : Math.atan2(-n.x, 45 - n.z); this.scene.add(a.root); this.npcs.push({ ...n, y: a.root.position.y, actor: a, base: a.root.rotation.y }); }
    this.spawnAll(); this.bind(); this.title(); $('#load').remove(); requestAnimationFrame((t) => { this.prev = t; this.loop(t); });
  },
  resize() { this.r.setPixelRatio(this.pr); this.r.setSize(innerWidth, innerHeight, false); this.cam.aspect = innerWidth / innerHeight; this.cam.fov = innerWidth < innerHeight ? 70 : 55; this.cam.updateProjectionMatrix(); resizeUi(); },
  spawnAll() { this.enemies.forEach((e) => e.dispose()); this.enemies = []; const camp = (c, skin) => { if (c.fort && explore.mine(c.i)) return; c.mobs.forEach((k, i) => this.enemies.push(new Enemy(this, k, c.lv, { x: c.x + Math.sin(i * 2.1) * 2.8, z: c.z + Math.cos(i * 2.1) * 2.8 }, skin, true, !c.fort ? {} : i ? { fort: c.i } : { fort: c.i, k: 2.4, def: { name: c.fort + ' 대장', scale: ENEMIES[k].scale * 1.3, r: (ENEMIES[k].r || 0.6) * 1.25 } }))); }; for (const c of CAMPS) camp(c, false); explore.spawn((e) => this.enemies.push(e)); this.morben = new Boss(this); this.guardian = new Boss(this, 'guardian'); this.queen = new Boss(this, 'queen'); this.ignis = new Boss(this, 'ignis'); this.belian = new Boss(this, 'belian'); this.bosses = [this.morben, this.guardian, this.queen, this.ignis, this.belian]; this.enemies.push(...this.bosses); for (const [L, skin] of [[SNOW_CAMPS, true], [FIRE_CAMPS, 'fire'], [STAR_CAMPS, 'star']]) for (const c of L) camp(c, skin); },
  get boss() { if (this.trial.duel) return this.trial.duel; const x = this.player.pos.x; return this.star ? this.belian : this.hot ? this.ignis : inDungeon(x) ? this.guardian : inSnow(x) ? this.queen : this.morben; },
  // 시련의 제단은 기록을 비교할 수 있게 항상 보통 난이도로 진행한다
  get diff() { return DIFF[this.trial.on ? 1 : this.st.diff ?? 1]; },
  showDiff() { setOpt('#diff', '난이도', DIFF[this.st.diff ?? 1].name); },
  hit() { this.combo = (this.combo || 0) + 1; this.comboT = 2.5; },
  // 빠른 이동: 마을은 전투 중만 아니면 어디서나, 나머지는 모닥불 옆에서만
  found() { return WAYPOINTS.filter((w) => w.id === 'village' || (this.st.wp || []).includes(w.id) || (w.stage && this.st.stage >= w.stage)); },
  fighting() { const p = this.player.pos; return this.boss.active || !!this.vent || !!this.lamp || this.enemies.some((e) => !e.dead && !e.boss && ['chase', 'windup', 'recover', 'hit', ...BUSY].includes(e.state) && dist2(e.pos, p) < 22); },
  waypoints() { const p = this.player.pos, L = this.found(), here = L.find((w) => dist2(w, p) < 7), no = this.under ? '납골당 안에서는 출구로 나가야 합니다' : this.trial.on ? '시련 중에는 쓸 수 없습니다' : this.fighting() ? '전투 중에는 불가' : ''; return WAYPOINTS.map((w) => ({ ...w, why: !L.includes(w) ? '아직 가 보지 않은 곳' : no || (here === w ? '지금 있는 곳' : !here && w.id !== 'village' ? '모닥불 옆에서 출발' : '') })); },
  fastTravel(id) { const w = this.waypoints().find((q) => q.id === id); if (!w || w.why) return toast(w?.why || '갈 수 없는 곳입니다'); this.travel(() => { this.cleanup(); this.player.place(w.at, id === 'village' ? 0 : Math.PI); banner(w.name); this.save(); }); },
  get inField() { const p = this.player.pos; return !this.hot && !this.cold && !this.under && !this.star && !inTrial(p); },
  starStep, starOn,
  get hot() { return inFire(this.player.pos); },
  get star() { return inStar(this.player.pos); },
  get cold() { return inSnow(this.player.pos.x); },
  get under() { return inDungeon(this.player.pos.x); },
  // 상자, 약초, 던전 출입구처럼 다가가서 쓰는 것들
  makeThings() {
    const S = this.scene, T = this.things;
    this.herbs = HERBS.map((h) => { const g = new THREE.Group(), y = heightAt(h.x, h.z); for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.17), new THREE.MeshBasicMaterial({ color: i ? 0x8fd8ff : 0xffffff })); m.position.set(i ? Math.cos(i * 1.57) * 0.2 : 0, 0.75, i ? Math.sin(i * 1.57) * 0.2 : 0); g.add(m); } const st = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.7, 5), new THREE.MeshStandardMaterial({ color: 0x4f8a4a })); st.position.y = 0.35; g.add(st); g.position.set(h.x, y, h.z); S.add(g); return { ...h, mesh: g, got: false }; });
    CHESTS.forEach((c, i) => { const m = makeChest(); m.position.set(c.x, heightAt(c.x, c.z), c.z); m.rotation.y = c.x > 0 ? -1.57 : 1.57; S.add(m); T.push({ ...c, r: 2.2, field: i, mesh: m, label: '상자 열기', ok: () => !this.st.chests.includes(i), on: () => { this.st.chests.push(i); this.openChest(m, 1, c.lv); } }); });
    for (const c of this.dun.chests) T.push({ x: c.x, z: c.z, r: 2.4, label: '상자 열기', ok: () => !c.open && c.mesh.visible, on: () => { c.open = true; this.openChest(c.mesh, c.minR, this.dunLv + (c.id === 'boss' ? 2 : 0), c.id === 'boss' ? 2 : 1); } });
    T.push({ x: CRYPT.x - 3, z: CRYPT.z, r: 3.2, label: '납골당으로 들어가기', ok: () => true, on: () => (this.st.stage < 5 ? toast('봉인된 문이다. 재의 군주를 쓰러뜨리면 열릴 것 같다') : this.enterDungeon()) }, { ...D_EXIT, r: 2.6, label: '밖으로 나가기', ok: () => true, on: () => this.leaveDungeon() }, { ...D_PORTAL, r: 2.6, label: '마을로 돌아가기', ok: () => this.dun.cleared('boss'), on: () => this.leaveDungeon(true) });
    this.seals = SEALS.map((s, i) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.OctahedronGeometry(1.1), new THREE.MeshStandardMaterial({ color: 0x7fd8ff, emissive: 0x2a8fd0, emissiveIntensity: 1, roughness: 0.15, flatShading: true })), b = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 0.6, 7), new THREE.MeshStandardMaterial({ color: 0x5f7a9f, flatShading: true })); m.scale.y = 1.8; m.position.y = 2.6; b.position.y = 0.3; m.castShadow = b.castShadow = true; g.add(m, b); g.position.set(s.x, heightAt(s.x, s.z), s.z); S.add(g); T.push({ ...s, r: 3, label: '서리 봉인 부수기', ok: () => this.st.stage === 10 && !(this.st.seals || []).includes(i), on: () => this.breakSeal(i) }); return { g, m, i }; });
    // 용암 심장: 건드리면 수호자가 나타나고, 모두 쓰러뜨리면 부서진다
    this.hearts = VENTS.map((s, i) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 0), new THREE.MeshStandardMaterial({ color: 0xff8a40, emissive: 0xe04808, emissiveIntensity: 1.1, flatShading: true })), b = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.8, 0.8, 6), new THREE.MeshStandardMaterial({ color: 0x3a2d30, flatShading: true })); m.position.y = 2.3; b.position.y = 0.35; m.castShadow = b.castShadow = true; g.add(m, b); g.position.set(s.x, heightAt(s.x, s.z), s.z); S.add(g); T.push({ ...s, r: 3.2, label: '용암 심장 부수기', ok: () => this.st.stage === 16 && !this.vent && !(this.st.vents || []).includes(i), on: () => this.wakeVent(i) }); return { g, m, i }; });
    // 별의 등대: 빛 안에서 버티면 켜진다
    this.lamps = LAMPS.map((s, i) => { const g = new THREE.Group(), st = new THREE.MeshStandardMaterial({ color: 0x7d779c, flatShading: true }), b = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 1.3, 3, 6), st), m = new THREE.Mesh(new THREE.OctahedronGeometry(0.75), new THREE.MeshStandardMaterial({ color: 0x6a6488, emissive: 0xffd070, emissiveIntensity: 0, flatShading: true })), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.9, 60, 10, 1, true).translate(0, 34, 0), new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })), mk = (geo, o) => { const q = new THREE.Mesh(geo.rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: o, depthWrite: false })); q.position.y = 0.08; q.visible = false; return q; }, rim = mk(new THREE.RingGeometry(LAMP.r - 0.18, LAMP.r, 56), 0.9), fill = mk(new THREE.CircleGeometry(LAMP.r, 48), 0.2); b.position.y = 1.5; m.position.y = 3.9; b.castShadow = m.castShadow = true; g.add(b, m, beam, rim, fill); g.position.set(s.x, 0, s.z); S.add(g); T.push({ ...s, r: 3.4, label: '등대 밝히기', ok: () => this.st.stage === 22 && !this.lamp && !(this.st.lamps || []).includes(i), on: () => this.lightLamp(i) }); return { g, m, beam, rim, fill, i }; });
    T.push({ ...STAR.gate, r: 3, label: '별의 문으로 들어가기', ok: () => this.st.stage >= 20, on: () => this.travel(() => { this.cleanup(); this.player.place(STAR.start, Math.PI); if (this.st.stage === 20) this.st.stage = 21; banner('별무덤', '권장 레벨 19 · 하늘에 뜬 섬들'); this.save(); }) }, { ...STAR.exit, r: 2.8, label: '새벽 마을로 돌아가기', ok: () => true, on: () => this.leaveDungeon(true) });
    T.push({ ...FIRE.wagon, r: 3.6, label: '마차로 잿불 협곡에 가기', ok: () => this.st.stage >= 15, on: () => this.travel(() => { this.cleanup(); this.player.place(FIRE.start, Math.PI); banner('잿불 협곡'); this.save(); }) }, { ...FIRE.cart, r: 3.6, label: '새벽 마을로 돌아가기', ok: () => true, on: () => this.leaveDungeon(true) });
    T.push({ ...CART, r: 3.6, label: '마차로 서리 고개에 가기', ok: () => this.st.stage >= 9, on: () => this.travel(() => { this.cleanup(); this.player.place(SNOW.start, Math.PI); banner('서리 고개'); this.save(); }) }, { ...SNOW.cart, r: 3.6, label: '새벽 마을로 돌아가기', ok: () => true, on: () => this.leaveDungeon(true) });
    for (const g of Object.values(GATES)) T.push({ x: g.side * (IN - 1), z: g.z, r: 5, label: '관문 살펴보기', ok: () => !g.open, on: () => toast(g.shut) });
    const G = this; T.push({ ...ALTAR, r: 3.2, get label() { return '시련의 제단' + (G.st.best ? ` · 최고 ${G.st.best}단계` : ''); }, ok: () => true, on: () => (this.st.stage < TRIAL.unlock ? toast('아직 잠들어 있다. 재의 군주를 쓰러뜨리면 깨어날 것 같다') : openAltar(this)) }, { ...TRIAL.exit, r: 2.6, label: '마을 앞으로 돌아가기', ok: () => true, on: () => this.leaveDungeon(true) });
    T.push({ x: 0, z: 50, r: 2.6, label: '모닥불에서 직업 바꾸기', ok: () => true, on: () => { const old = this.player.cls; this.player.place({ x: 0, z: 45 }, Math.PI); this.pickClass(old, () => { this.enter('play'); lock(); this.save(); if (this.player.cls !== old) banner(this.player.C.name, '장비와 레벨은 그대로 유지됩니다', 2000); }); } });
    T.push({ ...D_SPRING, r: 3.4, label: '샘물 마시기', ok: () => this.player.hp < this.player.maxHp || this.player.potions < PLAYER.potions, on: () => { const p = this.player; p.heal(p.maxHp); p.mp = p.maxMp; p.potions = Math.max(p.potions, PLAYER.potions); } });
  },
  story(list, done) { this.pages = [...list]; this.storyDone = done; this.enter('story'); this.page(); },
  page() { if (this.mode !== 'story') return; if (!this.pages.length) { this.enter('play'); lock(); this.storyDone(); return; } const e = $('#story p'), n = e.cloneNode(); n.textContent = this.pages.shift(); e.replaceWith(n); },
  // 직업 선택: 새 게임과 모닥불에서 함께 쓴다
  pickClass(cur, done, fresh) { show('#diffs', !!fresh); if (fresh) this.newDiff = 1; this.clsDone = done; this.pick = cur; this.enter('cls'); this.drawCls(); },
  drawCls() { const p = this.player; if (p.cls !== this.pick) p.setClass(this.pick); $('#cards').innerHTML = Object.entries(CLASSES).map(([k, c]) => `<button data-c="${k}" class="${k === this.pick ? 'on' : ''}"><b>${icon(c.icon)} ${c.name}</b>${c.desc}<small>${skillsOf(k).map((s) => `${icon(SKILLS[s].icon)} ${SKILLS[s].name}`).join(' · ')}</small></button>`).join(''); $('#diffs').innerHTML = DIFF.map((d, i) => `<button data-d="${i}" class="${i === this.newDiff ? 'on' : ''}">${d.name}<small>${d.text}</small></button>`).join(''); $('#clsOk').textContent = CLASSES[this.pick].name + '로 결정'; },
  breakSeal(i) { const s = SEALS[i]; if (this.enemies.some((e) => !e.dead && !e.boss && dist2(e.pos, s) < 14)) return toast('주변의 적을 먼저 쓰러뜨려야 합니다'); (this.st.seals ||= []).push(i); sfx('ice'); sfx('boom'); this.shake(0.6); burst(s.x, heightAt(s.x, s.z) + 1.6, s.z, 0x9fe4ff, 50, { speed: 9, size: 0.2 }); ring(s.x, s.z, 9, 0x9fe4ff, 0.8); const n = this.st.seals.length; if (n >= 3 && this.st.stage === 10) this.advance(11); else banner('봉인이 부서졌다', `${n}/3`, 1800); this.save(); },
  wakeVent(i) { const s = VENTS[i]; if (this.enemies.some((e) => !e.dead && !e.boss && dist2(e.pos, s) < 12)) return toast('주변의 적을 먼저 쓰러뜨려야 합니다'); this.vent = { i }; sfx('boom'); this.shake(0.5); banner('수호자가 깨어났다', '모두 쓰러뜨리면 심장이 부서집니다', 2000); ['warrior', 'spirit', 'slime', 'slime'].forEach((k, n) => { const a = n * 1.57 + 0.8, e = this.spawnTemp(k, s.x + Math.sin(a) * 5, s.z + Math.cos(a) * 5); pillar(e.pos.x, e.pos.z, 0xff8a40); }); },
  lightLamp(i) { const s = LAMPS[i]; if (this.enemies.some((e) => !e.dead && !e.boss && dist2(e.pos, s) < 12)) return toast('주변의 적을 먼저 쓰러뜨려야 합니다'); this.lamp = { i, t: 0, n: 0 }; sfx('cast'); this.shake(0.3); banner('등대가 깜빡인다', '불이 켜질 때까지 금빛 원 안에서 버티세요', 2400); },
  lampTick(dt) {
    const L = this.lamp, s = LAMPS[L.i], d = dist2(this.player.pos, s); if (this.mode !== 'play') return; if (d > 24) { this.lamp = null; this.clearTemp(); return banner('등대의 빛이 사그라들었다', '다시 밝혀야 합니다', 1800); } L.in = d < LAMP.r; if (L.in) L.t += dt; else L.t = Math.max(0, L.t - dt * 0.4);
    const W = [['shade', 'minion', 'minion'], ['sentinel', 'shade'], ['shade', 'warrior', 'shade']]; if (L.n < 3 && L.t >= L.n * LAMP.time * 0.3) W[L.n++].forEach((k, j) => { const a = j * 2.1 + L.n, e = this.spawnTemp(k, s.x + Math.sin(a) * 9, s.z + Math.cos(a) * 9); e.home = { x: s.x, z: s.z }; e.exp = Math.round(e.exp * 0.4); e.set('chase'); pillar(e.pos.x, e.pos.z, 0xb39cff); });
    if (L.t < LAMP.time) return; this.lamp = null; this.clearTemp(); (this.st.lamps ||= []).push(L.i); sfx('level'); sfx('boom'); this.shake(0.6); burst(s.x, 4, s.z, 0xffe6a0, 60, { speed: 10, size: 0.2 }); ring(s.x, s.z, 11, 0xffe6a0, 0.8); this.player.heal?.(this.player.maxHp * 0.3); const n = this.st.lamps.length; if (n >= 3 && this.st.stage === 22) this.advance(23); else banner('등대가 켜졌다', `${n}/3`, 1800); this.save();
  },
  breakVent() { const i = this.vent.i, s = VENTS[i]; this.vent = null; (this.st.vents ||= []).push(i); sfx('boom'); this.shake(0.7); burst(s.x, heightAt(s.x, s.z) + 2, s.z, 0xffa040, 60, { speed: 10, size: 0.2 }); ring(s.x, s.z, 9, 0xffa040, 0.8); const n = this.st.vents.length; if (n >= 3 && this.st.stage === 16) this.advance(17); else banner('용암 심장이 부서졌다', `${n}/3`, 1800); this.save(); },
  openChest(m, minR, lv, n = 1) { m.userData.open(true); sfx('level'); burst(m.position.x, m.position.y + 1, m.position.z, 0xffd977, 24, { speed: 5 }); for (let i = 0; i < n; i++) { const a = m.rotation.y + (i - (n - 1) / 2) * 0.9; this.dropItem(roll(lv, i ? 1 : minR), { x: m.position.x + Math.sin(a) * 1.9, z: m.position.z + Math.cos(a) * 1.9 }); } this.gold(20 + lv * 8, m.position); this.player.giveRune(); this.save(); },
  gold(n, at) { n = Math.round(n * this.diff.gain); this.player.gold += n; number({ x: at.x, z: at.z }, heightAt(at.x, at.z) + 1.6, `+${n} 골드`, '#ffd977'); },
  travel(fn) { this.enter('fade'); $('#fade').classList.add('on'); setTimeout(() => { fn(); this.tgt = null; this.enter('play'); lock(); setTimeout(() => $('#fade').classList.remove('on'), 120); }, 320); },
  get dunLv() { return Math.min(14, Math.max(6, this.player.lv)); },
  enterDungeon() { this.save(); this.travel(() => { this.cleanup(); this.dun.reset(); this.guardian.scaleTo(this.dunLv); this.guardian.resetPhaseLook(); this.guardian.reset(); this.player.place(D_START, Math.PI); if (this.st.stage === 5) this.st.stage = 6; banner('잊힌 납골당', `권장 레벨 6 · 현재 적 레벨 ${this.dunLv}`); }); },
  enterDuel(id, r) { this.save(); this.travel(() => { this.cleanup(); this.player.place(TRIAL.start, Math.PI); this.trial.startDuel(this, id, r); }); },
  enterTrial() { this.save(); this.travel(() => { this.cleanup(); this.player.place(TRIAL.start, Math.PI); this.trial.start(this); }); },
  // 자동은 느릴 때 해상도, 그다음 그림자와 풀을 줄인다
  setQuality(q) { this.post.on = q === 'high' || (q === 'auto' && !isTouch); this.pr = q === 'low' ? Math.min(devicePixelRatio, 1) * 0.85 : Math.min(devicePixelRatio, isTouch && q === 'auto' ? 1.5 : 2); this.tier = 0; this.world.detail(q === 'low' ? 2 : 0); this.world.haze(q === 'low' ? 0.75 : isTouch && q === 'auto' ? 0.88 : 1); this.acc = this.cnt = 0; this.resize(); },
  leaveDungeon(town) { this.travel(() => { this.cleanup(); this.player.place(town ? { x: 0, z: 45 } : { x: CRYPT.x - 6, z: CRYPT.z }, town ? 0 : -Math.PI / 2); banner(town ? '새벽 마을' : '동쪽 언덕'); this.save(); }); },
  spawnTemp(kind, x, z, quick) { const T = this.trial, e = new Enemy(this, kind, T.duel ? Math.max(1, this.player.lv - 2) : this.under ? this.dunLv : this.star ? 19 : this.cold ? 9 : this.hot ? 14 : 3, { x, z }, T.duel ? T.skin : this.star ? 'star' : this.hot ? 'fire' : this.cold); e.temp = true; e.spawn(true); if (!quick) { e.pos.set(x, heightAt(x, z), z); } this.enemies.push(e); burst(x, 0.4, z, 0x9a86c0, 8); return e; },
  onRoom(r) { this.shake(0.2); sfx('boom'); if (!r.boss) banner(r.name, '모든 적을 쓰러뜨리면 문이 열립니다', 1900); },
  onClear(r) { sfx('quest'); if (!r.boss) banner('길이 열렸다', r.id === 'barracks' ? '보상 상자가 나타났습니다' : '', 1700); },
  onCheckpoint() { banner('고요한 샘', '쓰러지면 이곳에서 다시 일어섭니다', 2200); sfx('quest'); },
  sideAdd(type, kind) { for (const q of SIDE) { const x = this.st.side[q.id]; if (!x || x.d || x.n >= q.need) continue; if ((type === 'kill' && (q.kill === kind || (q.drop === kind && Math.random() < 0.75))) || (type === 'herb' && q.herb)) { x.n++; toast(`${q.title} (${x.n}/${q.need})`); if (x.n >= q.need) sfx('quest'); } } },
  sideFor(npc) { return SIDE.find((q) => q.npc === npc && !this.st.side[q.id]?.d && (!q.after || this.st.stage >= q.after)); },
  reward(q) { const p = this.player; p.gold += q.gold; this.give(roll(p.lv + 1, q.rarity, q.slot)); p.gain(q.exp); },
  give(it) { const p = this.player; if (p.bag.length < BAG_SIZE) { p.bag.push(it); this.fresh = true; loot(it, p); } else this.dropItem(it, p.pos); },
  // 가방에 넣는다. 가득 차면 영웅 이상만, 쓰지 않는 낮은 등급 장비 하나를 팔고 챙긴다
  take(it) {
    const p = this.player; let t = ''; if (p.bag.length >= BAG_SIZE) { const o = it.r < 2 ? null : p.bag.filter((x) => !x.lock && x.r < it.r && score(x) <= score(p.eq[x.k])).sort((a, b) => a.r - b.r || score(a) - score(b))[0]; if (!o) return false; p.bag.splice(p.bag.indexOf(o), 1); p.gold += price(o); t = `가방이 차서 ${o.n} 판매 +${price(o)} 골드`; }
    p.bag.push(it); this.fresh = true; loot(it, p, t); sfx('quest'); return true;
  },
  dropItem(it, at) { at = { x: at.x, z: at.z }; collide(at, 0.6); /* 장애물 속에 떨어지지 않게 */ const c = RARITY[it.r].color, g = new THREE.Group(), y = heightAt(at.x, at.z), a = new THREE.Mesh(new THREE.OctahedronGeometry(0.28), new THREE.MeshBasicMaterial({ color: c })), b = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 5, 8, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35 + it.r * 0.12, depthWrite: false, blending: THREE.AdditiveBlending })); b.position.y = 2; g.add(a, b); g.position.set(at.x, y + 0.6, at.z); this.scene.add(g); this.drops.push({ mesh: g, y: y + 0.6, t: 0, item: it }); },
  openBag(tab = 'bag', shop = false) { if (this.mode !== 'play') return; this.fresh = false; panel.open(tab, shop); this.enter('bag'); sfx('ui'); },
  closeBag() { if (this.mode === 'bag') { this.enter('play'); lock(); this.save(); } },
  bind() {
    $('#new').onclick = () => { if (this.read() && !this.sure) { this.sure = true; $('#new').textContent = '기존 저장을 지우고 시작'; return; } this.pickClass('warrior', () => { this.keepOld(); this.st = { stage: 0, kills: 0, side: {}, chests: [], seals: [], vents: [], lamps: [], forts: [], dig: [], champs: [], wp: [], duel: {}, diff: this.newDiff }; this.player.load({ cls: this.pick }); this.begin(); this.save(); this.story(STORY.intro, () => banner('새벽 마을', '촌장 에단과 이야기해 보세요')); }, true); };
    $('#cont').onclick = () => { const s = this.read() || {}; this.st = { stage: Math.min(s.stage || 0, STAGES.length - 1), kills: s.kills || 0, side: s.side || {}, chests: s.chests || [], seals: s.seals || [], vents: s.vents || [], lamps: s.lamps || [], forts: s.forts || [], dig: s.dig || [], champs: s.champs || [], fog: s.fog, wp: s.wp || [], best: s.best || 0, duel: s.duel || {}, ult: s.ult || 0, diff: DIFF[s.diff] ? s.diff : 1, tips: s.tips, tut: s.tut }; this.player.load(s); this.begin(); banner('새벽 마을', '다시 돌아오셨군요'); };
    $('#menuBtn').onclick = () => this.pause(); $('#resume').onclick = () => { this.enter('play'); lock(); }; $('#quit').onclick = () => { this.collect(); this.save(); this.title(); };
    $('#revive').onclick = () => { if (!this.trial.on) this.player.exp = Math.floor(this.player.exp * 0.8); this.player.potions = Math.max(this.player.potions, PLAYER.potions); const under = this.under, cold = this.cold, hot = this.hot, star = this.star; this.cleanup(); if (under) this.dun.retry(); this.player.home(star ? STAR.start : hot ? FIRE.start : cold ? SNOW.start : under ? (this.dun.checkpoint ? { x: D_SPRING.x + 6, z: D_SPRING.z } : D_START) : undefined); this.enter('play'); lock(); this.save(); };
    $('#dialog').onclick = () => this.nextLine(); $('#talk').onclick = () => input.pressed.add('talk'); addEventListener('keydown', (e) => { if (this.mode === 'talk' && !e.repeat && ['KeyF', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); this.nextLine(); } });
    panel.init(this); $('#cards').onclick = (e) => { const b = e.target.closest('[data-c]'); if (b) { this.pick = b.dataset.c; sfx('ui'); this.drawCls(); } }; $('#clsOk').onclick = () => { sfx('quest'); this.clsDone(); }; $('#story').onclick = (e) => { if (e.target.id === 'skip') this.pages = []; this.page(); };
    addEventListener('keydown', (e) => { if (this.mode === 'story' && !e.repeat && ['Space', 'Enter', 'KeyF'].includes(e.code)) { e.preventDefault(); this.page(); } });
    input.onBag = (t) => this.openBag(t); $('#bagBtn').onclick = () => this.openBag(); addEventListener('keydown', (e) => { if (this.mode === 'bag' && !e.repeat && ['Escape', 'KeyI', 'KeyB', 'Tab', 'KeyQ', 'KeyT', 'KeyM', 'KeyC'].includes(e.code)) { e.preventDefault(); this.closeBag(); } });
    initOptions(this); initSave(this, KEY); guide.init(this); $('#diffs').onclick = (e) => { const b = e.target.closest('[data-d]'); if (b) { this.newDiff = Number(b.dataset.d); sfx('ui'); this.drawCls(); } };
    addEventListener('pointerdown', unlockAudio); addEventListener('keydown', unlockAudio); input.onPause = () => this.pause();
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.mode === 'play') { this.save(); this.pause(); } } });
  },
  read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  save() { if (this.mode === 'title') return; const p = this.player; try { localStorage.setItem(KEY, JSON.stringify({ v: 2, cls: p.cls, lv: p.lv, exp: p.exp, potions: p.potions, gold: p.gold, bag: p.bag, eq: p.eq, tal: p.tal, build: p.build, runes: p.runes, gift: p.gift, mast: p.mast, ...this.st })); } catch { if (!this.warned) { this.warned = true; toast('이 환경에서는 저장되지 않습니다'); } } },
  enter(m) { this.mode = m; input.enabled = m === 'play'; clearInput(); show('#hud', m === 'play' || m === 'dead'); show('#pause', m === 'pause'); show('#title', m === 'title'); show('#dialog', m === 'talk'); show('#bag', m === 'bag'); show('#cls', m === 'cls'); show('#story', m === 'story'); show('#save', m === 'save'); show('#altar', m === 'altar'); if (m !== 'dead') show('#dead', false); if (m !== 'play') unlockPointer(); },
  title() { this.trial.stop(); if (inTrial(this.player.pos) || this.hot || this.cold || this.under || this.star) this.player.home(); this.enter('title'); this.sure = false; const s = this.read(); show('#menu', true); show('#cont', !!s); $('#new').textContent = '새로 시작'; if (s) $('#cont').textContent = `이어하기 (레벨 ${s.lv})`; },
  begin() { this.drops.forEach((d) => d.mesh.removeFromParent()); this.drops = []; /* 이전 게임의 물건이 섞이지 않게 */ for (const h of this.herbs) h.got = false; guide.load(); this.cleanup(); this.spawnAll(); explore.begin(); this.enter('play'); lock(); this.camPos.set(0, 6, 56); },
  pause() { if (this.mode === 'play') { this.showDiff(); this.enter('pause'); } },
  // 두고 떠나는 영웅·전설 장비는 챙겨 준다
  collect() { this.drops = this.drops.filter((d) => { if (!(d.item?.r >= 2) || !this.take(d.item)) return true; d.mesh.removeFromParent(); return false; }); },
  cleanup() { this.collect(); this.slowT = 0; this.combo = 0; this.trial.stop(); this.vent = null; this.lamp = null; explore.stop(); explore.ride(false); this.shots.forEach((s) => s.mesh.removeFromParent()); this.shots = []; this.drops.forEach((s) => s.mesh.removeFromParent()); this.drops = []; clearFx(); clearNumbers(); this.clearTemp(); for (const b of this.bosses) if (!b.dead) { b.resetPhaseLook(); b.reset(); } },
  targets() { return this.enemies.filter((e) => !e.dead && !HIDDEN(e) && (!e.boss || e.active)); },
  shake(a) { if (opt.shake) this.shakeA = Math.max(this.shakeA, a); }, hitStop(t) { this.stop = Math.max(this.stop, t); },
  alert(e) { for (const o of this.enemies) if (o !== e && !o.boss && o.state === 'idle' && dist2(o.pos, e.pos) < 7) o.set('chase'); },
  shoot(o) { if (o.friendly && this.shots.filter((s) => s.friendly).length >= 40) return; o.mesh = projectile(o); this.scene.add(o.mesh); this.shots.push(o); },
  splash(s, m, p) { ring(m.x, m.z, s.splash, 0xffa53a, 0.3, 0.6); burst(m.x, m.y, m.z, 0xff8a2b, 14, { speed: 6 }); for (const e of this.targets()) if (!e.dead && !s.hit.has(e) && dist2(m, e.pos) < s.splash + e.r) p.damage(e, s.mult * (s.sp || 0.5) * p.overlap(s, e)); },
  summon(list, A) { list.forEach((k, i) => { const a = i * 2.2 + 0.6, x = A.x + Math.sin(a) * 8, z = A.z + Math.cos(a) * 8; pillar(x, z, 0xb060ff); const e = this.spawnTemp(k, x, z); e.minor = true; e.exp = 6; }); },
  // 룬이 건 화상·냉기·감전
  status(e, dt) {
    if (!(e.burnT > 0 || e.chill > 0 || e.shock > 0)) return; if (e.dead) { e.burnT = e.chill = e.shock = 0; return; } e.chill -= dt; e.shock -= dt; if (Math.random() < dt * 5) burst(e.pos.x, e.pos.y + 0.9 * e.def.scale, e.pos.z, e.burnT > 0 ? 0xff8a2b : e.chill > 0 ? 0xbfeaff : 0xffe97a, 2, { speed: 1.5, life: 0.4, grav: -1 });
    if (e.burnT > 0) { const d = Math.min(dt, e.burnT); e.burnT -= dt; e.burnSum = (e.burnSum || 0) + e.burn * d; e.burnTick = (e.burnTick || 0) + dt; if ((e.burnTick > 0.5 || e.burnT <= 0) && e.burnSum >= 1) { const n = Math.round(e.burnSum); e.burnSum = e.burnTick = 0; if (!HIDDEN(e) && !e.air) { number(e.pos, e.pos.y + (e.boss ? 3 : 1.6) * e.def.scale * 0.8, n, '#ff9a5a'); e.hurt(n, this.player.pos, false, 3); } } }
  },
  clearTemp() { this.enemies = this.enemies.filter((e) => { if (e.temp) e.dispose(); return !e.temp; }); },
  killed(e) { this.player.practice(1); this.player.gain(e.exp); if (this.trial.on) return this.save(); explore.killed(e); if (this.st.stage === 1) { this.st.kills++; if (this.st.kills >= STAGES[1].kills) this.advance(2); } this.checkLevel(); this.sideAdd('kill', e.hot && e.kind === 'spirit' ? 'flame' : e.kind); if (!e.minor) { if (Math.random() < (RUNE_DROP[e.kind] || 0)) this.player.giveRune(); this.gold(rand(4, 8) * (1 + e.lv * 0.25), e.pos); const r = Math.random(); if (e.kind === 'dragon') { this.gold(60, e.pos); this.dropItem(roll(e.lv + 1, 1), e.pos); } else if (r < 0.16) this.drop(e.pos); else if (r < (e.kind === 'warrior' || e.kind === 'golem' ? 0.75 : 0.36)) this.dropItem(roll(e.lv), e.pos); } this.save(); },
  checkLevel() { if (this.st.stage === 2 && this.player.lv >= STAGES[2].level) this.advance(3); },
  advance(n) { this.st.stage = n; sfx('quest'); setTimeout(() => { if (this.mode === 'play') banner(STAGES[n].title, STAGES[n].text); }, 1400); this.checkLevel(); this.save(); },
  bossKilled(b) { this.clearTemp(); this.shots = this.shots.filter((s) => { if (!s.friendly) s.mesh.removeFromParent(); return s.friendly; }); clearFx(); this.shake(1); buzz([70, 50, 160]); sfx('boom'); this.stop = 0.25; burst(b.pos.x, 2.5, b.pos.z, 0xd09cff, 90, { speed: 11, size: 0.22, life: 1.3 }); ring(b.pos.x, b.pos.z, 16, 0xffd977, 1.2); b.resetPhaseLook(); this.player.practice(VAR_BOSS); this.player.gain(b.exp); this.player.giveRune();
    if (b.duel) { const T = this.trial, r = T.rank, best = duelWon(this.st, b.id, r, T.time), at = { x: b.pos.x, z: b.pos.z + 2.5 }; this.gold(DUEL.gold(r), b.pos); this.dropItem(roll(this.player.lv + 1, Math.random() < DUEL.legend(r) ? 3 : 2), at); banner(`${r}단계 승리`, `${clock(T.time)}${best ? ' · 최고 기록!' : ''} · 뒤쪽 빛의 문으로 돌아가세요`, 5000); this.save(); return; }
    this.gold(b.id === 'morben' ? 150 : 200, b.pos);
    if (b.id === 'morben') { if (this.st.stage < 4) { this.st.stage = 4; this.dropItem(roll(6, 2, 'weapon'), { x: b.pos.x, z: b.pos.z + 3 }); } else this.dropItem(roll(this.player.lv, 1), { x: b.pos.x, z: b.pos.z + 3 }); banner('재의 군주를 쓰러뜨렸다', '마을로 돌아가 촌장에게 알리세요', 5000); } else if (b.id === 'ignis') { const f = this.st.stage < 18, at = { x: b.pos.x, z: b.pos.z + 3 }; if (f) this.st.stage = 18; this.dropItem(roll(17, f || Math.random() < 0.3 ? 3 : 2, f ? 'weapon' : undefined), at); this.dropItem(roll(17, 2), { x: at.x + 2.5, z: at.z }); banner('최초의 불이 꺼졌다', '마을로 돌아가 촌장에게 알리세요', 5000); } else if (b.id === 'belian') { const f = this.st.stage < 24, at = { x: b.pos.x, z: b.pos.z + 3 }; if (f) this.st.stage = 24; this.dropItem(roll(24, f || Math.random() < 0.4 ? 3 : 2, f ? 'weapon' : undefined), at); this.dropItem(roll(24, 2), { x: at.x + 2.5, z: at.z }); banner('잿빛 왕관이 부서졌다', '별의 문으로 마을에 돌아가세요', 5000); } else if (b.id === 'queen') { const f = this.st.stage < 12; if (f) this.st.stage = 12; for (let i = 0; i < 2; i++) this.dropItem(roll(12, f && !i ? 2 : 1), { x: b.pos.x - 1.5 + i * 3, z: b.pos.z + 3 }); banner('눈보라가 그쳤다', '마을로 돌아가 촌장에게 알리세요', 5000); } else { if (this.st.stage < 7) this.st.stage = 7; banner('파수꾼이 멈췄다', '유물 상자를 열고 빛의 문으로 돌아가세요', 5000); } this.save(); },
  drop(p) { const m = new THREE.Group(), a = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe0453a, emissive: 0x901010, roughness: 0.2 })), b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 8), new THREE.MeshStandardMaterial({ color: 0xe9e1cc })); b.position.y = 0.24; m.add(a, b); m.position.copy(p); m.position.y += 0.6; this.scene.add(m); this.drops.push({ mesh: m, y: m.position.y, t: 0 }); },
  died() { const t = this.trial; $('#dead h2').textContent = t.duel ? '결투에서 졌습니다' : t.on ? '시련이 끝났습니다' : '쓰러졌습니다'; $('#dead p').textContent = t.duel ? `${t.rank}단계 · 보스 체력 ${Math.ceil((Math.max(0, t.duel.hp) / t.duel.maxHp) * 100)}% 남음 · 잃는 것은 없습니다` : t.on ? `${t.wave}단계에서 쓰러졌습니다 · 최고 기록 ${this.st.best || 0}단계 · 잃는 것은 없습니다` : '경험치 일부를 잃고, 물약을 채워 다시 일어섭니다'; sfx('bone'); this.enter('dead'); setTimeout(() => { if (this.mode === 'dead') show('#dead', true); }, 1300); },
  talk(n) {
    this.talkTo = n; const p = this.player, st = this.st, q = this.sideFor(n.id); let lines = [...TALK[n.id][n.id === 'elder' ? st.stage : 0]]; this.after = null;
    if (n.id === 'scout' && st.stage === 9) { lines = ['마을에서 온 사람이군요! 여왕 이스라가 얼음 궁정에 틀어박혀 있어요.', '궁정을 감싼 서리 봉인 세 개를 부수면 길이 열려요. 서리에 맞으면 발이 느려지니 조심하세요.']; this.after = () => this.advance(10); }
    if (n.id === 'miner' && st.stage === 15) { lines = ['바깥에서 사람이 오다니! 이그니스가 깨어난 뒤로 이 야영지에 갇혀 있었어요.', '협곡의 용암 심장 셋이 용에게 힘을 대고 있어요. 건드리면 수호자가 깨어나니 단단히 준비하세요.', '용암에 빠지면 크게 데여요. 돌다리로 건너거나, 짧은 곳은 굴러서 넘으세요.']; this.after = () => this.advance(16); }
    if (n.id === 'keeper' && st.stage === 21) { lines = ['사람이군요! 별이 꺼진 뒤로 처음 보는 손님이에요. 저는 별지기 노아예요.', '잿빛 왕 벨리안이 빈 옥좌에 돌아왔어요. 별의 등대 셋을 다시 밝히면 옥좌로 가는 길에 빛이 들 거예요.', '등대는 불이 붙을 때까지 곁에서 지켜야 해요. 빛 밖으로 나가면 불씨가 약해진답니다.']; this.after = () => this.advance(22); }
    if (n.id === 'healer') { p.hp = p.maxHp; p.mp = p.maxMp; p.potions = Math.max(p.potions, PLAYER.potions); sfx('heal'); }
    if (n.id === 'elder' && REPORT.includes(st.stage)) this.after = () => { if (st.stage === 24) { this.story(STORY.end3, () => { this.gold(4000, p.pos); this.give(roll(p.lv + 3, 3, 'ring')); this.advance(25); }); return; } if (st.stage === 18) { this.story(STORY.end2, () => { this.gold(2000, p.pos); this.give(roll(p.lv + 3, 3, 'armor')); this.advance(19); }); return; } if (st.stage === 12) { this.story(STORY.end, () => { this.gold(1000, p.pos); this.give(roll(p.lv + 3, 2, 'weapon')); this.advance(13); }); return; } if (st.stage === 7) { this.gold(300, p.pos); this.give(roll(p.lv + 2, 2, 'armor')); } this.advance(st.stage + 1); };
    if (q && !this.after) { const x = st.side[q.id]; if (!x) { lines = [...q.start]; this.after = () => { st.side[q.id] = { n: 0 }; banner(q.title, `${q.text} (0/${q.need})`, 2200); sfx('quest'); }; } else if (x.n >= q.need) { lines = [...q.done]; this.after = () => { x.d = 1; this.reward(q); sfx('level'); }; } else if (n.id !== 'smith') lines = [q.mid]; }
    if (n.id === 'smith' && !this.after) this.after = () => this.openBag('bag', true);
    this.lines = lines; n.actor.play('Interact', { once: true, restart: true }); this.enter('talk'); hud(p, st, p.cds, null); $('#dialog b').textContent = n.name; drawFace($('#face'), this, n); this.lineAt = -1; this.lineAll = lines.length; this.typing = null; this.nextLine();
  },
  // 대사를 한 글자씩 보여 준다. 나오는 중에 누르면 남은 글을 한 번에 보여 준다
  typeLine(t) {
    const [a, b] = $('#dialog p').children, still = matchMedia('(prefers-reduced-motion: reduce)').matches, key = isTouch ? '' : ' (F)', put = (n) => { a.textContent = t.slice(0, n); b.textContent = t.slice(n); }, end = () => { clearInterval(this.typing); this.typing = null; put(t.length); $('#more small').textContent = (this.lines.length ? '계속' : '대화 끝내기') + key; };
    clearInterval(this.typing); this.typeEnd = end; $('#dots').innerHTML = Array.from({ length: this.lineAll }, (_, i) => `<i class="${i <= this.lineAt ? 'on' : ''}"></i>`).join(''); if (still) { end(); return; }
    const t0 = performance.now(); put(0); $('#more small').textContent = '한 번에 보기' + key; this.typing = setInterval(() => { const n = Math.floor((performance.now() - t0) / 28); if (n >= t.length || this.mode !== 'talk') end(); else put(n); }, 28);
  },
  nextLine() { if (this.mode !== 'talk') return; sfx('ui'); if (this.typing) { this.typeEnd(); return; } if (this.lines.length) { this.lineAt++; this.typeLine(this.lines.shift()); return; } this.talkTo.actor.play('Idle'); this.enter('play'); lock(); const f = this.after; this.after = null; f?.(); this.save(); },
  // 목표가 옆 지역에 있으면 고갯길을 따라 안내한다
  goal() { return route(this.player.pos, this.target()); },
  target() {
    const s = this.st.stage; if (this.trial.on) return null; if (this.under) return this.dun.next(); if (this.star) { if (s === 21) return NPC.find((n) => n.id === 'keeper'); if (s === 22) { const L = LAMPS.filter((q, i) => !(this.st.lamps || []).includes(i)); return L.sort((a, b) => dist2(a, this.player.pos) - dist2(b, this.player.pos))[0]; } return s === 23 ? STAR.arena : STAR.exit; } if (this.hot || (this.cold && s === 10)) { if (s === 15) return NPC.find((n) => n.id === 'miner'); if (s === 10 || s === 16) { let b = null, d = 1e9; const V = s === 16; (V ? VENTS : SEALS).forEach((q, i) => { const k = dist2(q, this.player.pos); if (!((V ? this.st.vents : this.st.seals) || []).includes(i) && k < d) { d = k; b = q; } }); return b; } return s === 17 ? FIRE.arena : FIRE.cart; }
    if (this.cold) { if (s === 9) return NPC.find((n) => n.id === 'scout'); return s === 11 ? SNOW.arena : SNOW.cart; }
    if (REPORT.includes(s)) return NPC[0]; if (s === 3) return ARENA; if (s === 8) return SNOW.start; if (s === 14) return FIRE.start; if (s >= 9 && s <= 11) return CART; if (s >= 15 && s <= 17) return FIRE.wagon; if (s >= 20 && s <= 23) return STAR.gate; if (s >= 19) return null; if (s >= 5) return { x: CRYPT.x - 3.6, z: CRYPT.z };
    let b = null, d = 1e9; for (const e of this.enemies) if (!e.dead && !e.boss && e.lv <= this.player.lv + 1) { const k = dist2(e.pos, this.player.pos); if (k < d) { d = k; b = e.pos; } } return b;
  },
  marks() { const m = [], x = this.st.side.herbs; if (this.under) return m; m.push(...explore.marks()); if (x && !x.d && x.n < 5) for (const h of this.herbs) if (!h.got) m.push({ ...h, c: '#7fd6ff' }); return m; },
  sideText() { return SIDE.filter((q) => this.st.side[q.id] && !this.st.side[q.id].d).map((q) => { const n = this.st.side[q.id].n; return n >= q.need ? `${q.title}: 보고하기` : `${q.text} (${n}/${q.need})`; }).slice(0, 3).concat(explore.event ? [explore.text()] : []).join('\n'); },
  step(dt) {
    const p = this.player; this.time += dt; if (this.stop > 0) { this.stop -= dt; dt *= 0.08; } p.update(dt); this.comboT -= dt; if (this.comboT <= 0) this.combo = 0; if (this.mode !== 'play' && this.mode !== 'dead') return;
    if (!this.under) for (const w of WAYPOINTS) if (dist2(w, p.pos) < 6 && !(this.st.wp ||= []).includes(w.id)) { this.st.wp.push(w.id); if (w.id !== 'village') { toast(`빠른 이동 지점 발견: ${w.name}`); sfx('quest'); } this.save(); }
    const s = this.st.stage; for (const g of Object.values(GATES)) g.open = s >= g.stage;
    // 걸어서 지역을 넘으면 이름을 알리고 이야기를 잇는다. 마차·빠른 이동은 따로 알린다
    const zone = this.hot ? 'hot' : this.cold ? 'cold' : this.inField ? 'field' : '', last = (this.lastPos ||= p.pos.clone()), walked = dist2(last, p.pos) < 3; last.copy(p.pos);
    if (zone !== this.area) { const from = this.area; this.area = zone; if (zone === 'cold' && s === 8) { this.advance(9); banner('서리 고개', '권장 레벨 9'); } else if (zone === 'hot' && s === 14) { this.advance(15); banner('잿불 협곡', '권장 레벨 13 · 용암을 밟지 마세요'); } else if (walked && from && zone) banner({ hot: '잿불 협곡', cold: '서리 고개', field: '새벽 들판' }[zone], '', 1700); this.place = null; }
    if (this.vent && !p.dead && dist2(VENTS[this.vent.i], p.pos) > 45) { this.vent = null; this.clearTemp(); toast('수호자들이 다시 잠들었습니다'); }
    if (!this.under && !inTrial(p.pos) && !this.star && !this.fighting()) { const q = PLACES.find((q) => dist2(q, p.pos) < q.r); if (q && q !== this.place) { this.place = q; banner(q.name, '', 1700); } }
    explore.step(dt); guide.update(dt); if (this.slowT > 0) { this.slowT -= dt; dt *= PERFECT.rate; } // 완벽 회피: 주인공만 제 속도로 움직인다
    if (this.under) this.dun.update(dt, this.time, this); this.trial.update(dt, this); if (this.lamp) this.lampTick(dt); if (this.hot) { if (p.state !== 'dodge' && !p.dead && lavaAt(p.pos)) { p.slow = 0.15; if (p.inv <= 0) { p.hurt(p.maxHp * 0.08, p.pos); burst(p.pos.x, p.pos.y + 0.3, p.pos.z, 0xff8a2b, 10); } } if (this.mode === 'play' && this.vent && !this.enemies.some((e) => e.temp && !e.guest && !e.dead)) this.breakVent(); }
    let fresh = 2; for (const e of [...this.enemies]) { const d = dist2(e.pos, p.pos); if (!e.boss) { if (!e.actor) { if (!e.dead && (d < NEAR.now || (d < NEAR.wake && fresh-- > 0))) e.wake(); } else if (d > NEAR.sleep && !e.temp) e.sleep(); } if (d > 150 && !e.active && !e.temp && !(e.dead && (e.boss || !e.actor))) continue; /* 아주 멀면 쉰다. 싸우던 보스의 초기화와 다시 나타날 시간은 멀어도 챙긴다 */ if (!this.enemies.includes(e)) continue; /* 보스 초기화로 이미 제거된 졸개 */ this.status(e, dt); if (!this.enemies.includes(e)) continue; e.update(dt); if (e.dead && !e.boss) { if (e.temp) { if (e.t > 4) { e.dispose(); this.enemies.splice(this.enemies.indexOf(e), 1); } } else if (e.t > (e.def.respawn || RESPAWN) && dist2(e.home, p.pos) > (e.fort >= 0 || e.champ >= 0 ? 70 : 18)) e.spawn(true); } }
    // 서로 겹치지 않게 밀어내기
    const L = this.enemies; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.dead || dist2(a.pos, p.pos) > 30) continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (!b.dead) push(a.pos, b.pos, a.r + b.r, a.boss ? 0 : 0.5, b.boss ? 1 : 0.5); } if (!p.dead && !p.ghost) push(p.pos, a.pos, 0.4 + a.r, a.boss ? 1 : 0.35, a.boss ? 0 : 0.65); }
    for (const s of [...this.shots]) { // 보스 처치 시 목록이 바뀔 수 있어 복사본으로 돈다
      if (!this.shots.includes(s)) continue;
      const m = s.mesh.position; s.life -= dt; if (s.homing) { let q = null, k = 14; for (const e of this.targets()) { const d = dist2(m, e.pos); if (!e.dead && !s.hit.has(e) && d < k) { k = d; q = e; } } if (s.no && s.goal === undefined) { const L = this.targets().filter((e) => dist2(m, e.pos) < 14).sort((a, b) => dist2(m, a.pos) - dist2(m, b.pos)); s.goal = L.length > 1 ? L[s.no % L.length] : null; } if (s.goal && !s.goal.dead && !s.hit.has(s.goal)) q = s.goal; if (q) s.yaw = s.mesh.rotation.y = turnTo(s.yaw, Math.atan2(q.pos.x - m.x, q.pos.z - m.z), (s.homing += 14 * dt) * dt); /* 갈수록 급히 꺾어 표적 둘레를 맴돌지 않게 */ } if (s.turned) { s.yaw = Math.atan2(p.pos.x - m.x, p.pos.z - m.z); if (s.kind === 'wave') s.mesh.rotation.y = s.yaw; } m.x += Math.sin(s.yaw) * s.speed * dt; m.z += Math.cos(s.yaw) * s.speed * dt; const gy = heightAt(m.x, m.z); if (s.kind === 'wave') m.y = gy + 1; else if (s.kind !== 'orb') m.y = damp(m.y, gy + 1.1, 3, dt); let gone = s.life <= 0 || (!s.turned && insideBuilding(m.x, m.y, m.z)); if (s.kind === 'blade') s.mesh.rotation.y += dt * 22;
      if (s.back && (s.turned ? dist2(m, p.pos) < 1 : gone)) { if (s.turned) gone = true; else { gone = false; s.turned = true; s.life = 1.5; s.speed = 19; s.bounce = 0; s.hit.clear(); p.onTurn(s, m); } }
      if (s.friendly) {
        for (const e of this.targets()) if (!e.dead && !s.hit.has(e) && dist2(m, e.pos) < (s.size || 0.55) + e.r) {
          s.hit.add(e); p.proc = !!s.proc; p.damage(e, s.mult * p.overlap(s, e), s.heavy, s.soft, s.M); p.proc = false; p.onShot(s, e);
          if (s.bounce > 0) { s.bounce--; let q = null, k = 6; for (const o of this.targets()) { const d = dist2(m, o.pos); if (!s.hit.has(o) && d < k) { k = d; q = o; } } if (q) { if (s.splash) this.splash(s, m, p); s.yaw = s.mesh.rotation.y = Math.atan2(q.pos.x - m.x, q.pos.z - m.z); s.life = Math.max(s.life, 8 / s.speed); break; } } // 연쇄: 가까운 적에게 방향을 튼다
          if (!s.pierce) { gone = true; break; }
        }
        if (gone && s.splash) this.splash(s, m, p);
        if (Math.random() < 0.5) burst(m.x, m.y - (s.kind === 'wave' ? 0.6 : 0), m.z, { wave: 0x8fdcff, fire: 0xffa53a, bolt: 0xd8e8a8, blade: 0xcfe8ff, lance: 0xbfeaff }[s.kind], 1, { speed: 1, life: 0.3 });
      }
      else if (!p.dead && dist2(m, p.pos) < (s.kind === 'orb' ? 0.75 : 0.6) && p.state !== 'dodge') { p.hurt(s.dmg, m, s.ice); gone = true; }
      if (gone) { s.mesh.removeFromParent(); this.shots = this.shots.filter((q) => q !== s); if (!s.friendly) burst(m.x, m.y, m.z, s.kind === 'fire' ? 0xffa53a : s.ice ? 0xbfeaff : s.kind === 'orb' ? 0xd59cff : 0xcbbd98, 5, { life: 0.3 }); }
    }
    for (let i = this.drops.length - 1; i >= 0; i--) { const d = this.drops[i]; d.t += dt; d.mesh.position.y = d.y + Math.sin(d.t * 3) * 0.12; d.mesh.rotation.y = d.t * 2; if (d.item) { if (dist2(d.mesh.position, p.pos) < 1.5) { if (this.take(d.item)) { d.mesh.removeFromParent(); this.drops.splice(i, 1); this.save(); } else if (d.t > (d.warn || 0)) { d.warn = d.t + 4; toast('가방이 가득 찼습니다. 대장장이에게 장비를 팔 수 있습니다'); } } continue; } if ((dist2(d.mesh.position, p.pos) < 1.4 && p.potions < PLAYER.maxPotions) || d.t > 60) { if (d.t <= 60) { p.potions++; toast('물약을 얻었습니다'); sfx('quest'); } d.mesh.removeFromParent(); this.drops.splice(i, 1); } }
    let near = null; for (const n of this.npcs) { const d = dist2(n, p.pos); n.mark = ''; if (n.id === 'elder') n.mark = REPORT.includes(this.st.stage) ? '!' : ''; else if ((n.id === 'scout' && this.st.stage === 9) || (n.id === 'miner' && this.st.stage === 15) || (n.id === 'keeper' && this.st.stage === 21)) n.mark = '!'; else { const q = this.sideFor(n.id), x = q && this.st.side[q.id]; if (q && !x) n.mark = '!'; else if (x && x.n >= q.need) n.mark = '?'; } if (d < 3 && (!near || d < near.d)) near = { n, d }; n.actor.root.rotation.y = turnTo(n.actor.root.rotation.y, d < 6 ? Math.atan2(p.pos.x - n.x, p.pos.z - n.z) : n.base, 4 * dt); push(p.pos, { x: n.x, z: n.z }, 0.95, 1, 0); }
    let use = null; if (!near) for (const h of this.things) if (dist2(h, p.pos) < h.r && h.ok()) { use = h; break; }
    const hs = this.st.side.herbs, picking = hs && !hs.d && hs.n < 5; for (const h of this.herbs) { h.mesh.visible = !!picking && !h.got; if (h.mesh.visible) { h.mesh.rotation.y = this.time; if (dist2(h, p.pos) < 1.6) { h.got = true; this.sideAdd('herb'); burst(h.x, h.mesh.position.y + 0.8, h.z, 0x8fd8ff, 14, { grav: -1, speed: 2 }); sfx('heal'); this.save(); } } }
    const label = this.mode === 'play' && (near || use) ? (near ? (near.n.id === 'elder' ? '촌장 에단과' : near.n.name + (near.n.id === 'smith' ? '과' : '와')) + ' 대화' : use.label) : ''; if (label !== this.label) { this.label = label; show('#talk', !!label); $('#talk').innerHTML = `${isTouch ? icon(near ? 'talk' : 'hand') : '<kbd>F</kbd>'}<span></span>`; $('#talk span').textContent = label; }
    if (this.fresh !== this.freshOn) { this.freshOn = this.fresh; show('#new-item', !!this.fresh); }
    if (input.pressed.has('talk') && this.mode === 'play') { if (near) this.talk(near.n); else if (use) use.on(); }
    input.pressed.clear();
  },
  follow(dt) { if (this.mode === 'play') autoLook(dt, this.player, this.boss.active && this.boss); const p = this.player.pos, t = this.tgt, o = (this.lastP ||= new THREE.Vector3().copy(p)); if (!t || t.distanceTo(p) > 15) (this.tgt ||= new THREE.Vector3()).copy(p); else if (o.distanceTo(p) > 3) { t.x = damp(t.x, p.x, 16, dt); t.y = damp(t.y, p.y, 10, dt); t.z = damp(t.z, p.z, 16, dt); } else { t.x = chase(t.x, o.x, p.x, 16, dt); t.y = chase(t.y, o.y, p.y, 10, dt); t.z = chase(t.z, o.z, p.z, 16, dt); } o.copy(p); },
  camera(dt) {
    const c = this.cam, p = this.player.pos, fov = (innerWidth < innerHeight ? 70 : 55) + 6 * (this.player.dashK || 0); if (Math.abs(c.fov - fov) > 0.02) { c.fov = fov; c.updateProjectionMatrix(); } // 질주할 때 시야가 살짝 넓어진다
    if (this.mode === 'title' || this.mode === 'cls') { const a = Math.sin(this.time * 0.06) * 0.45; c.position.set(Math.sin(a) * 9 - 2, 3.1, 45 - Math.cos(a) * 9.5); c.lookAt(1, 2.7, 50); if (this.mode === 'cls') { c.position.set(0.8, 2.4, 38.6); c.lookAt(0.2, 0.55, 45); } return 14; }
    const s = Math.sin(input.yaw), k = Math.cos(input.yaw), pt = this.under ? Math.max(input.pitch, 0.54) : input.pitch, cp = Math.cos(pt), sp = Math.sin(pt), want = this.boss.active ? input.dist + 2 : input.dist; this.dist = damp(this.dist || want, want, 4, dt);
    const ty = p.y + 1.75; let d = this.dist; if (!this.under) for (let i = 1; i <= 12; i++) { const q = (this.dist * i) / 12; if (insideBuilding(p.x - s * cp * q, ty + sp * q, p.z - k * cp * q)) { let a = q - this.dist / 12, b = q; for (let n = 0; n < 5; n++) { const m = (a + b) / 2; if (insideBuilding(p.x - s * cp * m, ty + sp * m, p.z - k * cp * m)) b = m; else a = m; } d = Math.max(1.6, a - 0.4); break; } } this.cd = damp(this.cd || d, d, d < this.cd ? 20 : 6, dt); // 벽을 스칠 때 시점이 뚝뚝 끊기지 않게 한다
    const t = this.tgt ||= new THREE.Vector3().copy(p);
    c.position.set(t.x - s * cp * this.cd, t.y + 1.75 + sp * this.cd, t.z - k * cp * this.cd); c.position.y = Math.max(c.position.y, heightAt(c.position.x, c.position.z) + 0.5); this.shakeA = Math.max(0, this.shakeA - dt * 1.6); const q = this.shakeA * 0.35; c.position.x += rand(-q, q); c.position.y += rand(-q, q); c.lookAt(t.x, t.y + 1.75, t.z); return this.cd;
  },
  frame(dt, sub = 1) {
    const live = this.mode === 'play' || this.mode === 'dead'; if (live) { for (let i = 0; i < sub; i++) { this.step(dt); this.follow(dt); updateFx(this.slowT > 0 ? dt * PERFECT.rate : dt); } } else { this.time += dt; this.follow(dt); if (this.mode === 'title' || this.mode === 'cls') this.player.actor.update(dt); }
    if (this.mode !== 'pause') for (const n of this.npcs) if (dist2(n, this.player.pos) < 35) n.actor.update(dt); const cd = this.camera(dt * sub); this.world.update(this.time, dt * sub, this.player.pos, cd, this.cam); this.dun.draw(dt * sub, this.time, this.player.pos); this.trial.draw(this.time, inTrial(this.player.pos)); for (const t of this.things) if (t.field !== undefined) t.mesh.userData.open(!t.ok());
    // 화면 밖 캐릭터는 그리지 않고, 먼 캐릭터는 그림자를 생략한다(가까운 것은 그림자가 화면에 걸칠 수 있어 남긴다)
    const far = this.under ? 62 : Math.abs(this.player.pos.x) > 160 ? 108 : 320; if (this.cam.far !== far) { this.cam.far = far; this.cam.updateProjectionMatrix(); } // 안개에 완전히 가려지는 거리부터는 그리지 않는다
    this.cam.updateMatrixWorld(); this.fr ||= new THREE.Frustum(); this.fr.setFromProjectionMatrix(this.m4 = (this.m4 || new THREE.Matrix4()).multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse));
    const eye = this.mode === 'title' || this.mode === 'cls' ? { x: 0, z: 45 } : this.player.pos, sp = (this.sph ||= new THREE.Sphere()), see = (a, far, k) => { const q = a.root.position, d = dist2(q, eye); a.shadow(d < 24); if (d > far) return false; if (d < 9) return true; sp.center.set(q.x, q.y + 1.5 * k, q.z); sp.radius = 3.2 * k; return this.fr.intersectsSphere(sp); };
    for (const e of this.enemies) if (!e.dead && e.actor) e.actor.root.visible = !e.hide && see(e.actor, 75, e.def.scale); for (const n of this.npcs) n.actor.root.visible = see(n.actor, 90, 1);
    if (isTouch) this.tick = (this.tick || 0) + 1;
    for (const s of this.seals) { s.m.visible = !(this.st.seals || []).includes(s.i); s.m.rotation.y = this.time * 0.6; } for (const s of this.hearts) { s.m.visible = !(this.st.vents || []).includes(s.i); s.m.scale.setScalar(1 + Math.sin(this.time * 4) * 0.06); s.m.rotation.y = this.time * 0.5; }
    this.world.gate.visible = this.st.stage >= 20; for (const q of this.lamps) { const lit = (this.st.lamps || []).includes(q.i), on = this.lamp?.i === q.i, k = on ? this.lamp.t / LAMP.time : 0; q.beam.visible = lit; q.rim.visible = q.fill.visible = on; if (on) q.fill.scale.setScalar(Math.max(0.01, k)); q.m.material.emissiveIntensity = lit ? 1.3 : on ? 0.2 + k * 0.9 : 0.05; q.m.rotation.y = this.time * (lit || on ? 1.2 : 0.2); }
    explore.draw(dt * sub); if (live) { const c = explore.canRide(); if (c !== this.rideOn) { this.rideOn = c; show('[data-a=ride]', c); } }
    skillIcons(this.player); music.want = this.mode === 'story' ? 'crypt' : this.boss.active || explore.foe() || (this.trial.on && this.trial.wave % 5 === 0 && this.trial.wave) ? 'boss' : this.under || this.trial.on ? 'crypt' : this.star ? 'star' : this.hot ? 'fire' : this.cold ? 'snow' : this.mode === 'title' || this.mode === 'cls' || Math.hypot(this.player.pos.x, this.player.pos.z - 50) < 24 ? 'village' : 'field';
    this.fadeBoss(dt * sub); view.copy(this.cam.quaternion); const cb = this.combo >= 3 ? this.combo : 0; if (cb !== this.comboOn) { this.comboOn = cb; $('#combo').classList.toggle('on', !!cb); if (cb) $('#combo b').textContent = cb; } const sl = this.slowT > 0; if (sl !== this.slowOn) { this.slowOn = sl; $('#view').style.filter = sl ? 'saturate(.55) brightness(1.08)' : ''; }
    if (live) { hud(this.player, this.st, this.player.cds, this.boss.active ? this.boss : explore.foe(), this.trial.on || this.lamp ? '' : this.sideText(), this.trial.on ? this.trial : this.lamp ? { title: () => '꺼진 등대', text: () => `불빛 ${Math.floor((this.lamp.t / LAMP.time) * 100)}%${this.lamp.in ? '' : ' · 원 안으로 돌아가세요'}` } : null); if (!isTouch || this.tick % 3 === 0) minimap(this.player.pos, input.yaw, this.enemies, this.npcs, this.goal(), this.dun, this.marks(), this.found()); } if (this.hurtFx > 0) { this.hurtFx = Math.max(0, this.hurtFx - dt * 2.4); $('#hurt').style.opacity = this.hurtFx * 0.45; }
    this.cam.updateMatrixWorld(); if (this.mode === 'title' || this.mode === 'cls') overlay(this.cam, dt, [], [], this.player.pos, this.player); else overlay(this.cam, dt, this.enemies, this.npcs, this.player.pos, this.player); this.post.render(this.scene, this.cam);
  },
  // 보스가 카메라와 주인공 사이를 막으면 반투명하게 만든다
  fadeBoss(dt) {
    const b = this.boss, c = this.cam.position, p = this.player.pos, dx = p.x - c.x, dz = p.z - c.z, l = dx * dx + dz * dz || 1, k = ((b.pos.x - c.x) * dx + (b.pos.z - c.z) * dz) / l;
    const off = Math.hypot(c.x + dx * k - b.pos.x, c.z + dz * k - b.pos.z), block = k > -0.3 && k < 0.95 && off < 2.4 && c.y < b.pos.y + 7; this.bo = damp(this.bo ?? 1, block ? 0.22 : 1, 10, dt);
    for (const m of b.actor.mats) { const tr = this.bo < 0.97; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = tr ? this.bo : 1; }
  },
  // 브라우저가 알려 주는 시각은 조금씩 어긋난다. 화면 갱신 간격의 배수로 맞춰 움직임을 고르게 한다
  pace(raw) {
    if (raw <= 0) return raw; const h = (this.hist ||= []); h.push(raw); if (h.length > 15) h.shift(); const m = [...h].sort((a, b) => a - b)[h.length >> 1], n = Math.round(raw / m);
    if (h.length < 8 || raw >= 0.1 || n < 1 || n > 3 || Math.abs(raw - n * m) > m * 0.3) { this.drift = 0; return raw; }
    const fix = Math.max(-0.02 * m, Math.min(0.02 * m, (this.drift || 0) * 0.1)), out = n * m + fix; this.drift = (this.drift || 0) + raw - out; return out;
  },
  lower() { if (opt.q !== 'auto' || this.tier >= STEPS.length) return; const s = STEPS[this.tier++]; if (s.post === 0) this.post.on = false; if (s.pr && s.pr < this.pr) { this.pr = s.pr; this.resize(); } if (s.detail) this.world.detail(s.detail); if (s.haze) this.world.haze(s.haze); this.calm = 1; },
  loop(t) {
    requestAnimationFrame((n) => this.loop(n)); if (this.manual) return; const gap = (t - this.prev) / 1000, real = this.pace(Math.min(0.1, gap)); this.prev = t; if (real <= 0) return; const n = Math.max(1, Math.ceil(real / 0.034)); this.frame(real / n, n);
    // 느린 기기에서는 해상도를 자동으로 낮춘다
    if (this.mode !== 'play') return; if (real >= 0.1) { if (this.calm > 0) { this.calm -= gap; return; } if ((this.lag = (this.lag || 0) + (gap > 0.5 ? 3 : 1)) >= 6) { this.lag = 0; this.lower(); } return; } this.lag = 0; /* 한두 번의 끊김은 넘기고, 초당 10장도 못 그리는 상태가 이어지면 바로 낮춘다 */ const z = this.under ? 1 : this.star ? 4 : this.hot ? 2 : this.cold ? 3 : 0; if (z !== this.zone) { this.zone = z; this.calm = 4; } if (this.calm > 0) { this.calm -= real; this.acc = this.cnt = 0; return; } // 지역에 막 들어간 순간의 끊김은 재지 않는다
    this.acc = (this.acc || 0) + real; this.cnt = (this.cnt || 0) + 1; if (this.acc > 3) { const f = this.cnt / this.acc; if (f < 40) this.lower(); this.acc = this.cnt = 0; }
  },
};
// 느릴 때 차례로 적용하는 단계: 눈에 덜 띄는 것부터 줄인다
const STEPS = [{ post: 0 }, { pr: 1.25 }, { detail: 1 }, { pr: 1 }, { haze: 0.75 }, { detail: 2 }, { pr: 0.8 }];
// 몬스터 모델은 가까이 갔을 때만 만든다(거리 m). now 안쪽은 바로, wake 안쪽은 한 번에 둘씩, sleep 밖은 거둬들인다
const NEAR = { now: 45, wake: 82, sleep: 100 };
function push(a, b, r, ka, kb) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= r || d < 1e-4) return; const m = (r - d) / d; a.x -= dx * m * ka; a.z -= dz * m * ka; b.x += dx * m * kb; b.z += dz * m * kb; }
G.input = input; G.music = music; G.frameless = (dt) => { if (G.mode === 'play' || G.mode === 'dead') { G.step(dt); updateFx(G.slowT > 0 ? dt * PERFECT.rate : dt); } };
G.collide = collide; G.SNOW = SNOW; G.FIRE = FIRE; G.STAR = STAR; G.data = { FORTS, TREASURES, CHAMPS }; window.__rpg = G; // 자동 테스트용(tools/smoke-test.mjs)
G.init();
