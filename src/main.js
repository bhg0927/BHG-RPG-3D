import * as THREE from 'three';
import { loadCharacters, makeHuman } from './characters.js';
import { buildWorld, heightAt, insideBuilding } from './world.js';
import { Player } from './player.js';
import { Enemy, Boss, projectile } from './enemy.js';
import { CAMPS, RESPAWN, ARENA, STAGES, TALK, PLAYER, SKILLS } from './data.js';
import { input, clearInput, lock, unlock as unlockPointer, isTouch } from './input.js';
import { initFx, updateFx, burst, pillar, ring, clearFx } from './fx.js';
import { $, show, hud, overlay, minimap, banner, toast, resizeUi, clearNumbers } from './ui.js';
import { audio, sfx, unlock as unlockAudio } from './audio.js';
import { dist2, damp, rand, turnTo } from './util.js';

const KEY = 'bhg-rpg-3d-save', NPC = [
  { id: 'elder', name: '촌장 에단', x: 2.6, z: 47.6, look: { cloth: 0x6b5a86, cloth2: 0x54466c, dress: true, beard: true, hair: 0xe6e4de } },
  { id: 'healer', name: '치유사 리나', x: -3.4, z: 48.6, look: { cloth: 0xf0ead9, cloth2: 0x7fa98a, dress: true, hood: 0x7fa98a, skin: 0xf6cfb0 } },
  { id: 'guard', name: '경비병 토르', x: 4.6, z: 32.5, look: { cloth: 0x7a4a38, cloth2: 0x55382c, armor: true, hair: 0x2f2724, skin: 0xd9a37c } },
];
document.body.classList.toggle('t', isTouch);

const G = {
  mode: 'load', time: 0, enemies: [], shots: [], drops: [], npcs: [], st: { stage: 0, kills: 0 }, shakeA: 0, stop: 0, hurtFx: 0, camPos: new THREE.Vector3(),
  async init() {
    let r; try { r = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: !isTouch, powerPreference: 'high-performance' }); } catch { $('.sub').textContent = '이 브라우저에서 WebGL을 사용할 수 없습니다. 하드웨어 가속을 켜 주세요.'; return; }
    this.r = r; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; this.pr = Math.min(devicePixelRatio, isTouch ? 1.5 : 2);
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(55, 1, 0.1, 320); this.resize(); addEventListener('resize', () => this.resize());
    await loadCharacters((k) => { $('#load i').style.transform = `scaleX(${k * 0.8})`; }); await new Promise((f) => setTimeout(f, 20));
    this.world = buildWorld(this.scene, isTouch); initFx(this.scene); this.player = new Player(this);
    for (const n of NPC) { const a = makeHuman(n.look); a.root.position.set(n.x, heightAt(n.x, n.z), n.z); a.play('Idle'); a.root.rotation.y = n.id === 'guard' ? Math.PI : Math.atan2(-n.x, 45 - n.z); this.scene.add(a.root); this.npcs.push({ ...n, y: a.root.position.y, actor: a, base: a.root.rotation.y }); }
    this.spawnAll(); this.bind(); this.title(); $('#load').remove(); requestAnimationFrame((t) => { this.prev = t; this.loop(t); });
  },
  resize() { this.r.setPixelRatio(this.pr); this.r.setSize(innerWidth, innerHeight, false); this.cam.aspect = innerWidth / innerHeight; this.cam.fov = innerWidth < innerHeight ? 70 : 55; this.cam.updateProjectionMatrix(); resizeUi(); },
  spawnAll() { this.enemies.forEach((e) => e.dispose()); this.enemies = []; for (const c of CAMPS) c.mobs.forEach((k, i) => this.enemies.push(new Enemy(this, k, c.lv, { x: c.x + Math.sin(i * 2.1) * 2.6, z: c.z + Math.cos(i * 2.1) * 2.6 }))); this.boss = new Boss(this); this.enemies.push(this.boss); },
  bind() {
    $('#new').onclick = () => { if (this.read() && !this.sure) { this.sure = true; $('#new').textContent = '기존 저장을 지우고 시작'; return; } this.st = { stage: 0, kills: 0 }; this.player.load({}); this.begin(); this.save(); banner('새벽 마을', '촌장 에단과 이야기해 보세요'); };
    $('#cont').onclick = () => { const s = this.read() || {}; this.st = { stage: Math.min(s.stage || 0, STAGES.length - 1), kills: s.kills || 0 }; this.player.load(s); this.begin(); banner('새벽 마을', '다시 돌아오셨군요'); };
    $('#menuBtn').onclick = () => this.pause(); $('#resume').onclick = () => { this.enter('play'); lock(); }; $('#quit').onclick = () => { this.save(); this.title(); };
    $('#snd').onclick = () => { audio.on = !audio.on; $('#snd').textContent = audio.on ? '소리 켜짐' : '소리 꺼짐'; sfx('ui'); };
    $('#revive').onclick = () => { this.player.exp = Math.floor(this.player.exp * 0.8); this.player.potions = Math.max(this.player.potions, PLAYER.potions); this.player.home(); this.cleanup(); this.enter('play'); lock(); this.save(); };
    $('#dialog').onclick = () => this.nextLine(); $('#talk').onclick = () => input.pressed.add('talk'); addEventListener('keydown', (e) => { if (this.mode === 'talk' && !e.repeat && ['KeyF', 'Space', 'Enter'].includes(e.code)) { e.preventDefault(); this.nextLine(); } });
    addEventListener('pointerdown', unlockAudio); addEventListener('keydown', unlockAudio); input.onPause = () => this.pause();
    document.addEventListener('visibilitychange', () => { if (document.hidden) { if (this.mode === 'play') { this.save(); this.pause(); } } });
  },
  read() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } },
  save() { if (this.mode === 'title') return; const p = this.player; try { localStorage.setItem(KEY, JSON.stringify({ v: 1, lv: p.lv, exp: p.exp, potions: p.potions, ...this.st })); } catch { if (!this.warned) { this.warned = true; toast('이 환경에서는 저장되지 않습니다'); } } },
  enter(m) { this.mode = m; input.enabled = m === 'play'; clearInput(); show('#hud', m === 'play' || m === 'dead'); show('#pause', m === 'pause'); show('#title', m === 'title'); show('#dialog', m === 'talk'); if (m !== 'dead') show('#dead', false); if (m !== 'play') unlockPointer(); },
  title() { this.enter('title'); this.sure = false; const s = this.read(); show('#menu', true); show('#cont', !!s); $('#new').textContent = '새로 시작'; if (s) $('#cont').textContent = `이어하기 (레벨 ${s.lv})`; },
  begin() { this.cleanup(); this.spawnAll(); this.enter('play'); lock(); this.camPos.set(0, 6, 56); },
  pause() { if (this.mode === 'play') { this.enter('pause'); } },
  cleanup() { this.shots.forEach((s) => s.mesh.removeFromParent()); this.shots = []; this.drops.forEach((s) => s.mesh.removeFromParent()); this.drops = []; clearFx(); clearNumbers(); this.clearBossMinions(); if (!this.boss.dead) { this.boss.resetPhaseLook(); this.boss.reset(); } },
  targets() { return this.enemies.filter((e) => !e.dead && (!e.boss || e.active)); },
  shake(a) { this.shakeA = Math.max(this.shakeA, a); }, hitStop(t) { this.stop = Math.max(this.stop, t); },
  alert(e) { for (const o of this.enemies) if (o !== e && !o.boss && o.state === 'idle' && dist2(o.pos, e.pos) < 7) o.set('chase'); },
  shoot(o) { o.mesh = projectile(o); this.scene.add(o.mesh); this.shots.push(o); },
  summon(list) { list.forEach((k, i) => { const a = i * 2.2 + 0.6, h = { x: ARENA.x + Math.sin(a) * 8, z: ARENA.z + Math.cos(a) * 8 }; pillar(h.x, h.z, 0xb060ff); const e = new Enemy(this, k, 3, h); e.summoned = true; e.exp = 6; e.spawn(true); this.enemies.push(e); }); },
  clearBossMinions() { this.enemies = this.enemies.filter((e) => { if (e.summoned) e.dispose(); return !e.summoned; }); },
  killed(e) { this.player.gain(e.exp); if (this.st.stage === 1) { this.st.kills++; if (this.st.kills >= STAGES[1].kills) this.advance(2); } this.checkLevel(); if (Math.random() < 0.2 && !e.summoned) this.drop(e.pos); this.save(); },
  checkLevel() { if (this.st.stage === 2 && this.player.lv >= STAGES[2].level) this.advance(3); },
  advance(n) { this.st.stage = n; sfx('quest'); setTimeout(() => { if (this.mode === 'play') banner(STAGES[n].title, STAGES[n].text); }, 1400); this.checkLevel(); this.save(); },
  bossKilled(b) { this.clearBossMinions(); this.shots = this.shots.filter((s) => { if (!s.friendly) s.mesh.removeFromParent(); return s.friendly; }); clearFx(); this.shake(1); sfx('boom'); this.stop = 0.25; burst(b.pos.x, 2.5, b.pos.z, 0xd09cff, 90, { speed: 11, size: 0.22, life: 1.3 }); ring(b.pos.x, b.pos.z, 16, 0xffd977, 1.2); b.resetPhaseLook(); this.player.gain(b.exp); this.st.stage = 4; banner('재의 군주를 쓰러뜨렸다', '마을로 돌아가 촌장에게 알리세요', 5000); this.save(); },
  drop(p) { const m = new THREE.Group(), a = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), new THREE.MeshStandardMaterial({ color: 0xe0453a, emissive: 0x901010, roughness: 0.2 })), b = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 8), new THREE.MeshStandardMaterial({ color: 0xe9e1cc })); b.position.y = 0.24; m.add(a, b); m.position.copy(p); m.position.y += 0.6; this.scene.add(m); this.drops.push({ mesh: m, y: m.position.y, t: 0 }); },
  died() { sfx('bone'); this.enter('dead'); setTimeout(() => { if (this.mode === 'dead') show('#dead', true); }, 1300); },
  talk(n) { this.talkTo = n; const list = TALK[n.id]; this.lines = [...list[n.id === 'elder' ? this.st.stage : 0]]; const p = this.player; if (n.id === 'healer') { p.hp = p.maxHp; p.mp = p.maxMp; p.potions = Math.max(p.potions, PLAYER.potions); sfx('heal'); } n.actor.play('Interact', { once: true, restart: true }); this.enter('talk'); hud(p, this.st, p.cds, null); $('#dialog b').textContent = n.name; this.nextLine(); },
  nextLine() { if (this.mode !== 'talk') return; sfx('ui'); if (this.lines.length) { $('#dialog p').textContent = this.lines.shift(); return; } this.talkTo.actor.play('Idle'); this.enter('play'); lock(); if (this.talkTo.id === 'elder' && this.st.stage === 0) this.advance(1); this.save(); },
  goal() { const s = this.st.stage; if (s === 0 || s === 4) return NPC[0]; if (s === 3) return ARENA; let b = null, d = 1e9; for (const e of this.enemies) if (!e.dead && !e.boss && e.lv <= this.player.lv + 1) { const k = dist2(e.pos, this.player.pos); if (k < d) { d = k; b = e.pos; } } return b; },
  step(dt) {
    const p = this.player; this.time += dt; if (this.stop > 0) { this.stop -= dt; dt *= 0.08; } p.update(dt); if (this.mode !== 'play' && this.mode !== 'dead') return;
    for (const e of [...this.enemies]) { if (!this.enemies.includes(e)) continue; /* 보스 초기화로 이미 제거된 졸개 */ e.update(dt); if (e.dead && !e.boss) { if (e.summoned) { if (e.t > 4) { e.dispose(); this.enemies.splice(this.enemies.indexOf(e), 1); } } else if (e.t > RESPAWN && dist2(e.home, p.pos) > 18) e.spawn(true); } }
    // 서로 겹치지 않게 밀어내기
    const L = this.enemies; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.dead || dist2(a.pos, p.pos) > 30) continue; for (let j = i + 1; j < L.length; j++) { const b = L[j]; if (!b.dead) push(a.pos, b.pos, a.r + b.r, a.boss ? 0 : 0.5, b.boss ? 1 : 0.5); } if (!p.dead && p.state !== 'dodge') push(p.pos, a.pos, 0.4 + a.r, a.boss ? 1 : 0.35, a.boss ? 0 : 0.65); }
    for (let i = this.shots.length - 1; i >= 0; i--) {
      const s = this.shots[i], m = s.mesh.position; s.life -= dt; m.x += Math.sin(s.yaw) * s.speed * dt; m.z += Math.cos(s.yaw) * s.speed * dt; const gy = heightAt(m.x, m.z); if (s.kind === 'wave') m.y = gy + 1; else if (s.kind === 'arrow') m.y = damp(m.y, gy + 1.1, 3, dt); let gone = s.life <= 0 || insideBuilding(m.x, m.y, m.z);
      if (s.friendly) { for (const e of this.targets()) if (!s.hit.has(e) && dist2(m, e.pos) < 1.7 + e.r) { s.hit.add(e); p.damage(e, SKILLS.wave.mult, true); } if (Math.random() < 0.6) burst(m.x, m.y - 0.6, m.z, 0x8fdcff, 1, { speed: 1, life: 0.3 }); }
      else if (!p.dead && dist2(m, p.pos) < (s.kind === 'orb' ? 0.75 : 0.6) && p.state !== 'dodge') { p.hurt(s.dmg, m); gone = true; }
      if (gone) { s.mesh.removeFromParent(); this.shots.splice(i, 1); if (!s.friendly) burst(m.x, m.y, m.z, s.kind === 'orb' ? 0xd59cff : 0xcbbd98, 5, { life: 0.3 }); }
    }
    for (let i = this.drops.length - 1; i >= 0; i--) { const d = this.drops[i]; d.t += dt; d.mesh.position.y = d.y + Math.sin(d.t * 3) * 0.12; d.mesh.rotation.y = d.t * 2; if ((dist2(d.mesh.position, p.pos) < 1.4 && p.potions < PLAYER.maxPotions) || d.t > 60) { if (d.t <= 60) { p.potions++; toast('물약을 얻었습니다'); sfx('quest'); } d.mesh.removeFromParent(); this.drops.splice(i, 1); } }
    let near = null; for (const n of this.npcs) { const d = dist2(n, p.pos); n.mark = n.id === 'elder' && (this.st.stage === 0 || this.st.stage === 4); if (d < 3 && (!near || d < near.d)) near = { n, d }; n.actor.root.rotation.y = turnTo(n.actor.root.rotation.y, d < 6 ? Math.atan2(p.pos.x - n.x, p.pos.z - n.z) : n.base, 4 * dt); push(p.pos, { x: n.x, z: n.z }, 0.95, 1, 0); }
    const label = near && this.mode === 'play' ? near.n.name + '와 대화' + (isTouch ? '' : ' (F)') : ''; if (label !== this.label) { this.label = label; show('#talk', !!label); $('#talk').textContent = label.replace('에단와', '에단과'); } if (near && input.pressed.has('talk') && this.mode === 'play') this.talk(near.n);
    input.pressed.clear();
  },
  camera(dt) {
    const c = this.cam, p = this.player.pos;
    if (this.mode === 'title') { const a = Math.sin(this.time * 0.06) * 0.45; c.position.set(Math.sin(a) * 9 - 2, 3.1, 45 - Math.cos(a) * 9.5); c.lookAt(1, 2.7, 50); return 14; }
    const s = Math.sin(input.yaw), k = Math.cos(input.yaw), cp = Math.cos(input.pitch), sp = Math.sin(input.pitch), want = this.boss.active ? input.dist + 2.5 : input.dist; this.dist = damp(this.dist || want, want, 4, dt);
    const ty = p.y + 1.75; let d = this.dist; for (let i = 1; i <= 12; i++) { const q = (this.dist * i) / 12; if (insideBuilding(p.x - s * cp * q, ty + sp * q, p.z - k * cp * q)) { d = Math.max(1.6, q - 0.8); break; } } this.cd = d < (this.cd || d) ? d : damp(this.cd || d, d, 6, dt);
    const t = this.tgt ||= new THREE.Vector3().copy(p); if (t.distanceTo(p) > 15) t.copy(p); t.x = damp(t.x, p.x, 16, dt); t.y = damp(t.y, p.y, 10, dt); t.z = damp(t.z, p.z, 16, dt);
    c.position.set(t.x - s * cp * this.cd, t.y + 1.75 + sp * this.cd, t.z - k * cp * this.cd); c.position.y = Math.max(c.position.y, heightAt(c.position.x, c.position.z) + 0.5); this.shakeA = Math.max(0, this.shakeA - dt * 1.6); const q = this.shakeA * 0.35; c.position.x += rand(-q, q); c.position.y += rand(-q, q); c.lookAt(t.x, t.y + 1.75, t.z); return this.cd;
  },
  frame(dt, sub = 1) {
    const live = this.mode === 'play' || this.mode === 'dead'; if (live) { for (let i = 0; i < sub; i++) { this.step(dt); updateFx(dt); } } else { this.time += dt; if (this.mode === 'title') this.player.actor.update(dt); }
    if (this.mode !== 'pause') for (const n of this.npcs) if (dist2(n, this.player.pos) < 35) n.actor.update(dt); const cd = this.camera(dt * sub); this.world.update(this.time, dt * sub, this.player.pos, cd);
    const ds = (e) => dist2(e.pos, this.player.pos) < 75; for (const e of this.enemies) if (!e.dead) e.actor.root.visible = ds(e);
    this.fadeBoss(dt * sub);
    if (live) { hud(this.player, this.st, this.player.cds, this.boss.active ? this.boss : null); minimap(this.player.pos, input.yaw, this.enemies, this.npcs, this.goal()); } if (this.hurtFx > 0) { this.hurtFx = Math.max(0, this.hurtFx - dt * 2.4); $('#hurt').style.opacity = this.hurtFx * 0.45; }
    this.cam.updateMatrixWorld(); if (this.mode === 'title') overlay(this.cam, dt, [], [], this.player.pos, this.player); else overlay(this.cam, dt, this.enemies, this.npcs, this.player.pos, this.player); this.r.render(this.scene, this.cam);
  },
  // 보스가 카메라와 주인공 사이를 막으면 반투명하게 만든다
  fadeBoss(dt) {
    const b = this.boss, c = this.cam.position, p = this.player.pos, dx = p.x - c.x, dz = p.z - c.z, l = dx * dx + dz * dz || 1, k = ((b.pos.x - c.x) * dx + (b.pos.z - c.z) * dz) / l;
    const off = Math.hypot(c.x + dx * k - b.pos.x, c.z + dz * k - b.pos.z), block = k > -0.3 && k < 0.95 && off < 2.4 && c.y < b.pos.y + 7; this.bo = damp(this.bo ?? 1, block ? 0.22 : 1, 10, dt);
    for (const m of b.actor.mats) { const tr = this.bo < 0.97; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = tr ? this.bo : 1; }
  },
  loop(t) {
    requestAnimationFrame((n) => this.loop(n)); if (this.manual) return; const real = Math.min(0.1, (t - this.prev) / 1000); this.prev = t; if (real <= 0) return; const n = Math.max(1, Math.ceil(real / 0.034)); this.frame(real / n, n);
    // 느린 기기에서는 해상도를 자동으로 낮춘다
    this.acc = (this.acc || 0) + real; this.cnt = (this.cnt || 0) + 1; if (this.acc > 3) { const f = this.cnt / this.acc; if (f < 38 && this.pr > 0.8) { this.pr = Math.max(0.8, this.pr * 0.8); this.resize(); } this.acc = this.cnt = 0; }
  },
};
function push(a, b, r, ka, kb) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d >= r || d < 1e-4) return; const m = (r - d) / d; a.x -= dx * m * ka; a.z -= dz * m * ka; b.x += dx * m * kb; b.z += dz * m * kb; }
G.input = input; G.frameless = (dt) => { if (G.mode === 'play' || G.mode === 'dead') { G.step(dt); updateFx(dt); } };
window.__rpg = G; // 자동 테스트용(tools/smoke-test.mjs)
G.init();
