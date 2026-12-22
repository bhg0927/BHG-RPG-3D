import { makeHuman } from './characters.js';
import { PLAYER, SKILLS, COMBO, START, VILLAGE, expNeed } from './data.js';
import { collide, heightAt } from './world.js';
import { input, moveVec } from './input.js';
import { turnTo, dist2, rand, angDiff, damp } from './util.js';
import { stats, starter, valid, BAG_SIZE } from './items.js';
import { slash, ring, burst, pillar } from './fx.js';
import { sfx } from './audio.js';
import { number, toast, banner } from './ui.js';

export class Player {
  constructor(g) {
    this.g = g; this.actor = makeHuman({ cloth: 0x35689f, cloth2: 0x274a73, cape: 0xb8352f, armor: true, sword: true }); this.pos = this.actor.root.position; g.scene.add(this.actor.root); this.cds = { dodge: { left: 0, max: 0.8 }, spin: { left: 0, max: SKILLS.spin.cd }, wave: { left: 0, max: SKILLS.wave.cd }, potion: { left: 0, max: 4 } }; this.load({});
  }
  load(s) { this.lv = s.lv || 1; this.exp = s.exp || 0; this.potions = s.potions ?? PLAYER.potions; this.gold = s.gold || 0; this.bag = (s.bag || []).filter(valid).slice(0, BAG_SIZE); this.eq = { weapon: starter(), armor: null, ring: null }; if (s.eq) for (const k of ['weapon', 'armor', 'ring']) this.eq[k] = valid(s.eq[k]) ? s.eq[k] : null; this.calc(); this.home(); }
  calc() { const n = this.lv - 1; this.maxHp = PLAYER.hp + PLAYER.hpUp * n; this.maxMp = PLAYER.mp + PLAYER.mpUp * n; this.atk = PLAYER.atk + PLAYER.atkUp * n; this.need = expNeed(this.lv); this.crit = 0.08; this.ls = 0; this.spd = 1;
    for (const it of Object.values(this.eq)) { if (!it) continue; const s = stats(it); this.atk += s.atk || 0; this.maxHp += s.hp || 0; this.maxMp += s.mp || 0; this.crit += (s.crit || 0) / 100; this.ls += (s.ls || 0) / 100; this.spd += (s.spd || 0) / 100; }
    this.hp = Math.min(this.hp ?? this.maxHp, this.maxHp); this.mp = Math.min(this.mp ?? this.maxMp, this.maxMp); this.look(); }
  // 장비에 따라 검과 갑옷 색이 바뀐다
  look() { const A = this.actor, c = [0xe4eef8, 0x9fd6ff, 0xd9a6ff], e = [0, 0x1a5c9a, 0x6a1fa8], put = (m, col, em) => { m.color.set(col); m.userData.e.set(em); m.userData.i = 1; m.emissive.set(em); m.emissiveIntensity = 1; }, w = this.eq.weapon, a = this.eq.armor; put(A.blade, w ? c[w.r] : 0xb8b2a6, w ? e[w.r] : 0); put(A.steel, a ? [0xc4ccd6, 0x8fb4dc, 0xe0b457][a.r] : 0x9a8f80, 0); }
  equip(it) { const i = this.bag.indexOf(it); if (i < 0) return; const old = this.eq[it.k]; this.eq[it.k] = it; if (old) this.bag[i] = old; else this.bag.splice(i, 1); this.calc(); }
  unequip(k) { if (!this.eq[k] || this.bag.length >= BAG_SIZE) return false; this.bag.push(this.eq[k]); this.eq[k] = null; this.calc(); return true; }
  home(at = START) { this.pos.set(at.x, 0, at.z); this.yaw = Math.PI; input.yaw = Math.PI; input.pitch = 0.36; this.hp = this.maxHp; this.mp = this.maxMp; this.dead = false; this.inv = 0; this.combo = 0; this.buffer = null; this.speed = 0; this.sinceHit = 9; for (const c of Object.values(this.cds)) c.left = 0; this.set('move'); this.actor.play('Idle', { fade: 0 }); this.actor.root.rotation.y = this.yaw; }
  place(at, yaw) { this.pos.set(at.x, heightAt(at.x, at.z), at.z); this.yaw = yaw; input.yaw = yaw; this.actor.root.rotation.y = yaw; this.speed = 0; this.set('move'); }
  set(s) { this.state = s; this.t = 0; this.fired = 0; }
  aim(r = 6) { // 가까운 적을 자동 조준, 없으면 이동(또는 시점) 방향
    let best = null, bs = 1e9; const mv = moveVec(), want = mv ? Math.atan2(mv.x, mv.z) : this.yaw; for (const e of this.g.targets()) { const d = dist2(this.pos, e.pos) - e.r; if (d > r) continue; const s = d + Math.abs(angDiff(want, Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z))) * 1.6; if (s < bs) { bs = s; best = e; } }
    if (best) this.yaw = Math.atan2(best.pos.x - this.pos.x, best.pos.z - this.pos.z); else if (mv) this.yaw = want; return best;
  }
  attack() { const c = COMBO[this.combo]; this.target = this.aim(); this.set('attack'); this.actor.play(c.anim, { once: true, restart: true, speed: c.speed, fade: 0.07 }); }
  dodge() { const m = moveVec(); if (m) this.yaw = Math.atan2(m.x, m.z); this.cds.dodge.left = 0.8; this.set('dodge'); this.combo = 0; this.inv = 0.42; this.actor.play('Dodge_Forward', { once: true, restart: true, fade: 0.05, speed: 1 }); sfx('dodge'); burst(this.pos.x, this.pos.y + 0.2, this.pos.z, 0xcbbd98, 6, { size: 0.12, speed: 2 }); }
  skill(k) { const s = SKILLS[k]; if (this.cds[k].left > 0) return; if (this.mp < s.mp) { toast('마나가 부족합니다'); this.buffer = null; return; } this.mp -= s.mp; this.cds[k].left = s.cd; this.combo = 0; this.aim(k === 'wave' ? 16 : 5); this.set(k); if (k === 'spin') { this.actor.play('2H_Melee_Attack_Spinning', { speed: 1.9, restart: true, fade: 0.08 }); sfx('spin'); } else this.actor.play('1H_Melee_Attack_Slice_Horizontal', { once: true, restart: true, speed: 1.6, fade: 0.07 }); }
  potion() { if (this.cds.potion.left > 0) return; if (!this.potions) return toast('물약이 없습니다. 마을 치유사에게 채울 수 있습니다'); if (this.hp >= this.maxHp) return toast('체력이 가득합니다'); this.potions--; this.cds.potion.left = 4; this.heal(this.maxHp * PLAYER.potionHeal); }
  heal(n) { this.hp = Math.min(this.maxHp, this.hp + n); number(this.pos, this.pos.y + 2.4, '+' + Math.round(n), '#8df08a', true); sfx('heal'); burst(this.pos.x, this.pos.y + 1, this.pos.z, 0x8df08a, 14, { grav: -2, speed: 1.5, life: 0.9 }); }
  strike(range, arc, mult, heavy) {
    let n = 0; for (const e of this.g.targets()) { const d = dist2(this.pos, e.pos) - e.r; if (d > range || (arc < 3 && d > 0.5 && Math.abs(angDiff(this.yaw, Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z))) > arc)) continue; this.damage(e, mult, heavy); n++; } if (n) this.g.hitStop(heavy ? 0.07 : 0.035); return n;
  }
  damage(e, mult, heavy) { const crit = Math.random() < this.crit, d = Math.round(this.atk * mult * rand(0.9, 1.1) * (crit ? 1.7 : 1)), h = e.boss ? 3.2 : 1.8 * e.def.scale; number(e.pos, e.pos.y + h, d, crit ? '#ffb03a' : '#fff6e0', crit); burst(e.pos.x, e.pos.y + 1.1, e.pos.z, crit ? 0xffb03a : 0xfff0c8, 8, { speed: 5, life: 0.3 }); sfx(crit || heavy ? 'crit' : 'hit'); if (heavy) this.g.shake(0.16); e.hurt(d, this.pos, heavy); if (this.ls) this.hp = Math.min(this.maxHp, this.hp + d * this.ls); }
  hurt(d, from) {
    if (this.dead || this.inv > 0) { if (!this.dead && this.state === 'dodge') number(this.pos, this.pos.y + 2.3, '회피', '#a9dcff'); return; } d = Math.max(1, Math.round(d * rand(0.9, 1.1))); this.hp -= d; this.inv = 0.45; this.sinceHit = 0; this.actor.hitFlash(0xff3020, 0.14); number(this.pos, this.pos.y + 2.3, d, '#ff6a55', true); sfx('hurt'); this.g.shake(0.25); this.g.hurtFx = 1;
    if (this.hp <= 0) { this.hp = 0; this.dead = true; this.set('dead'); this.actor.play('Death_A', { once: true }); this.g.died(); } else if (this.state === 'move' && this.speed < 1) { this.actor.play('Hit_A', { once: true, restart: true, speed: 1.6 }); this.set('hit'); }
  }
  gain(n) { if (this.lv >= PLAYER.maxLevel) return; this.exp += n; let up = false; while (this.exp >= this.need && this.lv < PLAYER.maxLevel) { this.exp -= this.need; this.lv++; this.calc(); up = true; } if (this.lv >= PLAYER.maxLevel) this.exp = 0; if (up) { this.hp = this.maxHp; this.mp = this.maxMp; banner('레벨 ' + this.lv, `체력 ${this.maxHp} · 공격력 ${Math.round(this.atk)}`, 2000); sfx('level'); pillar(this.pos.x, this.pos.z, 0xffd977, 1.1, 1.1); ring(this.pos.x, this.pos.z, 4, 0xffd977, 0.8); } }
  update(dt) {
    const A = this.actor, P = input.pressed; this.t += dt; this.inv -= dt; this.sinceHit += dt; for (const c of Object.values(this.cds)) c.left = Math.max(0, c.left - dt);
    if (this.dead) { A.update(dt); return; } this.mp = Math.min(this.maxMp, this.mp + PLAYER.mpRegen * dt);
    const camp = Math.hypot(this.pos.x - VILLAGE.x, this.pos.z - VILLAGE.z); if (camp < 18 && this.hp < this.maxHp) this.hp = Math.min(this.maxHp, this.hp + this.maxHp * (camp < 5 ? 0.2 : 0.05) * dt);
    for (const k of ['spin', 'wave', 'attack', 'dodge']) if (P.has(k)) { this.buffer = k; this.bt = 0.35; } if (P.has('potion')) this.potion(); if (this.buffer && (this.bt -= dt) < 0) this.buffer = null;
    const cancel = (this.state === 'attack' && this.t > COMBO[this.combo].hit + 0.05) || (this.state === 'wave' && this.t > 0.3), free = this.state === 'move' || this.state === 'hit';
    if (this.buffer === 'dodge' && this.state !== 'dodge' && this.cds.dodge.left <= 0) { this.buffer = null; this.dodge(); }
    else if ((free || cancel) && (this.buffer === 'spin' || this.buffer === 'wave') && this.cds[this.buffer].left <= 0) { const b = this.buffer; this.buffer = null; this.skill(b); }
    else if (free && (this.buffer === 'attack' || input.held.has('attack'))) { this.buffer = null; if (this.t > 0.45) this.combo = 0; this.attack(); }
    const mv = moveVec(); let sp = 0;
    if (this.state === 'move' || this.state === 'hit') {
      if (this.state === 'hit' && (mv || this.t > 0.35)) this.set('move');
      if (mv) { sp = PLAYER.speed * this.spd * mv.m; this.yaw = turnTo(this.yaw, Math.atan2(mv.x, mv.z), 13 * dt); } this.speed = damp(this.speed, sp, 14, dt); if (this.speed > 0.15) { const y = mv ? Math.atan2(mv.x, mv.z) : this.yaw; this.pos.x += Math.sin(y) * this.speed * dt; this.pos.z += Math.cos(y) * this.speed * dt; }
      if (this.state === 'move') { if (this.speed > 3.4) A.play('Running_A', { speed: this.speed / 5.6 }); else if (this.speed > 0.4) A.play('Walking_A', { speed: this.speed / 1.8 }); else A.play('Idle'); }
    } else if (this.state === 'attack') {
      const c = COMBO[this.combo]; if (!this.fired && this.t >= c.hit) { this.fired = 1; sfx('swing'); slash(A.root, this.combo); this.strike(c.range, c.arc, c.mult, c.heavy); }
      if (this.t < c.hit) { const d = this.target && !this.target.dead ? dist2(this.pos, this.target.pos) - this.target.r : 9, s = this.target ? (d > 1.5 ? 8 : 0) : 3; this.pos.x += Math.sin(this.yaw) * s * dt; this.pos.z += Math.cos(this.yaw) * s * dt; }
      if (this.t >= c.dur) { this.combo = (this.combo + 1) % COMBO.length; if (this.buffer === 'attack' || input.held.has('attack')) { this.buffer = null; this.attack(); } else this.set('move'); }
    } else if (this.state === 'dodge') { const s = 13.5 * Math.max(0, 1 - this.t / 0.5); this.pos.x += Math.sin(this.yaw) * s * dt; this.pos.z += Math.cos(this.yaw) * s * dt; if (this.t > 0.42) this.set('move'); }
    else if (this.state === 'spin') { this.inv = Math.max(this.inv, 0.05); if (mv) { this.pos.x += mv.x * 3.6 * dt; this.pos.z += mv.z * 3.6 * dt; } if (this.fired < 4 && this.t >= 0.12 + this.fired * 0.24) { this.fired++; ring(this.pos.x, this.pos.z, SKILLS.spin.radius, 0x9fdcff, 0.35, 0.9); sfx('swing'); this.strike(SKILLS.spin.radius, 9, SKILLS.spin.mult, this.fired === 4); } if (this.t > 1.05) this.set('move'); }
    else if (this.state === 'wave') { if (!this.fired && this.t > 0.22) { this.fired = 1; sfx('wave'); this.g.shoot({ x: this.pos.x + Math.sin(this.yaw), y: this.pos.y + 1, z: this.pos.z + Math.cos(this.yaw), yaw: this.yaw, speed: 21, life: SKILLS.wave.range / 21, kind: 'wave', friendly: true, hit: new Set() }); } if (this.t > 0.55) this.set('move'); }
    collide(this.pos, 0.42); this.pos.y = heightAt(this.pos.x, this.pos.z); const vis = A.root.rotation.y; A.root.rotation.y = turnTo(vis, this.yaw, 26 * dt); A.update(dt);
    if (A.sway) { const s = this.state === 'dodge' ? 1.2 : this.speed / PLAYER.speed; this.sw = damp(this.sw || 0, s, 6, dt); A.sway.rotation.x = 0.06 + this.sw * 0.55 + Math.sin(this.g.time * 9) * 0.06 * (0.3 + this.sw); }
  }
}
