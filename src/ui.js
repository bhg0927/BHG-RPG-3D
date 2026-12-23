import * as THREE from 'three';
import { ISLES, BRIDGES } from './star.js';
import { SKILLS, VILLAGE, ARENA, POND, CRYPT, SNOW, SEALS, STAGES, PLAYER, TRIAL, inTrial, FIRE, VENTS, inFire, STAR, inStar } from './data.js';
import { pathX } from './world.js';
import { inDungeon } from './dungeon.js';
import { firePath, lavaAt } from './fire.js';
import { inSnow, snowPath } from './snow.js';
import { icon, itemIcon } from './icons.js';
import { RARITY } from './items.js';
export const $ = (s) => document.querySelector(s); export const show = (s, v) => $(s).classList.toggle('hide', !v);
const over = $('#over'), o2 = over.getContext('2d'), map = $('#map').getContext('2d'), v = new THREE.Vector3(), nums = []; let bt, tt, W, H;
export function resizeUi() { const r = Math.min(devicePixelRatio, 2); W = innerWidth; H = innerHeight; over.width = W * r; over.height = H * r; o2.setTransform(r, 0, 0, r, 0, 0); }
// 큰 제목: 앞 제목이 1초도 안 됐으면 기다렸다가 이어서 보여 준다(레벨 업과 의뢰 알림이 겹칠 때)
let bAt = -9e9, bWait = [], bTimer = 0;
const bNext = () => { bTimer = 0; bWait = bWait.filter((q) => performance.now() - q[3] < 5000); const q = bWait.shift(); if (q) paintBanner(q[0], q[1], q[2]); if (bWait.length) bTimer = setTimeout(bNext, 1000); };
export function banner(a, b = '', ms = 2600) { const now = performance.now(), left = bAt + 1000 - now; if (left <= 0 && !bTimer) { paintBanner(a, b, ms); return; } bWait = [...bWait, [a, b, ms, now]].slice(-3); bTimer ||= setTimeout(bNext, Math.max(0, left)); }
function paintBanner(a, b, ms) { bAt = performance.now(); const e = $('#banner'); e.textContent = a; const s = document.createElement('small'); s.textContent = b; e.append(s); e.classList.add('on'); clearTimeout(bt); bt = setTimeout(() => e.classList.remove('on'), ms); }
export function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => e.classList.remove('on'), 1800); }
// 얻은 장비: 그림과 이름을 한 줄씩 쌓아 보여 준다
export function loot(it, p, note = '') {
  const box = $('#loot'), e = document.createElement('div'), t = document.createElement('p'), n = document.createElement('small'); e.className = `r${it.r}`; e.innerHTML = itemIcon(it, p.cls); t.textContent = it.n.replace('장검', p.C.weapon); t.style.color = RARITY[it.r].color; n.textContent = note || `${RARITY[it.r].name} 장비 획득`; t.append(n); e.append(t); box.append(e);
  while (box.childElementCount > 3) box.firstChild.remove(); setTimeout(() => e.classList.add('out'), 3600); setTimeout(() => e.remove(), 4000);
}
export const number = (p, y, text, color, big) => { if (nums.length > 60) nums.shift(); nums.push({ x: p.x + (Math.random() - 0.5) * 0.8, y, z: p.z, text, color, big, t: 0 }); };
export const clearNumbers = () => { nums.length = 0; };
const last = {}; const set = (k, val, fn) => { if (last[k] !== val) { last[k] = val; fn(val); } };
export function skillIcons(p) { const id = [p.cls, p.main, p.sk.spin.id, p.sk.wave.id].join(); if (last.build === id) return; last.build = id; for (const k of ['spin', 'wave', 'ult']) $(`[data-a=${k}] em`).innerHTML = icon(p.sk[k].icon); $('[data-a=attack] em').innerHTML = icon(SKILLS[p.main].icon); for (const [k, n] of [['attack', SKILLS[p.main].name], ['spin', p.sk.spin.name], ['wave', p.sk.wave.name], ['ult', p.sk.ult.name]]) $(`[data-a=${k}]`).setAttribute('aria-label', n); }
export function hud(p, st, cds, boss, side = '', trial = null) {
  set('ult', p.lv >= PLAYER.ultLevel, (x) => show('[data-a=ult]', x));
  set('side', side, (x) => { $('#side').textContent = x; }); 
  const bar = (s, a, b) => set(s, Math.ceil(a) + '/' + b, (t) => { for (const x of document.querySelectorAll(`#stat ${s} i,#stat ${s} s`)) x.style.transform = `scaleX(${Math.max(0, a / b)})`; const sp = $(s + ' span'); if (sp) sp.textContent = t; });
  bar('.hp', p.hp, p.maxHp); bar('.mp', p.mp, p.maxMp); set('dry', !p.runesOn, (x) => { $('.mp').classList.toggle('dry', x); $('[data-a=attack]').classList.toggle('dry', x); }); set('weak', !p.dead && p.hp < p.maxHp * 0.3, (x) => $('#stat').classList.toggle('weak', x)); set('xp', p.exp / p.need, (x) => { $('.xp i').style.transform = `scaleX(${x})`; }); set('lv', p.lv, (x) => { $('#lv').textContent = x; }); set('pot', p.potions, (x) => { $('#pot').textContent = x; });
  const q = STAGES[st.stage]; set('q', trial ? `${trial.title()}|${trial.text()}` : q.title + '|' + q.text + (q.kills ? ` (${Math.min(st.kills, q.kills)}/${q.kills})` : q.level ? ` (현재 ${p.lv})` : q.seals ? ` (${(st.seals || []).length}/3)` : q.lamps ? ` (${(st.lamps || []).length}/3)` : q.vents ? ` (${(st.vents || []).length}/3)` : ''), (x) => { const [a, b] = x.split('|'); $('#quest b').textContent = a; $('#quest span').textContent = b; });
  for (const [k, c] of Object.entries(cds)) set('cd' + k, Math.round((c.left / c.max) * 50) * 2, (x) => { const i = $(`[data-a=${k}] i`); i.style.setProperty('--p', x + '%'); i.parentNode.classList.toggle('wait', x > 0); }), set('cs' + k, c.max > 1.5 && c.left > 0 ? Math.ceil(c.left) : '', (x) => { $(`[data-a=${k}] i`).dataset.s = x; });
  for (const k of ['spin', 'wave', 'ult']) set('low' + k, p.mp < p.sk[k].mp, (x) => $(`[data-a=${k}]`).classList.toggle('low', x));
  set('boss', !!boss, (x) => show('#boss', x)); if (boss) { set('bn', boss.def.name, (x) => { $('#boss b').textContent = x; }); set('bh', Math.max(0, boss.hp / boss.maxHp), (x) => { for (const e of document.querySelectorAll('#boss i,#boss s')) e.style.transform = `scaleX(${x})`; }); }
}
const proj = (cam, x, y, z) => { v.set(x, y, z).project(cam); return v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 ? [(v.x * 0.5 + 0.5) * W, (-v.y * 0.5 + 0.5) * H] : null; };
function text(t, x, y, size, color, w = 700) { o2.font = `${w} ${size}px AshUI,"Malgun Gothic","Apple SD Gothic Neo",sans-serif`; o2.textAlign = 'center'; o2.lineWidth = 4; o2.lineJoin = 'round'; o2.strokeStyle = 'rgba(20,14,24,.85)'; o2.strokeText(t, x, y); o2.fillStyle = color; o2.fillText(t, x, y); }
const WARN = ['crouch', 'raise', 'sting', 'erupt', 'fuse', 'strike', 'aim'];
export function overlay(cam, dt, enemies, npcs, pos, stage) {
  o2.clearRect(0, 0, W, H);
  for (const e of enemies) {
    if (e.boss || e.dead) continue; const d = Math.hypot(e.pos.x - pos.x, e.pos.z - pos.z); if (d > 18) continue; const s = proj(cam, e.pos.x, e.pos.y + (e.def.h || 2.65) * e.def.scale, e.pos.z); if (!s) continue;
    if (e.state === 'windup' || WARN.includes(e.state)) text('!', s[0], s[1] - 22, 28, '#ff5136', 900);
    [[e.burnT, '#ff8a2b'], [e.chill, '#9fe0ff'], [e.shock, '#ffe97a']].filter((q) => q[0] > 0).forEach((q, i) => { o2.fillStyle = q[1]; o2.beginPath(); o2.arc(s[0] + 36 + i * 9, s[1] + 2.5, 3.5, 0, 7); o2.fill(); });
    if (e.hp < e.maxHp || d < 11) { text(`Lv.${e.lv} ${e.def.name}`, s[0], s[1] - 7, 12, e.lv > stage.lv + 1 ? '#ff9a80' : '#f6f0e2', 600); o2.fillStyle = 'rgba(15,12,20,.8)'; o2.fillRect(s[0] - 29, s[1] - 1, 58, 7); o2.fillStyle = '#cf4438'; o2.fillRect(s[0] - 28, s[1], 56 * Math.max(0, e.hp / e.maxHp), 5); }
  }
  for (const n of npcs) { if (Math.hypot(n.x - pos.x, n.z - pos.z) > 22) continue; const s = proj(cam, n.x, n.y + 2.55, n.z); if (s) { text(n.name, s[0], s[1], 14, '#ffe2a0', 700); if (n.mark) text(n.mark, s[0], s[1] - 20, 30, '#ffcf4a', 900); } }
  for (let i = nums.length - 1; i >= 0; i--) { const n = nums[i]; n.t += dt; if (n.t > 0.85) { nums.splice(i, 1); continue; } const s = proj(cam, n.x, n.y + n.t * 1.4, n.z); if (!s) continue; o2.globalAlpha = Math.min(1, (0.85 - n.t) * 4); text(n.text, s[0], s[1], (n.big ? 30 : 21) * (1 + Math.max(0, 0.12 - n.t) * 4), n.color, 800); o2.globalAlpha = 1; }
}
// ctr=그림 중심, k=배율, lim=목표 표시를 가장자리에 묶는 거리
function paintMap(c, S, ctr, k, lim, p, yaw, enemies, npcs, goal, dun, marks, wps) {
  const R = S / k / 2 + 4, H = S / 2; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#5f7f45'; c.fillRect(0, 0, S, S); c.translate(H, H); c.scale(k, k); c.translate(-ctr.x, -ctr.z);
  const dot = (x, z, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, z, r, 0, 7); c.fill(); }, back = (col) => { c.fillStyle = col; c.fillRect(ctr.x - R, ctr.z - R, R * 2, R * 2); };
  const road = (f, a, b) => { c.lineWidth = 3.5; c.beginPath(); for (let z = a; z > b; z -= 4) c.lineTo(f(z), z); c.stroke(); };
  if (inTrial(p)) { back('#17131f'); dot(TRIAL.x, TRIAL.z, TRIAL.r, '#5b5470'); dot(TRIAL.exit.x, TRIAL.exit.z, 1.8, '#a9c8ff'); }
  else if (inStar(p)) { back('#17132c'); c.strokeStyle = '#6b6590'; c.lineWidth = 4.6; for (const q of BRIDGES) { c.beginPath(); c.moveTo(q.a.x, q.a.z); c.lineTo(q.b.x, q.b.z); c.stroke(); } for (const s of ISLES) dot(s.x, s.z, s.r, '#6b6590'); dot(STAR.camp.x, STAR.camp.z, 7, '#a98d62'); dot(STAR.arena.x, STAR.arena.z, 15, '#3f3a5a'); dot(STAR.exit.x, STAR.exit.z, 1.8, '#a9c8ff'); }
  else if (inFire(p)) { back('#4a393b'); c.fillStyle = '#ff7a2a'; const u = Math.round(ctr.x / 3) * 3, w = Math.round(ctr.z / 3) * 3, n = Math.ceil(R / 3) * 3; for (let x = u - n; x <= u + n; x += 3) if (Math.abs(x - FIRE.x) < 52) for (let z = w - n; z <= w + n; z += 3) if (lavaAt({ x, z })) c.fillRect(x - 1.5, z - 1.5, 3.1, 3.1); c.strokeStyle = '#a08a7a'; road(firePath, FIRE.z + 44, FIRE.z - 48); dot(FIRE.camp.x, FIRE.camp.z, 9, '#a98d62'); dot(FIRE.arena.x, FIRE.arena.z, 17, '#2e2430'); }
  else if (inDungeon(p.x)) { back('#17131f'); dun.drawMap(c); }
  else if (inSnow(p.x)) { back('#c3d3e2'); c.strokeStyle = '#988f8a'; road(snowPath, 44, -48); dot(SNOW.x + 27, 24, 11, '#8cc8e6'); dot(SNOW.camp.x, SNOW.camp.z, 9, '#a98d62'); dot(SNOW.arena.x, SNOW.arena.z, 17, '#6f8fb8'); }
  else { c.fillStyle = '#5c5850'; c.fillRect(-90, -140, 180, 92); dot(POND.x, POND.z, 9, '#4d96ad'); c.strokeStyle = '#c0a171'; road(pathX, 46, -60); dot(VILLAGE.x, VILLAGE.z, 20, '#a98d62'); dot(ARENA.x, ARENA.z, 17, '#463f52'); dot(CRYPT.x, CRYPT.z, 4, '#463f52'); }
  for (const w of wps) dot(w.x, w.z, 2, '#7cc4ff'); for (const m of marks) dot(m.x, m.z, 1.7, m.c);
  for (const e of enemies) if (!e.dead) dot(e.pos.x, e.pos.z, e.boss ? 3 : 1.5, e.boss ? '#b56bff' : '#e8503f'); for (const n of npcs) dot(n.x, n.z, 1.6, '#ffe2a0');
  c.setTransform(1, 0, 0, 1, H, H);
  if (goal) { let x = (goal.x - ctr.x) * k, y = (goal.z - ctr.z) * k; const l = Math.hypot(x, y); if (l > lim) { x *= lim / l; y *= lim / l; } c.fillStyle = '#ffcf4a'; c.strokeStyle = '#3a2a10'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - 13); c.lineTo(x + 10, y); c.lineTo(x, y + 13); c.lineTo(x - 10, y); c.closePath(); c.stroke(); c.fill(); }
  c.translate((p.x - ctr.x) * k, (p.z - ctr.z) * k); c.rotate(Math.PI - yaw); c.fillStyle = '#fff'; c.strokeStyle = '#222'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, -14); c.lineTo(10, 11); c.lineTo(0, 5); c.lineTo(-10, 11); c.closePath(); c.stroke(); c.fill();
}
export const minimap = (p, yaw, enemies, npcs, goal, dun, marks, wps) => paintMap(map, 300, p, 3.1, 128, p, yaw, enemies, npcs, goal, dun, marks, wps);
export function bigMap(cv, p, yaw, enemies, npcs, goal, dun, marks, wps) {
  const area = inTrial(p) ? [TRIAL, 60, '시련의 제단'] : inStar(p) ? [{ x: STAR.x, z: STAR.z - 13 }, 164, '별무덤'] : inFire(p) ? [{ x: FIRE.x, z: FIRE.z - 9 }, 164, '잿불 협곡'] : inDungeon(p.x) ? [{ x: 406, z: -58 }, 160, '잊힌 납골당'] : inSnow(p.x) ? [{ x: SNOW.x, z: -9 }, 164, '서리 고개'] : [{ x: 0, z: -9 }, 172, '새벽 들판'];
  const S = cv.width, c = cv.getContext('2d'), k = S / area[1], [q] = area; paintMap(c, S, q, k, S * 0.47, p, yaw, enemies, npcs, goal, dun, marks, wps); c.setTransform(1, 0, 0, 1, 0, 0); c.font = `700 ${S / 28}px AshUI,"Malgun Gothic","Apple SD Gothic Neo",sans-serif`; c.textAlign = 'center'; c.lineWidth = 5; c.lineJoin = 'round'; c.strokeStyle = 'rgba(20,14,24,.9)';
  for (const w of wps) { const x = (w.x - q.x) * k + S / 2, y = (w.z - q.z) * k + S / 2; if (x < 0 || y < 0 || x > S || y > S) continue; c.strokeText(w.name, x, y - 14); c.fillStyle = '#d7ecff'; c.fillText(w.name, x, y - 14); } return area[2];
}
