// 지역을 잇는 고갯길: 들판 양옆 산줄기를 S자로 뚫고 지나간다. 관문은 이야기 진행에 따라 열린다
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, vmat } from './geo.js';
import { smooth, clamp } from './util.js';
import { FIELD, GATES, REGION, AWAY, VILLAGE } from './data.js';

export const IN = FIELD.x, OUT = REGION.near, FAR = REGION.far; // 고갯길 시작·끝, 지역 바깥 끝(들판 중심에서 잰 거리)
const HALF = 5, BEND = 9, DOOR = IN + 3.5, W = (Math.PI * 2) / (OUT - IN);
export const gateOf = (x) => (x < 0 ? GATES.west : GATES.east);
const turn = (u) => clamp((u - IN) * W, 0, Math.PI * 2);
export const passZ = (g, u) => g.z + BEND * Math.sin(turn(u));
const lean = (u) => (u > IN && u < OUT ? Math.hypot(1, BEND * W * Math.cos((u - IN) * W)) : 1);
export function passDist(x, z) { const u = Math.abs(x); return u < IN - 12 || u > OUT + 12 ? 99 : Math.abs(z - passZ(gateOf(x), u)) / lean(u); }
// 고갯길 양옆은 높은 벽, 가운데는 길
export const cut = (x, z) => smooth(HALF + 0.5, HALF + 9, passDist(x, z));
export const passRoad = (g) => { const l = []; for (let u = IN - 6; u <= OUT + 6; u += 4) l.push([g.side * u, passZ(g, u)]); return l; };

// 걸을 수 있는 범위로 되돌린다
export function confine(p) {
  const g = gateOf(p.x); let u = Math.abs(p.x);
  if (u > IN && u < OUT) {
    const c = passZ(g, u), half = HALF * lean(u), d = p.z - c, over = Math.abs(d) - half;
    if (over > 0) { if (Math.min(u - IN, OUT - u) < over) u = u - IN < OUT - u ? IN : OUT; else p.z = c + Math.sign(d) * half; }
    if (!g.open && Math.abs(u - DOOR) < 0.9) u = u < DOOR ? DOOR - 0.9 : DOOR + 0.9;
    p.x = g.side * u; if (u > IN && u < OUT) return;
  }
  if (u <= IN) p.z = clamp(p.z, FIELD.north, FIELD.south); else { p.x = g.side * Math.min(u, FAR); p.z = clamp(p.z, REGION.north, REGION.south); }
}
// 목표가 산 너머에 있으면 고갯길을 따라가는 다음 지점을 알려 준다
export function route(p, t) {
  if (!t || p.x > AWAY || p.z > AWAY) return t; const u = Math.abs(p.x), v = Math.abs(t.x), same = (p.x < 0) === (t.x < 0); if ((u <= IN && v <= IN) || (u >= OUT && v >= OUT && same)) return t;
  const g = gateOf(u > IN ? p.x : t.x), out = v > IN && same, n = (q) => ({ x: g.side * q, z: passZ(g, q) });
  if (Math.hypot(p.x - VILLAGE.x, p.z - VILLAGE.z) < VILLAGE.r) return { x: 0, z: VILLAGE.z - VILLAGE.r - 3 }; // 마을 안에서는 울타리에 막히지 않게 북문부터 안내한다
  if (u <= IN) return u > IN - 10 && Math.abs(p.z - g.z) < 4.5 ? n(IN + 5) : n(IN - 5); if (u >= OUT) return u < OUT + 10 && Math.abs(p.z - g.z) < 4.5 ? n(OUT - 5) : n(OUT + 5); return n(out ? u + 5 : u - 5);
}

export function buildGates(scene, boxes, height) {
  const doors = Object.values(GATES).map((g) => {
    const x = g.side * DOOR, z = passZ(g, DOOR), y = height(x, z), S1 = 0x86817a, S2 = 0x6d6862, p = [], a = Math.atan2(BEND * W, 1) * g.side * 0.6, f = new THREE.Group();
    for (const s of [-1, 1]) { p.push(box(3, 8, 3, S1, 0, 3, s * 5.6), box(3.5, 0.6, 3.5, S2, 0, 7.2, s * 5.6)); for (const [i, k] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) p.push(box(0.8, 0.9, 0.8, S1, i * 1.25, 7.9, s * 5.6 + k * 1.25)); p.push(box(0.12, 2.6, 1.3, g.color, -g.side * 1.58, 4.6, s * 5.6)); }
    p.push(box(2.2, 1.5, 9, S2, 0, 6.3, 0), box(2.6, 0.4, 9, S1, 0, 7.2, 0)); const m = new THREE.Mesh(mergeGeometries(p), vmat()); m.castShadow = m.receiveShadow = true; f.add(m);
    const b = []; for (let i = -4; i <= 4; i++) b.push(cyl(0.1, 0.1, 6, 5, 0x3d3a40, 0, 3, i * 0.95)); for (const h of [1, 2.8, 4.6]) b.push(box(0.16, 0.22, 8.4, 0x4a3426, 0, h, 0));
    const door = new THREE.Mesh(mergeGeometries(b), vmat()); door.castShadow = true; f.add(door); f.position.set(x, y, z); f.rotation.y = a; scene.add(f);
    for (const s of [-1, 1]) boxes.push({ x: x + Math.sin(a) * s * 5.6, z: z + Math.cos(a) * s * 5.6, hx: 1.55, hz: 1.55, c: Math.cos(a), s: Math.sin(a), h: y + 8 }); return { g, door };
  });
  return (dt) => { for (const { g, door } of doors) { door.position.y += ((g.open ? 5.2 : 0) - door.position.y) * Math.min(1, dt * 1.5); door.visible = door.position.y < 5; } };
}
