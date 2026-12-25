import * as THREE from 'three';
import { makeSkeleton, makeArrow } from './characters.js';
import { WildActor, WILD, BUSY, dropMark } from './wilds.js';
import { PACK, ENEMIES, BOSS, GUARDIAN, QUEEN, DRAKE, KING, FIRE, STAR, SNOW, ARENA, VILLAGE } from './data.js';
import { collide, heightAt } from './world.js';
import { dist2, turnTo, rand, clamp } from './util.js';
import { hue, puff, burst, telegraph, telegraphLine, telegraphRing, ring, pillar } from './fx.js';
import { CRYPT_ARENA } from './dungeon.js';
import { sfx } from './audio.js';
import { banner } from './ui.js';

// 모닥불이 있는 마을과 야영지에는 적이 들어오지 않는다
export const safeZone = (p) => Math.hypot(p.x - VILLAGE.x, p.z - VILLAGE.z) < 18 || [SNOW, FIRE, STAR].some((s) => Math.hypot(p.x - s.camp.x, p.z - s.camp.z) < 11);

// 멀어진 몬스터의 모델은 여기 모아 두었다가 같은 종류가 나타날 때 다시 쓴다
const pool = new Map(), KEEP = 14;

export class Enemy {
  // skin: true = 서리, 'fire' = 잿불, 'star' = 별빛. lazy: 모델 없이 자리만 잡아 두고 주인공이 다가오면 wake() 로 만든다
  constructor(g, kind, lv, home, skin = false, lazy = false, o = {}) {
    const frost = skin === true, hot = (this.hot = skin === 'fire'); this.frost = frost; this.star = skin === 'star'; this.g = g; this.kind = kind; this.lv = lv; this.home = home; this.W = WILD[kind]; this.def = this.W ? ENEMIES[kind] : frost && kind !== 'spirit' ? { ...ENEMIES[kind], name: '서리 ' + ENEMIES[kind].name.split(' ').pop() } : hot ? { ...ENEMIES[kind], name: kind === 'spirit' ? '불꽃 정령' : '잿불 ' + ENEMIES[kind].name.split(' ').pop() } : skin === 'star' ? { ...ENEMIES[kind], name: '별빛 ' + ENEMIES[kind].name.split(' ').pop() } : ENEMIES[kind]; if (o.def) this.def = { ...this.def, ...o.def }; this.fort = o.fort ?? -1; this.champ = o.champ ?? -1; this.flee = !!o.flee; this.tint = o.tint; this.r = this.def.r || 0.55 * this.def.scale;
    this.maxHp = Math.round(this.def.hp * (1 + 0.24 * (lv - 1))); this.atk = this.def.atk * (1 + 0.15 * (lv - 1)); this.exp = Math.round(this.def.exp * (1 + 0.18 * (lv - 1)));
    this.maxHp = o.hp || Math.round(this.maxHp * (o.k || 1)); this.atk = o.atk || this.atk; if (o.hit) this.atk *= o.hit; this.pack = !!o.pack; this.exp = o.exp || Math.round(this.exp * (o.k || 1)); this.look = kind + skin + (o.tint || ''); this.actor = null; this.pos = new THREE.Vector3(); if (!lazy) this.wake(); this.spawn(false);
  }
  wake() {
    const { frost, hot, kind } = this, A = (this.actor = pool.get(this.look)?.pop() || (this.W ? new WildActor(kind) : makeSkeleton(kind, frost ? 0xffffff : hot ? 0xffa030 : this.star ? 0xffe08a : 0x66ccff, frost ? 0x9fd0ff : hot ? 0xff9468 : this.star ? 0xa89cf0 : this.tint || 0)));
    A.root.scale.setScalar(this.def.scale); A.root.position.copy(this.pos); this.pos = A.root.position; A.root.rotation.y = this.yaw || 0; A.root.visible = true; if (A.k !== undefined) A.k = 1; if (A.sink !== undefined) A.sink = 0; if (A.fd !== undefined) A.fd = 1; A.play('Idle', { fade: 0 }); this.g.scene.add(A.root);
  }
  // 모델을 거둬들인다. 살아 있으면 제자리로 돌아가 쉬는 것으로 친다
  sleep() {
    const A = this.actor, L = pool.get(this.look) || []; dropMark(this); this.burnT = this.chill = this.shock = 0; /* 모델 없이 화상 피해를 받지 않게 */ this.pos = this.pos.clone(); this.actor = null; A.root.removeFromParent(); pool.set(this.look, L); if (L.length < KEEP) L.push(A); else A.dispose();
    if (!this.dead) { this.pos.set(this.home.x, heightAt(this.home.x, this.home.z), this.home.z); this.hp = this.maxHp; this.kx = this.kz = this.punch = 0; this.set('idle'); }
  }
  spawn(rise) { this.blown = false; this.burnT = this.chill = this.shock = 0; if (this.W) dropMark(this); const a = rand(6.28), d = rand(0.6, 2.6); this.pos.set(this.home.x + Math.sin(a) * d, 0, this.home.z + Math.cos(a) * d); this.pos.y = heightAt(this.pos.x, this.pos.z); this.yaw = rand(6.28); this.hp = this.maxHp; this.dead = false; this.cool = 0.8; this.kx = this.kz = 0; if (rise && !this.actor && dist2(this.pos, this.g.player.pos) < 80) this.wake(); this.set(rise && this.actor ? 'rise' : 'idle'); if (!this.actor) return; this.actor.root.visible = true; if (rise) this.actor.play('Skeletons_Awaken_Floor', { once: true, restart: true, fade: 0 }); }
  set(s) { this.state = s; this.t = 0; }
  // 얼음 갑옷처럼 방향·상태에 따라 달라지는 피해 배율
  guard(from) { return this.W?.guard?.(this, from) ?? 1; }
  die() { this.dead = true; this.set('dead'); this.actor.play('Death_C_Skeletons', { once: true, speed: 1.5 }); if (this.W) { dropMark(this); this.W.death?.(this); } this.g.killed(this); }
  // soft: 주력 스킬처럼 자주 맞는 공격. 준비 중인 공격을 끊지 않고 0.8초에 한 번만 경직을 준다(2 = 경직 없음, 3 = 화상처럼 밀리지도 번쩍이지도 않음)
  hurt(dmg, from, heavy, soft) {
    if (this.dead) return; this.hp -= dmg; if (soft !== 3) this.punch = heavy ? 1 : soft === 2 ? 0.25 : 0.6; if (!soft || (soft !== 3 && this.state !== 'windup' && !BUSY.includes(this.state))) this.actor.hitFlash(0x8c8478, soft === 2 ? 0.04 : 0.08); /* 붉은 공격 예고를 가리지 않게 */ const a = Math.atan2(this.pos.x - from.x, this.pos.z - from.z), k = (heavy ? 8 : soft === 3 ? 0 : soft === 2 ? 1 : 4) / this.def.scale; if (k) { this.kx = Math.sin(a) * k; this.kz = Math.cos(a) * k; }
    if (this.hp <= 0) { sfx(this.def.blood ? 'squish' : 'bone'); burst(this.pos.x, this.pos.y + 1, this.pos.z, this.def.blood || 0xe8e0cc, 16, { size: 0.15, speed: 6, up: 4, dull: 1, life: 0.7 }); puff(this.pos.x, this.pos.y + 0.7, this.pos.z, this.def.blood || 0xb8ac94, 4, { smoke: true, size: 1.1, speed: 2, up: 1.4, life: 0.6, alpha: 0.35 }); this.die(); return; }
    if (this.state === 'rise') return; if (this.W && (this.def.poise || this.state === 'leap') && BUSY.includes(this.state)) return this.g.alert(this); const now = this.g.time, firm = soft && (soft >= 2 || this.state === 'windup' || now - (this.stagT ?? -9) < (heavy ? 1.6 : 0.8)); if (!firm && (!this.def.poise || (heavy && this.kind !== 'golem'))) { this.stagT = now; if (this.W) dropMark(this); this.set('hit'); this.actor.play('Hit_A', { once: true, restart: true, speed: 1.6, fade: 0.06 }); } else if (this.state === 'idle' || this.state === 'return') this.set('chase');
    this.g.alert(this);
  }
  walk(yaw, sp, dt) { if (this.chill > 0) sp *= 1 - this.chillV; this.yaw = turnTo(this.yaw, yaw, 7 * dt); this.pos.x += Math.sin(this.yaw) * sp * dt; this.pos.z += Math.cos(this.yaw) * sp * dt; }
  update(dt) {
    if (!this.actor) { this.t += dt; return; } // 모델이 없을 때는 다시 나타날 시간만 센다
    const p = this.g.player, d = dist2(this.pos, p.pos), A = this.actor, to = Math.atan2(p.pos.x - this.pos.x, p.pos.z - this.pos.z); this.t += dt; this.cool -= dt; const alive = !p.dead && !safeZone(p.pos);
    const hd = Math.hypot(this.home.x - this.pos.x, this.home.z - this.pos.z);
    if (this.champ >= 0) this.stomp(dt, p, d); if (this.flee && !['hit', 'dead'].includes(this.state)) this.run(dt, p, d, to);
    else if (this.W && BUSY.includes(this.state)) { if (this.state === 'spent') { A.play('Idle'); if (this.t > this.rest) { A.act = ''; this.set('chase'); } } else { A.play('Idle'); this.W.tick(this, dt, p, to); if (this.dead) return; } }
    else switch (this.state) {
      case 'idle': A.play('Idle'); if (alive && d < this.def.sight) { this.set('chase'); this.g.alert(this); } else if (this.t > 3.5 + (this.home.x % 3)) this.set('wander'); break;
      case 'wander': if (this.t < 0.05 || this.wy === undefined) this.wy = hd > 3 ? Math.atan2(this.home.x - this.pos.x, this.home.z - this.pos.z) : rand(6.28); A.play('Walking_D_Skeletons'); this.walk(this.wy, 1, dt); if (alive && d < this.def.sight) this.set('chase'); else if (this.t > 2) this.set('idle'); break;
      case 'rise': if (this.t > 2.3) this.set('idle'); break;
      case 'chase':
        if (!alive || hd > 30) { this.set('return'); break; }
        if (this.kind === 'wolf' && d < 4) { A.play('Walking_A'); this.yaw = turnTo(this.yaw, to, 8 * dt); this.pos.x -= Math.sin(to) * 3 * dt; this.pos.z -= Math.cos(to) * 3 * dt; if (this.cool > 0) break; }
        if (this.def.ranged && this.kind !== 'dragon' && d < 5 && this.cool > 0.3) { A.play('Walking_A', { speed: 1.4 }); this.yaw = turnTo(this.yaw, to, 8 * dt); this.pos.x -= Math.sin(to) * 2.6 * dt; this.pos.z -= Math.cos(to) * 2.6 * dt; }
        else if (d > this.def.range * (this.def.ranged ? 0.85 : 0.9)) { A.play('Running_A', { speed: this.def.speed / 4 }); this.walk(to, this.def.speed, dt); }
        else { A.play('Idle_Combat'); this.yaw = turnTo(this.yaw, to, 6 * dt); if (this.kind === 'bat' || this.kind === 'wolf') { if (this.W) A.play('Walking_A'); const k = (this.home.x + this.home.z) % 2 < 1 ? 1 : -1; this.pos.x += Math.cos(to) * 2.4 * k * dt; this.pos.z -= Math.sin(to) * 2.4 * k * dt; } /* 주위를 맴돈다 */ if (this.cool <= 0 && this.pack && this.g.enemies.filter((e) => e !== this && !e.dead && !e.boss && (e.state === 'windup' || BUSY.includes(e.state)) && dist2(e.pos, p.pos) < 14).length >= PACK.busy) this.cool = rand(0.25, 0.6); /* 무리가 한꺼번에 덤비지 않게 */ if (this.cool <= 0 && this.W) { A.hitFlash(0xff2a10, 0.22); this.W.start(this, to, d); } else if (this.cool <= 0) { this.set('windup'); this.fired = false; A.hitFlash(0xff2a10, 0.22); if (this.kind === 'dragon') { // 가까우면 앞발 후려치기(예고 원), 멀면 화염 숨결
            this.yaw = to; this.bite = d < 5; A.play(this.bite ? 'Attack' : 'Attack2', { once: true, restart: true, speed: (this.bite ? 0.5 : 0.9) / this.def.windup }); sfx('cast'); if (this.bite) { const c = (this.spot = { x: this.pos.x + Math.sin(to) * 2.4, z: this.pos.z + Math.cos(to) * 2.4 }); telegraph(c.x, c.z, 3.3, this.def.windup, () => {}); } }
          else if (this.kind === 'mage' || this.kind === 'spirit') { A.play('Spellcasting', { fade: 0.2 }); sfx('cast'); } else if (this.def.ranged) A.play('2H_Ranged_Aiming', { fade: 0.2 }); else A.play(this.def.anim, { once: true, restart: true, speed: (this.def.hit || (this.kind === 'warrior' ? 0.75 : 0.45)) / this.def.windup }); } }
        break;
      case 'windup':
        if (this.t < this.def.windup * 0.75 && !(this.kind === 'dragon' && this.bite)) this.yaw = turnTo(this.yaw, to, (p.state === 'main' && p.main === 'dash' ? 16 : 4) * dt); /* 돌진 베기로 등 뒤만 오가면 한 대도 맞지 않던 문제 */
        if (this.t >= this.def.windup) {
          this.set('recover'); this.cool = rand(...this.def.cool);
          if (this.kind === 'dragon') {
            if (this.bite) { const c = this.spot; sfx('boom'); this.g.shake(0.3); ring(c.x, c.z, 3.3, 0xff8a40, 0.3); burst(c.x, this.pos.y + 0.3, c.z, 0xffa060, 18, { speed: 6 }); if (dist2(p.pos, c) < 3.3) p.hurt(this.atk * 1.2, this.pos); }
            else { for (let k = -3; k <= 3; k++) this.g.shoot({ x: this.pos.x + Math.sin(this.yaw) * 1.8, y: this.pos.y + 1.4, z: this.pos.z + Math.cos(this.yaw) * 1.8, yaw: this.yaw + k * 0.2, speed: 11, dmg: this.atk * 0.8, life: 1.3, kind: 'fire', big: true }); sfx('fire'); sfx('wave'); } }
          else if (this.kind === 'spirit') { A.play('Idle'); for (let k = 0; k < 8; k++) this.g.shoot({ x: this.pos.x, y: this.pos.y + 1.1, z: this.pos.z, yaw: this.yaw + k * 0.785, speed: 8, dmg: this.atk, life: 1.4, kind: this.hot ? 'fire' : 'orb', ice: !this.hot }); sfx(this.hot ? 'fire' : 'ice'); }
          else if (this.kind === 'mage') { A.play('Spellcast_Shoot', { once: true, restart: true, speed: 1.4 }); for (const k of [-1, 0, 1]) this.g.shoot({ x: this.pos.x + Math.sin(this.yaw), y: this.pos.y + 1.1, z: this.pos.z + Math.cos(this.yaw), yaw: this.yaw + k * 0.24, speed: 8.5, dmg: this.atk, life: 2, kind: 'orb' }); sfx('wave'); }
          else if (this.def.ranged) { A.play('2H_Ranged_Shoot', { once: true, restart: true }); this.g.shoot({ x: this.pos.x + Math.sin(this.yaw), y: this.pos.y + 1.1, z: this.pos.z + Math.cos(this.yaw), yaw: this.yaw, speed: 15, dmg: this.atk, life: 1.3, kind: 'arrow', ice: this.frost }); sfx('shot'); }
          else { sfx('swing'); if (this.def.blood) { const k = Math.min(16, Math.max(0, d - 1.1) * 9); this.kx = Math.sin(this.yaw) * k; this.kz = Math.cos(this.yaw) * k; } /* 달려들며 부딪힌다 */ if (this.kind === 'warrior') { ring(this.pos.x + Math.sin(this.yaw) * 1.7, this.pos.z + Math.cos(this.yaw) * 1.7, 1.8, 0xffa060, 0.3); burst(this.pos.x + Math.sin(this.yaw) * 1.9, this.pos.y + 0.2, this.pos.z + Math.cos(this.yaw) * 1.9, 0x9c8a6a, 10); } if (d < this.def.range + 0.7 && Math.abs(Math.atan2(Math.sin(to - this.yaw), Math.cos(to - this.yaw))) < 0.95) p.hurt(this.atk, this.pos, this.frost); }
        } break;
      case 'recover': if (this.t > (this.kind === 'warrior' || this.kind === 'dragon' ? 0.85 : 0.5)) this.set('chase'); break;
      case 'hit': if (this.t > 0.38) { this.set('chase'); this.cool = Math.max(this.cool, 0.35); } break;
      case 'return': A.play('Running_A'); this.walk(Math.atan2(this.home.x - this.pos.x, this.home.z - this.pos.z), 5, dt); if (hd < 2 || this.t > 12) { this.hp = this.maxHp; this.set('idle'); } break;
      case 'dead': if (this.t > 2.2) this.pos.y -= dt * 0.7; if (this.t > 4 || this.blown) A.root.visible = false; if (this.t > 4.2 && !this.temp) this.sleep(); else A.update(dt); return;
    }
    this.pos.x += this.kx * dt; this.pos.z += this.kz * dt; const f = Math.exp(-9 * dt); this.kx *= f; this.kz *= f;
    if (this.state !== 'idle' || Math.abs(this.kx) > 0.05) collide(this.pos, this.r);
    this.pos.y = heightAt(this.pos.x, this.pos.z); A.root.rotation.y = this.yaw; if (this.punch > 0) { this.punch = Math.max(0, this.punch - dt * 6); const k = this.punch * 0.22, s = this.def.scale; A.root.scale.set(s * (1 + k), s * (1 - k), s * (1 + k)); } if (d < 45) A.update(dt);
  }
  // 달아나기(황금 슬라임): 막히면 옆으로 튼다
  run(dt, p, d, to) { const A = this.actor; if (d > 15) { A.play('Idle'); return; } A.play('Running_A', { speed: 1.6 }); if ((this.turnT = (this.turnT || 0) - dt) <= 0) { this.turnT = rand(0.5, 1.1); const m = this.was ? dist2(this.was, this.pos) : 9; this.veer = m < 1 ? rand(1.2, 2) * (Math.random() < 0.5 ? 1 : -1) : rand(-0.6, 0.6); this.was = { x: this.pos.x, z: this.pos.z }; } this.walk(to + Math.PI + (this.veer || 0), this.def.speed, dt); }
  // 필드 보스의 큰 공격: 가까우면 제자리 내려찍기, 멀면 주인공 둘레 세 곳. 붉은 원이 다 차면 터진다
  stomp(dt, p, d) {
    if (['idle', 'wander', 'return', 'rise', 'dead'].includes(this.state) || p.dead) { this.big = 3; return; } if ((this.big -= dt) > 0) return; this.big = this.hp < this.maxHp / 2 ? 3.8 : 5.4; sfx('cast');
    const hit = (x, z, r, t) => telegraph(x, z, r, t, () => { if (this.dead || !this.actor) return; sfx('boom'); this.g.shake(0.4); ring(x, z, r + 0.6, this.def.blood, 0.4); burst(x, heightAt(x, z) + 0.4, z, this.def.blood, 24, { speed: 8, size: 0.16 }); if (dist2(p.pos, { x, z }) < r) p.hurt(this.atk * 1.4, this.pos, this.frost); });
    if (d < 7.5) hit(this.pos.x, this.pos.z, 6.4, 1.15); else for (let i = 0; i < 3; i++) { const a = rand(6.28), r = i ? rand(3.5, 6) : 0; hit(p.pos.x + Math.sin(a) * r, p.pos.z + Math.cos(a) * r, 3.1, 1 + i * 0.25); }
  }
  dispose() { if (this.W) dropMark(this); this.actor?.dispose(); }
}

// 두 보스는 이동·장판 등 공통 동작을 공유하고, 사용하는 기술 목록만 다르다
const BOSSES = {
  morben: { def: BOSS, arena: ARENA, model: 'mage', eye: 0xc060ff, near: ['slam', 'slam', 'fan', 'rain'], far: ['fan', 'rain', 'fan', 'rain'], waves: [['minion', 'minion'], ['minion', 'rogue', 'minion']], lv: 6, hint: '붉은 원에서 벗어나고, 공격 뒤 틈을 노리세요', wait: 11, idle: 'Idle' },
  guardian: { def: GUARDIAN, arena: CRYPT_ARENA, model: 'warrior', eye: 0xff5030, near: ['slam', 'whirl', 'quake', 'slam'], far: ['charge', 'charge', 'quake', 'whirl'], waves: [['minion', 'mage'], ['warrior', 'mage']], lv: 8, hint: '붉은 길이 보이면 옆으로 구르세요', wait: 9, idle: 'Idle_Combat' },
  queen: { def: QUEEN, arena: SNOW.arena, model: 'mage', eye: 0xffffff, tint: 0x8fd0ff, near: ['slam', 'quake', 'spiral', 'fan'], far: ['fan', 'rain', 'spiral', 'rain'], waves: [['spirit', 'spirit'], ['spirit', 'warrior', 'spirit']], lv: 11, hint: '얼음에 맞으면 느려집니다. 소용돌이는 틈 사이로 피하세요', wait: 11, idle: 'Idle', need: 11 },
  ignis: { def: DRAKE, arena: FIRE.arena, model: 'dragon', eye: 0, r: 2.1, glow: 0x4a0c00, near: ['slam', 'breath', 'quake', 'dive'], far: ['breath', 'dive', 'rain', 'fan'], waves: [['bat', 'spirit', 'bat'], ['spirit', 'warrior', 'spirit']], lv: 16, hint: '날아오르면 붉은 원에서 벗어나고, 내려앉은 뒤를 노리세요', wait: 9, idle: 'Idle', need: 17 },
  belian: { def: KING, arena: STAR.arena, model: 'warrior', eye: 0xffe08a, tint: 0x8a7fc8, glow: 0x0c0620, near: ['slam', 'beam', 'pull', 'whirl'], far: ['blink', 'beam', 'charge', 'spiral', 'pull'], waves: [['shade', 'shade'], ['sentinel', 'shade', 'sentinel']], lv: 21, hint: '빛줄기는 굴러서 넘고, 끌려갈 때는 바깥으로 달리세요', wait: 9, idle: 'Idle_Combat', need: 23 },
};
const beamG = new THREE.BoxGeometry(0.7, 0.7, 18).translate(0, 0, 9), beamM = new THREE.MeshBasicMaterial({ color: 0xffe6a0, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending });
export class Boss {
  constructor(g, id = 'morben') {
    const c = (this.cfg = BOSSES[id]), BOSS = c.def; this.id = id;
    this.g = g; this.boss = true; this.def = BOSS; this.kind = 'boss'; this.lv = c.lv; this.dmg = 1; this.maxHp = BOSS.hp; this.exp = BOSS.exp; this.r = c.r || 1.2; this.actor = makeSkeleton(c.model, c.eye, c.tint, id); this.skins = this.actor.mats.filter((m) => m.map || c.glow); this.pools = []; this.actor.root.scale.setScalar(BOSS.scale); this.pos = this.actor.root.position; g.scene.add(this.actor.root); this.beams = [0, 1].map(() => { const m = new THREE.Mesh(beamG, beamM); m.visible = false; if (id === 'belian') g.scene.add(m); return m; }); this.resetPhaseLook(); this.reset();
  }
  // 납골당은 다시 도전할 수 있으므로 주인공 레벨에 맞춰 강해진다
  scaleTo(lv) { const k = Math.max(0, lv - 6); this.maxHp = Math.round(this.def.hp * (1 + 0.16 * k)); this.dmg = 1 + 0.09 * k; this.exp = Math.round(this.def.exp * (1 + 0.15 * k)); }
  reset() { this.burnT = this.chill = this.shock = 0; const A = this.cfg.arena, z = A.z - this.cfg.wait; this.pos.set(A.x, heightAt(A.x, z), z); this.yaw = 0; this.hp = this.maxHp; this.dead = false; this.active = false; this.phase = 1; this.waves = 0; for (const m of this.beams) m.visible = false; this.cool = 1.6; this.last = ''; this.air = this.hide = false; this.pools = []; this.set('sleep'); this.actor.root.visible = true; this.actor.root.rotation.y = 0; this.actor.play(this.cfg.idle); }
  set(s) { this.state = s; this.t = 0; this.step = 0; }
  hurt(dmg, from, heavy, soft) {
    if (this.dead || !this.active || this.air) return; this.hp -= dmg; if (soft !== 3) this.actor.hitFlash(0xffffff, 0.08);
    if (this.hp <= 0) { this.dead = true; this.active = false; for (const m of this.beams) m.visible = false; this.set('dead'); this.actor.play('Death_C_Skeletons', { once: true, speed: 0.8 }); this.g.bossKilled(this); }
    else if (this.phase === 1 && this.hp < this.maxHp * 0.5) { this.phase = 2; banner({ morben: '재의 군주가 분노한다', guardian: '파수꾼의 갑옷이 달아오른다', queen: '눈보라가 거세진다', ignis: '이그니스의 심장이 타오른다', belian: '왕관에서 별빛이 쏟아진다' }[this.id], '공격이 더 빠르고 넓어집니다', 2000); sfx('boom'); ring(this.pos.x, this.pos.z, 14, 0xc060ff, 0.9); for (const m of this.skins) { m.userData.e.set({ morben: 0x3a0a50, guardian: 0x5a1404, queen: 0x0a4a80, ignis: 0xb03000, belian: 0x4a30c0 }[this.id]); m.userData.i = 0.7; m.emissive.copy(m.userData.e); } }
  }
  pick() {
    const d = dist2(this.pos, this.g.player.pos), f = this.hp / this.maxHp;
    if ((f < 0.7 && this.waves === 0) || (f < 0.35 && this.waves === 1)) { this.waves++; return 'summon'; }
    const o = (d < 6 ? this.cfg.near : this.cfg.far).filter((x) => x !== this.last || Math.random() < 0.25); return (this.last = o[Math.floor(rand(o.length))] || this.cfg.far[0]);
  }
  update(dt) {
    const g = this.g, p = g.player, A = this.actor, ARENA = this.cfg.arena, BOSS = { ...this.def, atk: this.def.atk * this.dmg }, d = dist2(this.pos, p.pos), to = Math.atan2(p.pos.x - this.pos.x, p.pos.z - this.pos.z), sp = this.phase === 2 ? 1.3 : 1; this.t += dt;
    const out = Math.hypot(p.pos.x - ARENA.x, p.pos.z - ARENA.z);
    if (this.state === 'dead') { if (this.t > 4) this.pos.y -= dt * 0.8; if (this.t > 7) A.root.visible = false; if (this.id !== 'guardian' && this.t > 60 && out > 40) this.reset(); A.update(dt); return; }
    if (this.active && (p.dead || out > 27)) { g.clearTemp(); this.resetPhaseLook(); this.reset(); if (!p.dead) banner(this.def.name + ' 후퇴', '체력이 모두 회복됩니다', 2000); }
    if (this.state === 'sleep') { if (!p.dead && out < 13.5 && g.st.stage >= (this.cfg.need || 0)) { this.active = true; this.set('intro'); A.play('Taunt', { once: true, restart: true, speed: 0.7 }); banner(BOSS.name, this.cfg.hint); sfx('boom'); } A.update(dt); return; }
    // 운석이 떨어진 자리에는 잠시 용암이 남는다
    for (const q of this.pools) { q.t -= dt; if (q.t > 0 && dist2(p.pos, q) < 2.1 && p.state !== 'dodge') p.hurt(BOSS.atk * 0.4, q); } this.pools = this.pools.filter((q) => q.t > 0);
    const end = (c) => { this.set('move'); this.cool = c / sp; };
    switch (this.state) {
      case 'intro': if (this.t > 1.8) end(0.6); break;
      case 'move': this.cool -= dt; this.yaw = turnTo(this.yaw, to, 3 * dt); if (d > 4.2) { A.play('Walking_A', { speed: 0.9 * sp }); const v = BOSS.speed * sp * dt * (this.chill > 0 ? 1 - this.chillV : 1); this.pos.x += Math.sin(this.yaw) * v; this.pos.z += Math.cos(this.yaw) * v; } else A.play(this.cfg.idle); if (this.cool <= 0) this.set(this.pick()); break;
      case 'slam': {
        const w = 1.05 / sp; if (this.step === 0) { this.step = 1; A.play('2H_Melee_Attack_Chop', { once: true, restart: true, speed: 0.78 / w }); const x = this.pos.x + Math.sin(to) * 2.6, z = this.pos.z + Math.cos(to) * 2.6, r = this.phase === 2 ? 5.4 : 4.5; this.yaw = to; telegraph(x, z, r, w, () => { if (!this.active) return; sfx('boom'); g.shake(0.5); ring(x, z, r + 1, 0xc080ff); burst(x, 0.3, z, 0xb070ff, 26, { speed: 8, size: 0.16 }); if (dist2(p.pos, { x, z }) < r) p.hurt(BOSS.atk * 1.35, this.pos); }); }
        if (this.t > w + 0.95) end(0.9); break; }
      case 'fan': {
        const n = this.phase === 2 ? 3 : 2; if (this.step === 0) { this.step = 1; sfx('cast'); A.play('Spellcasting', { speed: 1.3 }); } this.yaw = turnTo(this.yaw, to, 4 * dt); const k = Math.floor((this.t - 0.6) / 0.6); if (k >= 0 && k < n && this.step === k + 1) { this.step++; A.play('Spellcast_Shoot', { once: true, restart: true, speed: 1.6 }); const c = this.phase === 2 ? 7 : 5; for (let i = 0; i < c; i++) g.shoot({ x: this.pos.x + Math.sin(this.yaw) * 1.6, y: 1.2, z: this.pos.z + Math.cos(this.yaw) * 1.6, yaw: this.yaw + (i - (c - 1) / 2) * 0.27 + (k % 2) * 0.13, speed: 9.5, dmg: BOSS.atk * 0.75, life: 2.6, kind: 'orb', ice: this.id === 'queen', ...(this.id === 'ignis' ? { kind: 'fire', big: true } : {}) }); sfx('wave'); }
        if (this.t > 0.6 + n * 0.6 + 0.6) end(1); break; }
      case 'rain': {
        const n = this.phase === 2 ? 7 : 4, gap = 0.38 / sp; if (this.step === 0) { this.step = 1; sfx('cast'); A.play('Spellcast_Raise', { once: true, restart: true, speed: 0.8 }); } const k = Math.floor((this.t - 0.4) / gap); if (k >= 0 && k < n && this.step <= k + 1) { this.step = k + 2; const l = k % 2 ? 4.5 : 0, a = rand(6.28), x = p.pos.x + Math.sin(a) * l, z = p.pos.z + Math.cos(a) * l; telegraph(x, z, 2.6, 0.95, () => { if (!this.active) return; pillar(x, z, 0xb060ff, 2.2); burst(x, 0.3, z, 0xd09cff, 14, { speed: 6 }); sfx('boom'); g.shake(0.2); if (dist2(p.pos, { x, z }) < 2.6) p.hurt(BOSS.atk, { x, z }); if (this.id === 'ignis') { this.pools.push({ x, z, t: 4 }); telegraph(x, z, 2.2, 4, () => {}); } }); }
        if (this.t > 0.4 + n * gap + 0.9) end(1.1); break; }
      case 'summon': if (this.step === 0) { this.step = 1; sfx('cast'); A.play('Spellcast_Raise', { once: true, restart: true, speed: 0.9 }); } if (this.t > 1.2 && this.step === 1) { this.step = 2; g.summon(this.cfg.waves[this.waves - 1], this.cfg.arena); } if (this.t > 2.4) end(0.8); break;
      case 'breath': { // 넓은 길 예고 뒤 화염을 길게 뿜는다
        const w = 0.95 / sp; if (this.step === 0) { this.step = 1; this.yaw = to; A.play('Spellcasting', { once: true, restart: true, speed: 0.9 }); sfx('cast'); telegraphLine(this.pos.x, this.pos.z, to, 17, 6, w, () => {}); }
        const n = Math.floor((this.t - w) / 0.08); if (n >= 0 && n < 15 && this.step <= n + 1) { this.step = n + 2; if (n % 4 === 0) { sfx('fire'); g.shake(0.15); } for (const k of [-1, 1]) g.shoot({ x: this.pos.x + Math.sin(this.yaw) * 2.6, y: 1.6, z: this.pos.z + Math.cos(this.yaw) * 2.6, yaw: this.yaw + k * rand(0.19), speed: 17, dmg: BOSS.atk * 0.8, life: 0.85, kind: 'fire', big: true }); }
        if (this.t > w + 2.1) end(0.9); break; }
      case 'dive': { // 날아올라 주인공을 쫓다가 내리꽂는다. 공중에서는 맞지 않는다
        const up = 0.7, w = 1.15 / sp; if (this.step === 0) { this.step = 1; this.air = true; sfx('wave'); burst(this.pos.x, 0.4, this.pos.z, 0xffa050, 26, { speed: 8 }); }
        if (this.t < up) this.pos.y += 32 * dt; else if (this.step === 1) { this.step = 2; const x = p.pos.x, z = p.pos.z, r = this.phase === 2 ? 6.4 : 5.4; this.pos.x = x; this.pos.z = z; telegraph(x, z, r, w, () => { if (!this.active) return; this.pos.y = 0; this.air = false; sfx('boom'); g.shake(0.9); ring(x, z, r + 2, 0xffa050, 0.5); burst(x, 0.4, z, 0xff8a30, 50, { speed: 11, size: 0.2 }); const q = dist2(p.pos, { x, z }); if (q < r) p.hurt(BOSS.atk * 1.4, this.pos); if (this.phase === 2) telegraphRing(x, z, r, r + 5, 0.75, () => { if (!this.active) return; sfx('boom'); ring(x, z, r + 5, 0xff8a30, 0.4); const e = dist2(p.pos, { x, z }); if (e >= r && e < r + 5) p.hurt(BOSS.atk, this.pos); }); }); }
        else if (this.air) this.pos.y = 22 * Math.max(0, 1 - ((this.t - up) / w) ** 3); if (this.t > up + w + 1.7) end(0.7); break; }
      case 'spiral': { // 회전하는 얼음 소용돌이
        if (this.step === 0) { this.step = 1; A.play('Spellcast_Raise', { once: true, restart: true, speed: 0.6 }); sfx('cast'); this.spin = rand(6.28); this.dir = Math.random() < 0.5 ? 1 : -1; } const n = Math.floor((this.t - 0.8) / 0.13), arms = this.phase === 2 ? 4 : 3;
        if (n >= 0 && n < 22 && this.step <= n + 1) { this.step = n + 2; this.spin += 0.2 * this.dir; for (let i = 0; i < arms; i++) g.shoot({ x: this.pos.x, y: 1.2, z: this.pos.z, yaw: this.spin + (i * 6.283) / arms, speed: 7.5, dmg: BOSS.atk * 0.6, life: 2.4, kind: 'orb', ice: this.id === 'queen' }); if (n % 3 === 0) sfx('ice'); } if (this.t > 4.4) end(1); break; }
      case 'beam': { // 별빛 줄기: 예고선 뒤 옆으로 쓸어 온다. 구르면 넘는다
        const w = 1.1 / sp, n = this.phase === 2 ? 2 : 1, T = 2.6; if (this.step === 0) { this.step = 1; this.dir = Math.random() < 0.5 ? 1 : -1; this.spin = to - this.dir * 0.75; this.yaw = this.spin; A.play('Spellcasting', { speed: 0.9 }); sfx('cast'); for (let i = 0; i < n; i++) telegraphLine(this.pos.x, this.pos.z, this.spin + i * Math.PI, 18, 1.2, w, () => {}); }
        const s = this.t - w, on = s > 0 && s < T; if (on) { if (this.step === 1) { this.step = 2; sfx('perfect'); g.shake(0.3); } this.spin += this.dir * 0.95 * sp * dt; this.yaw = this.spin; }
        this.beams.forEach((m, i) => { m.visible = on && i < n; if (!m.visible) return; const a = this.spin + i * Math.PI; m.position.set(this.pos.x, 1.2, this.pos.z); m.rotation.y = a; m.scale.x = m.scale.y = 1 + Math.sin(this.t * 40) * 0.2; const dx = p.pos.x - this.pos.x, dz = p.pos.z - this.pos.z, f = dx * Math.sin(a) + dz * Math.cos(a), q = Math.abs(dx * Math.cos(a) - dz * Math.sin(a)); if (f > 0 && f < 18 && q < 0.8) p.hurt(BOSS.atk * 0.85, this.pos); });
        if (s > T) A.play(this.cfg.idle, { fade: 0.3 }); if (s > T + 1.4) end(0.7); break; }
      case 'blink': { // 사라졌다가 주인공 자리에 내리친다
        const n = this.phase === 2 ? 3 : 2, w = 0.8 / sp, r = 3.6; if (this.step === 0) { this.step = 1; this.t = 0; this.cut = 0; }
        if (this.cut < n && this.t > this.cut * (w + 0.45)) { this.cut++; const x = p.pos.x, z = p.pos.z; this.air = this.hide = true; A.root.visible = false; sfx('wave'); burst(this.pos.x, 1.5, this.pos.z, 0xb39cff, 24, { speed: 7 }); telegraph(x, z, r, w, () => { if (!this.active) return; this.pos.x = x; this.pos.z = z; this.yaw = Math.atan2(p.pos.x - x, p.pos.z - z); this.air = this.hide = false; A.root.visible = true; A.play('2H_Melee_Attack_Chop', { once: true, restart: true, speed: 1.8, at: 0.5, fade: 0 }); sfx('boom'); g.shake(0.4); ring(x, z, r + 1, 0xc9b8ff, 0.35); burst(x, 0.4, z, 0xffe6a0, 22, { speed: 8 }); if (dist2(p.pos, { x, z }) < r) p.hurt(BOSS.atk * 1.1, this.pos); }); }
        if (this.t > n * (w + 0.45) + 1.5) end(0.6); break; }
      case 'pull': { // 별 무덤: 끌어당긴 뒤 터진다
        const w = 2.1 / (this.phase === 2 ? 1.15 : 1), r = this.phase === 2 ? 7.6 : 6.8; if (this.step === 0) { this.step = 1; A.play('Spellcast_Raise', { once: true, restart: true, speed: 0.55 }); sfx('cast'); telegraph(this.pos.x, this.pos.z, r, w, () => { if (!this.active) return; sfx('boom'); g.shake(0.8); ring(this.pos.x, this.pos.z, r + 2, 0xc9b8ff, 0.5); burst(this.pos.x, 1, this.pos.z, 0xffe6a0, 50, { speed: 12, size: 0.2 }); if (dist2(p.pos, this.pos) < r) p.hurt(BOSS.atk * 1.45, this.pos); }); }
        if (this.t < w) { if (!p.dead && d > 1.5 && d < 15 && p.state !== 'dodge') { p.pos.x -= Math.sin(to) * 3.6 * dt; p.pos.z -= Math.cos(to) * 3.6 * dt; } if (Math.floor(this.t / 0.12) + 2 > this.step) { this.step++; const a = rand(6.28), k = rand(5, 11); burst(this.pos.x + Math.sin(a) * k, 1, this.pos.z + Math.cos(a) * k, 0xb39cff, 2, { speed: 1 }); } }
        if (this.t > w + 1.5) end(0.7); break; }
      case 'charge': { // 직선 예고 뒤 돌진
        const w = 0.85 / sp; if (this.step === 0) { this.step = 1; this.yaw = to; this.hitOnce = false; A.play('Taunt', { once: true, restart: true, speed: 1.2 }); telegraphLine(this.pos.x, this.pos.z, this.yaw, 17, 3.6, w, () => {}); sfx('cast'); }
        if (this.t > w && this.t < w + 0.6) { if (this.step === 1) { this.step = 2; A.play('Running_A', { speed: 2 }); sfx('spin'); } this.pos.x += Math.sin(this.yaw) * 27 * dt; this.pos.z += Math.cos(this.yaw) * 27 * dt; g.shake(0.15); if (!this.hitOnce && dist2(this.pos, p.pos) < 2.4) { this.hitOnce = true; p.hurt(BOSS.atk * 1.2, this.pos); } }
        if (this.t > w + 0.6) A.play(this.cfg.idle, { fade: 0.3 }); if (this.t > w + 1.7) end(0.8); break; }
      case 'whirl': { // 회전하며 추격
        if (this.step === 0) { this.step = 1; telegraph(this.pos.x, this.pos.z, 4, 0.75 / sp, () => {}); A.play('Taunt', { once: true, restart: true }); sfx('cast'); }
        const s = this.t - 0.75 / sp; if (s > 0 && s < 2.4) { if (this.step === 1) { this.step = 2; A.play('2H_Melee_Attack_Spinning', { speed: 1.5 }); } this.pos.x += Math.sin(to) * 4.4 * sp * dt * (d > 1.5); this.pos.z += Math.cos(to) * 4.4 * sp * dt * (d > 1.5); if (Math.floor(s / 0.4) + 2 > this.step) { this.step++; sfx('spin'); ring(this.pos.x, this.pos.z, 4, 0xff8a50, 0.3, 1); if (dist2(this.pos, p.pos) < 3.9) p.hurt(BOSS.atk * 0.55, this.pos); } }
        if (s > 2.4) A.play(this.cfg.idle, { fade: 0.3 }); if (s > 3.9) end(0.6); break; }
      case 'quake': { // 안쪽 → 바깥쪽 순서로 터지는 고리
        const w = 0.95 / sp, x = this.pos.x, z = this.pos.z; if (this.step === 0) { this.step = 1; A.play('2H_Melee_Attack_Chop', { once: true, restart: true, speed: 0.78 / w }); const hit = (a, b) => () => { if (!this.active) return; sfx('boom'); g.shake(0.45); ring(x, z, b, 0xff9a50, 0.4); const q = dist2(p.pos, { x, z }); if (q >= a && q < b) p.hurt(BOSS.atk, this.pos); }; telegraph(x, z, 5, w, hit(0, 5)); telegraphRing(x, z, 5, 10, w + 0.75 / sp, hit(5, 10)); if (this.phase === 2) telegraphRing(x, z, 10, 15, w + 1.5 / sp, hit(10, 15)); }
        if (this.t > w + (this.phase === 2 ? 2 : 1.3)) end(1); break; }
    }
    const l = Math.hypot(this.pos.x - ARENA.x, this.pos.z - ARENA.z); if (l > 13) { this.pos.x = ARENA.x + ((this.pos.x - ARENA.x) * 13) / l; this.pos.z = ARENA.z + ((this.pos.z - ARENA.z) * 13) / l; }
    collide(this.pos, this.r); A.root.rotation.y = this.yaw; A.update(dt);
  }
  dispose() { this.actor.dispose(); for (const m of this.beams) m.removeFromParent(); }
  resetPhaseLook() { for (const m of this.skins) { m.userData.e.set(this.cfg.glow || 0); m.userData.i = 1; m.emissive.copy(m.userData.e); } }
}

const orbG = new THREE.IcosahedronGeometry(0.34, 1), orbM = new THREE.MeshBasicMaterial({ color: 0xd59cff }), iceM = new THREE.MeshBasicMaterial({ color: 0x8fe0ff }), fireM = new THREE.MeshBasicMaterial({ color: 0xffa53a });
export function projectile(o) {
  let mesh; if (o.kind === 'arrow' || o.kind === 'bolt') { mesh = new THREE.Group(); const a = makeArrow(); a.rotation.x = Math.PI / 2; if (o.big) a.scale.setScalar(2); mesh.add(a); }
  else if (o.kind === 'orb') mesh = new THREE.Mesh(orbG, o.ice ? iceM : orbM); else if (o.kind === 'fire') { mesh = new THREE.Mesh(orbG, fireM); mesh.scale.setScalar(o.big ? 1.5 : 0.95); }
  else if (o.kind === 'blade') { mesh = new THREE.Group(); mesh.add(new THREE.Mesh(bladeG, bladeM), new THREE.Mesh(hiltG, hiltM)); mesh.scale.setScalar(o.size / 0.53); } else if (o.kind === 'lance') { mesh = new THREE.Mesh(lanceG, iceM); mesh.scale.setScalar(o.size / 0.55); }
  else { mesh = new THREE.Group(); const m = new THREE.Mesh(waveG, waveOf(hue(o.M, 0x8fdcff))); mesh.add(m); mesh.scale.setScalar(o.size / 1.7); }
  mesh.position.set(o.x, o.y, o.z); mesh.rotation.y = o.yaw; return mesh;
}
const bladeG = new THREE.BoxGeometry(0.2, 0.05, 1.3).translate(0, 0, 0.35), hiltG = new THREE.BoxGeometry(0.5, 0.08, 0.12).translate(0, 0, -0.35), bladeM = new THREE.MeshBasicMaterial({ color: 0xe4f2ff }), hiltM = new THREE.MeshBasicMaterial({ color: 0xc99a4a }), lanceG = new THREE.ConeGeometry(0.16, 1.5, 6).rotateX(Math.PI / 2);
// 검기: 앞날은 밝고 뒤로 옅어진다
const fade = (g) => { const p = g.attributes.position, c = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const r = (Math.hypot(p.getX(i), p.getY(i)) - 0.9) / 1.1, e = Math.abs(Math.atan2(p.getX(i), p.getY(i))) / 1.2; c.set([1, 1, 1, Math.max(0, 1 - e * e) * (r > 0.99 ? 0.3 : r > 0.75 ? 1 : r * r * 0.6)], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; };
const waveG = fade(new THREE.RingGeometry(0.9, 2, 28, 5, Math.PI * 0.12, Math.PI * 0.76)).rotateX(Math.PI / 2).translate(0, 0, -1.2), waveMs = {}, waveOf = (c) => (waveMs[c] ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(1.5), vertexColors: true, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }));
