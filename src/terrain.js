// 넓은 지형을 다루는 공용 도구: 구역 단위 지형, 보이지 않는 구역 숨기기, 구역별 충돌 목록
import * as THREE from 'three';
import { std } from './geo.js';
import { groundMat } from './look.js';
import { clamp } from './util.js';

// ── 구역 숨기기 ── 화면 밖은 엔진이 알아서 빼므로, 여기서는 안개에 완전히 가려진 구역과 far 보다 먼 구역을 숨긴다
const cells = [], V = new THREE.Vector3();
export function addCell(m, root, far = 0) { m.updateMatrix(); m.matrixAutoUpdate = false; const s = m.boundingSphere || m.geometry.boundingSphere; cells.push({ m, root, far, c: s.center, r: s.radius }); }
export function cullCells(cam, pos, fogFar) {
  cam.getWorldDirection(V); const { x: ex, y: ey, z: ez } = cam.position;
  for (const { m, root, far, c, r } of cells) if (root.visible) m.visible = (c.x - ex) * V.x + (c.y - ey) * V.y + (c.z - ez) * V.z - r < fogFar && (!far || Math.hypot(c.x - pos.x, c.z - pos.z) - r < far);
}

// ── 지형 ── o = { x, z: 중심, w, d: 크기, nx, nz: 칸 수 }, paint(색, x, z) 는 삼각형마다 한 번 불린다
// road(x, z): 길까지의 거리. 길 안팎의 색을 따로 담아 두고 경계는 땅 재질이 그린다
const PART = 30; // 한 구역의 칸 수(한 변)
export function buildTerrain(root, o, height, paint, road) {
  const { nx, nz } = o, dx = o.w / nx, dz = o.d / nz, W = nx + 1, n = W * (nz + 1), P = new Float32Array(n * 3), N = new Float32Array(n * 3), A = new Float32Array(n * 3), B = new Float32Array(n * 3), Q = new Float32Array(n), c = new THREE.Color(), mat = groundMat(std(0xffffff, { vertexColors: true, flatShading: false }), true, o.wild);
  for (let j = 0, i = 0; j <= nz; j++) for (let k = 0; k <= nx; k++, i++) { const x = o.x + k * dx - o.w / 2, z = o.z + j * dz - o.d / 2; P[i * 3] = x; P[i * 3 + 1] = height(x, z); P[i * 3 + 2] = z; Q[i] = road(x, z); forced = 14; paint(c, x, z); c.toArray(A, i * 3); if (Q[i] < 8) { forced = 0; paint(c, x, z); } c.toArray(B, i * 3); forced = -1; }
  const y = (k, j) => P[(Math.min(nz, Math.max(0, j)) * W + Math.min(nx, Math.max(0, k))) * 3 + 1], v = new THREE.Vector3();
  for (let j = 0, i = 0; j <= nz; j++) for (let k = 0; k <= nx; k++, i++) v.set((y(k - 1, j) - y(k + 1, j)) / (2 * dx), 1, (y(k, j - 1) - y(k, j + 1)) / (2 * dz)).normalize().toArray(N, i * 3);
  for (let b = 0; b < nz; b += PART) for (let a = 0; a < nx; a += PART) {
    const w = Math.min(PART, nx - a) + 1, d = Math.min(PART, nz - b) + 1, g = new THREE.BufferGeometry(), idx = [], cut = (src, s) => { const t = new Float32Array(w * d * s); for (let j = 0; j < d; j++) { const i = ((b + j) * W + a) * s; t.set(src.subarray(i, i + w * s), j * w * s); } return new THREE.BufferAttribute(t, s); };
    for (let j = 0; j < d - 1; j++) for (let k = 0; k < w - 1; k++) { const q = j * w + k; idx.push(q, q + w, q + 1, q + w, q + w + 1, q + 1); }
    for (const [name, src, s] of [['position', P, 3], ['normal', N, 3], ['color', A, 3], ['aRoadC', B, 3], ['aRoad', Q, 1]]) g.setAttribute(name, cut(src, s)); g.setIndex(idx); g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; root.add(m); addCell(m, root);
  }
}

// ── 충돌 목록 ── 칸마다 근처 장애물만 담아 둔다. 맵이 넓어져도 한 번에 검사하는 수가 늘지 않는다
const SIZE = 8, NONE = [];
export class Grid {
  // reach: 이 거리 안에 있는 것까지 찾는다. 충돌에서는 움직이는 쪽의 반지름보다 커야 한다
  constructor(items, reach = 4) { this.map = new Map(); for (const o of items) { const r = (o.r ?? Math.hypot(o.hx, o.hz)) + reach; for (let i = Math.floor((o.x - r) / SIZE); i <= Math.floor((o.x + r) / SIZE); i++) for (let j = Math.floor((o.z - r) / SIZE); j <= Math.floor((o.z + r) / SIZE); j++) { const k = i * 65536 + j; if (!this.map.has(k)) this.map.set(k, []); this.map.get(k).push(o); } } }
  near(x, z) { return this.map.get(Math.floor(x / SIZE) * 65536 + Math.floor(z / SIZE)) || NONE; }
}

// ── 길 ── 꺾은선 목록에서 가장 가까운 길까지의 거리(14m까지만 잰다)
let forced = -1; // 땅 색을 구할 때만 '길 위' 또는 '길 밖'이라고 답하게 한다
export const offRoad = (paint) => (c, x, z) => { forced = 14; paint(c, x, z); forced = -1; };
export function roadNet(lines) {
  const segs = new Grid(lines.flatMap((l) => l.slice(1).map((b, i) => { const a = l[i], dx = b[0] - a[0], dz = b[1] - a[1], q = Math.hypot(dx, dz); return { x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2, r: q / 2, ax: a[0], az: a[1], dx, dz, q: q * q }; })), 14);
  return (x, z) => { if (forced >= 0) return forced; let d = 14; for (const s of segs.near(x, z)) { const t = clamp(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.q, 0, 1); d = Math.min(d, Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t)); } return d; };
}

// ── 지도 그림 ── 실제 땅 색과 높이로 지역마다 한 번만 그린다
export const MAPS = [];
export function drawMap(o, height, paint, liquid, trees, leaf) {
  const k = 0.8, w = Math.round(o.w * k), d = Math.round(o.d * k), cv = document.createElement('canvas'), c = cv.getContext('2d'), im = c.createImageData(w, d), q = new THREE.Color(); cv.width = w; cv.height = d; let i = 0, up = [];
  for (let b = 0; b < d; b++) { const row = []; for (let a = 0; a < w; a++) {
    const x = o.x + (a + 0.5) / k, z = o.z + (b + 0.5) / k, h = (row[a] = height(x, z)), f = liquid(x, z, h); if (f) q.set(f); else { paint(q, x, z); q.multiplyScalar(clamp(1 + (h - (a && b ? up[a - 1] : h)) * -0.3, 0.6, 1.4)); }
    const v = q.getHex(); im.data[i++] = v >> 16; im.data[i++] = (v >> 8) & 255; im.data[i++] = v & 255; im.data[i++] = 255;
  } up = row; }
  c.putImageData(im, 0, 0); c.fillStyle = leaf; for (const t of trees) { c.beginPath(); c.arc((t.x - o.x) * k, (t.z - o.z) * k, 1.3, 0, 7); c.fill(); }
  MAPS.push({ ...o, img: cv }); return { c, k };
}
