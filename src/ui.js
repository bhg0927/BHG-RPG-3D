import * as THREE from 'three';
import { VILLAGE, ARENA, POND, CRYPT, SNOW, SEALS, STAGES, PLAYER, TRIAL, inTrial, FIRE, VENTS, inFire } from './data.js';
import { pathX } from './world.js';
import { inDungeon } from './dungeon.js';
import { firePath, lavaAt } from './fire.js';
import { inSnow, snowPath } from './snow.js';
export const $ = (s) => document.querySelector(s); export const show = (s, v) => $(s).classList.toggle('hide', !v);
const over = $('#over'), o2 = over.getContext('2d'), map = $('#map').getContext('2d'), v = new THREE.Vector3(), nums = []; let bt, tt, W, H;
export function resizeUi() { const r = Math.min(devicePixelRatio, 2); W = innerWidth; H = innerHeight; over.width = W * r; over.height = H * r; o2.setTransform(r, 0, 0, r, 0, 0); }
export function banner(a, b = '', ms = 2600) { const e = $('#banner'); e.textContent = a; const s = document.createElement('small'); s.textContent = b; e.append(s); e.classList.add('on'); clearTimeout(bt); bt = setTimeout(() => e.classList.remove('on'), ms); }
export function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 1800); }
export const number = (p, y, text, color, big) => { if (nums.length > 60) nums.shift(); nums.push({ x: p.x + (Math.random() - 0.5) * 0.8, y, z: p.z, text, color, big, t: 0 }); };
export const clearNumbers = () => { nums.length = 0; };
const last = {}; const set = (k, val, fn) => { if (last[k] !== val) { last[k] = val; fn(val); } };
export function skillIcons(p) { if (last.cls === p.cls) return; last.cls = p.cls; for (const k of ['spin', 'wave', 'ult']) $(`[data-a=${k}] em`).textContent = p.sk[k].icon; $('[data-a=attack] em').textContent = p.C.icon; }
export function hud(p, st, cds, boss, side = '', trial = null) {
  set('ult', p.lv >= PLAYER.ultLevel, (x) => show('[data-a=ult]', x));
  set('side', side, (x) => { $('#side').textContent = x; }); 
  const bar = (s, a, b) => set(s, Math.ceil(a) + '/' + b, (t) => { $(s + ' i').style.transform = `scaleX(${Math.max(0, a / b)})`; const sp = $(s + ' span'); if (sp) sp.textContent = t; });
  bar('.hp', p.hp, p.maxHp); bar('.mp', p.mp, p.maxMp); set('xp', p.exp / p.need, (x) => { $('.xp i').style.transform = `scaleX(${x})`; }); set('lv', p.lv, (x) => { $('#lv').textContent = x; }); set('pot', p.potions, (x) => { $('#pot').textContent = x; });
  const q = STAGES[st.stage]; set('q', trial ? `시련 ${trial.wave || 1}단계|${trial.text()}` : q.title + '|' + q.text + (q.kills ? ` (${Math.min(st.kills, q.kills)}/${q.kills})` : q.level ? ` (현재 ${p.lv})` : q.seals ? ` (${(st.seals || []).length}/3)` : q.vents ? ` (${(st.vents || []).length}/3)` : ''), (x) => { const [a, b] = x.split('|'); $('#quest b').textContent = a; $('#quest span').textContent = b; });
  for (const [k, c] of Object.entries(cds)) set('cd' + k, Math.round((c.left / c.max) * 50) * 2, (x) => { $(`[data-a=${k}] i`).style.setProperty('--p', x + '%'); });
  for (const k of ['spin', 'wave', 'ult']) set('low' + k, p.mp < p.sk[k].mp, (x) => $(`[data-a=${k}]`).classList.toggle('low', x));
  set('boss', !!boss, (x) => show('#boss', x)); if (boss) { set('bn', boss.def.name, (x) => { $('#boss b').textContent = x; }); set('bh', Math.max(0, boss.hp / boss.maxHp), (x) => { $('#boss i').style.transform = `scaleX(${x})`; }); }
}
const proj = (cam, x, y, z) => { v.set(x, y, z).project(cam); return v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 ? [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H] : null; };
function text(t, x, y, size, color, w = 700) { o2.font = `${w} ${size}px "Malgun Gothic","Apple SD Gothic Neo",sans-serif`; o2.textAlign = 'center'; o2.lineWidth = 4; o2.lineJoin = 'round'; o2.strokeStyle = 'rgba(20,14,24,.85)'; o2.strokeText(t, x, y); o2.fillStyle = color; o2.fillText(t, x, y); }
export function overlay(cam, dt, enemies, npcs, pos, stage) {
  o2.clearRect(0, 0, W, H);
  for (const e of enemies) {
    if (e.boss || e.dead) continue; const d = Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z); if (d > 18) continue; const s = proj(cam, e.pos.x, e.pos.y + (e.def.h || 2.65) * e.def.scale, e.pos.z); if (!s) continue;
    if (e.state === 'windup') text('!', s[0], s[1] - 22, 28, '#ff5136', 900);
    if (e.hp < e.maxHp || d < 11) { text(`Lv.${e.lv} ${e.def.name}`, s[0], s[1] - 7, 12, e.lv > stage.lv + 1 ? '#ff9a80' : '#f6f0e2', 600); o2.fillStyle = 'rgba(15,12,20,.8)'; o2.fillRect(s[0] - 29, s[1] - 1, 58, 7); o2.fillStyle = '#cf4438'; o2.fillRect(s[0] - 28, s[1], 56 * Math.max(0, e.hp / e.maxHp), 5); }
  }
  for (const n of npcs) { if (Math.hypot(n.x - pos.x, n.z - pos.z) > 22) continue; const s = proj(cam, n.x, n.y + 2.55, n.z); if (s) { text(n.name, s[0], s[1], 14, '#ffe2a0', 700); if (n.mark) text(n.mark, s[0], s[1] - 20, 30, '#ffcf4a', 900); } }
  for (let i = nums.length - 1; i >= 0; i--) { const n = nums[i]; n.t += dt; if (n.t > 0.85) { nums.splice(i, 1); continue; } const s = proj(cam, n.x, n.y + n.t * 1.4, n.z); if (!s) continue; o2.globalAlpha = Math.min(1, (0.85 - n.t) * 4); text(n.text, s[0], s[1], (n.big ? 30 : 21) * (1 + Math.max(0, 0.12 - n.t) * 4), n.color, 800); o2.globalAlpha = 1; }
}
export function minimap(p, yaw, enemies, npcs, goal, dun, marks) {
  const c = map, k = 3.1; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#5f7f45'; c.fillRect(0, 0, 300, 300); c.translate(150, 150); c.scale(k, k); c.translate(-p.x, -p.z);
  const dot = (x, z, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, z, r, 0, 7); c.fill(); };
  const under = inDungeon(p.x); if (inTrial(p)) { c.fillStyle = '#17131f'; c.fillRect(p.x - 99, p.z - 99, 198, 198); dot(TRIAL.x, TRIAL.z, TRIAL.r, '#5b5470'); dot(TRIAL.exit.x, TRIAL.exit.z, 1.8, '#a9c8ff'); } else if (inFire(p)) { c.fillStyle = '#4a393b'; c.fillRect(p.x - 99, p.z - 99, 198, 198); c.fillStyle = '#ff7a2a'; const u = Math.round(p.x / 3) * 3, w = Math.round(p.z / 3) * 3; for (let x = u - 48; x <= u + 48; x += 3) for (let z = w - 48; z <= w + 48; z += 3) if (lavaAt({ x, z })) c.fillRect(x - 1.5, z - 1.5, 3.1, 3.1); c.strokeStyle = '#a08a7a'; c.lineWidth = 3.5; c.beginPath(); for (let z = FIRE.z + 44; z > FIRE.z - 48; z -= 4) c.lineTo(firePath(z), z); c.stroke(); dot(FIRE.camp.x, FIRE.camp.z, 9, '#a98d62'); dot(FIRE.arena.x, FIRE.arena.z, 17, '#2e2430'); } else if (under) { c.fillStyle = '#17131f'; c.fillRect(p.x - 99, p.z - 99, 198, 198); dun.drawMap(c); } else if (inSnow(p.x)) { c.fillStyle = '#c3d3e2'; c.fillRect(p.x - 99, p.z - 99, 198, 198); c.strokeStyle = '#988f8a'; c.lineWidth = 3.5; c.beginPath(); for (let z = 44; z > -48; z -= 4) c.lineTo(snowPath(z), z); c.stroke(); dot(SNOW.x + 27, 24, 11, '#8cc8e6'); dot(SNOW.camp.x, SNOW.camp.z, 9, '#a98d62'); dot(SNOW.arena.x, SNOW.arena.z, 17, '#6f8fb8'); } else {
  c.fillStyle = '#5c5850'; c.fillRect(-90, -140, 180, 92); dot(POND.x, POND.z, 9, '#4d96ad'); c.strokeStyle = '#c0a171'; c.lineWidth = 3.5; c.beginPath(); for (let z = 46; z > -60; z -= 4) c.lineTo(pathX(z), z); c.stroke(); dot(VILLAGE.x, VILLAGE.z, 20, '#a98d62'); dot(ARENA.x, ARENA.z, 17, '#463f52'); dot(CRYPT.x, CRYPT.z, 4, '#463f52'); }
  for (const m of marks) dot(m.x, m.z, 1.7, m.c);
  for (const e of enemies) if (!e.dead) dot(e.pos.x, e.pos.z, e.boss ? 3 : 1.5, e.boss ? '#b56bff' : '#e8503f'); for (const n of npcs) dot(n.x, n.z, 1.6, '#ffe2a0');
  c.setTransform(1, 0, 0, 1, 150, 150);
  if (goal) { let x = (goal.x - p.x) * k, y = (goal.z - p.z) * k; const l = Math.hypot(x, y); if (l > 128) { x *= 128 / l; y *= 128 / l; } c.fillStyle = '#ffcf4a'; c.strokeStyle = '#3a2a10'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - 13); c.lineTo(x + 10, y); c.lineTo(x, y + 13); c.lineTo(x - 10, y); c.closePath(); c.stroke(); c.fill(); }
  c.rotate(Math.PI - yaw); c.fillStyle = '#fff'; c.strokeStyle = '#222'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -14); c.lineTo(10, 11); c.lineTo(0, 5); c.lineTo(-10, 11); c.closePath(); c.stroke(); c.fill();
}
