import { clamp } from './util.js';
export const isTouch = matchMedia('(pointer: coarse)').matches || /[?&]touch/.test(location.search);
export const input = { keys: new Set(), pressed: new Set(), held: new Set(), jx: 0, jy: 0, yaw: Math.PI, pitch: 0.36, dist: 10.8, sens: 1, ui: 1, enabled: false, onPause: null, onBag: null };
const MAP = { Space: 'dodge', KeyE: 'ult', Digit1: 'ult', Digit3: 'ult', KeyV: 'portal', KeyR: 'potion', KeyF: 'talk', KeyG: 'ride', KeyJ: 'attack', KeyK: 'ult' };
const view = document.getElementById('view'), stick = document.getElementById('stick'), knob = stick.firstElementChild;
const look = (dx, dy, k) => { k *= input.sens; input.yaw -= dx * k; input.pitch = clamp(input.pitch + dy * k, -0.05, 1.25); };
export const clearInput = () => { input.keys.clear(); input.held.clear(); input.pressed.clear(); ptr.clear(); moveId = null; setStick(0, 0); };
const setStick = (x, y) => { input.jx = x; input.jy = y; knob.style.transform = `translate(${x * 42}px,${y * 42}px)`; };
const ptr = new Map(); let moveId = null, ox = 0, oy = 0;
export const looking = () => ptr.size > 0;

addEventListener('keydown', (e) => {
  if (!input.enabled) return;
  if (e.code === 'Escape' || e.code === 'KeyP') { input.onPause?.(); return; }
  if (['KeyI', 'KeyB', 'Tab', 'KeyQ', 'KeyT', 'KeyM', 'KeyC'].includes(e.code)) { e.preventDefault(); e.stopImmediatePropagation(); /* 같은 입력이 '닫기'로도 처리되지 않게 */ if (!e.repeat) input.onBag?.({ KeyQ: 'quest', KeyT: 'talent', KeyM: 'map', KeyC: 'skill' }[e.code] || 'bag'); return; }
  if (/^(Space|Arrow)/.test(e.code)) e.preventDefault();
  input.keys.add(e.code); const a = MAP[e.code]; if (a && !e.repeat) { input.pressed.add(a); input.held.add(a); }
});
addEventListener('keyup', (e) => { input.keys.delete(e.code); input.held.delete(MAP[e.code]); });
addEventListener('blur', () => clearInput());
addEventListener('contextmenu', (e) => { if (e.target.tagName !== 'TEXTAREA') e.preventDefault(); });
const locked = () => document.pointerLockElement === view;
export const lock = () => { if (!isTouch) try { view.requestPointerLock?.()?.catch?.(() => {}); } catch { /* 잠금 불가 환경: 우클릭 드래그로 시점 이동 */ } };
export const unlock = () => { if (locked()) document.exitPointerLock(); };
document.addEventListener('pointerlockchange', () => { if (locked() && !input.enabled) { document.exitPointerLock(); return; } /* 대화·이야기 화면으로 넘어간 뒤 늦게 잠긴 경우 */ if (!locked() && input.enabled) input.onPause?.(); });

view.addEventListener('pointerdown', (e) => {
  if (!input.enabled) return; 
  if (e.pointerType === 'mouse' && !isTouch) { if (!locked()) lock(); if (e.button === 0) { input.pressed.add('attack'); input.held.add('attack'); } else if (locked() && e.button === 2) input.pressed.add('ult'); else ptr.set(e.pointerId, [e.clientX, e.clientY]); return; }
  if (e.clientX < innerWidth * 0.42 && moveId === null) { moveId = e.pointerId; const r = stick.getBoundingClientRect(); ox = r.left + r.width / 2; oy = r.top + r.height / 2; if (Math.hypot(e.clientX - ox, e.clientY - oy) > 80 * input.ui) { ox = e.clientX; oy = e.clientY; } joy(e); }
  else ptr.set(e.pointerId, [e.clientX, e.clientY]);
});
const joy = (e) => { let x = (e.clientX - ox) / (48 * input.ui), y = (e.clientY - oy) / (48 * input.ui); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } setStick(l < 0.15 ? 0 : x, l < 0.15 ? 0 : y); };
addEventListener('pointermove', (e) => {
  if (!input.enabled) return;
  if (locked()) { look(clamp(e.movementX, -150, 150), clamp(e.movementY, -150, 150), 0.0026); return; }
  if (e.pointerId === moveId) joy(e); else if (ptr.has(e.pointerId)) { const p = ptr.get(e.pointerId); look(e.clientX - p[0], e.clientY - p[1], 0.006); p[0] = e.clientX; p[1] = e.clientY; }
});
const up = (e) => { if (e.pointerId === moveId) { moveId = null; setStick(0, 0); } ptr.delete(e.pointerId); if (e.pointerType === 'mouse') input.held.delete('attack'); };
addEventListener('pointerup', up); addEventListener('pointercancel', up);
view.addEventListener('wheel', (e) => { input.dist = clamp(input.dist + Math.sign(e.deltaY) * 0.8, 5, 17); e.preventDefault(); }, { passive: false });
for (const b of document.querySelectorAll('#skills button')) {
  const a = b.dataset.a; b.tabIndex = -1;
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); if (!input.enabled) return; input.pressed.add(a); input.held.add(a); });
  for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, () => input.held.delete(a));
}
export function moveVec() {
  const k = input.keys, has = (...c) => c.some((x) => k.has(x)); let x = input.jx, y = -input.jy;
  if (has('KeyD', 'ArrowRight')) x += 1; if (has('KeyA', 'ArrowLeft')) x -= 1; if (has('KeyW', 'ArrowUp')) y += 1; if (has('KeyS', 'ArrowDown')) y -= 1;
  const l = Math.hypot(x, y); if (l < 0.01) return null; const m = Math.min(1, l), s = Math.sin(input.yaw), c = Math.cos(input.yaw); x /= l; y /= l;
  return { x: s * y - c * x, z: c * y + s * x, m };
}
