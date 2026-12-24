// 별무덤: 밤하늘에 떠 있는 섬들. 바닥은 모두 높이 0 이고, 섬과 다리 밖으로는 나갈 수 없다
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, tinted, at, vmat, seeThrough, flame } from './geo.js';
import { prop } from './props.js';
import { pointMat, groundMat } from './look.js';
import { rng, clamp, lerp } from './util.js';
import { STAR as S, LAMPS, STAR_CAMPS } from './data.js';

// 섬 [x, z, 반지름] · 다리 [섬, 섬] (z 는 S.z 기준)
export const ISLES = [[0, 46, 14], [0, 12, 15], [-32, 2, 12], [32, -6, 12], [0, -24, 13], [-28, -38, 12], [26, -38, 11], [0, -66, 20]].map(([x, z, r]) => ({ x: S.x + x, z: S.z + z, r }));
export const BRIDGES = [[0, 1], [1, 2], [1, 3], [1, 4], [2, 5], [3, 6], [4, 5], [4, 6], [4, 7]].map(([a, b]) => ({ a: ISLES[a], b: ISLES[b], w: 2.4 }));
const near = (q, p) => { const dx = q.b.x - q.a.x, dz = q.b.z - q.a.z, k = clamp(((p.x - q.a.x) * dx + (p.z - q.a.z) * dz) / (dx * dx + dz * dz), 0, 1); return { x: q.a.x + dx * k, z: q.a.z + dz * k }; };
// 밖으로 나간 만큼 가장 가까운 섬이나 다리 안으로 되돌린다
export function starClamp(p, r) {
  let best = 1e9, bx, bz; const test = (cx, cz, m) => { const dx = p.x - cx, dz = p.z - cz, l = Math.hypot(dx, dz), o = l - m; if (o < best) { best = o; bx = cx + (dx / (l || 1)) * m; bz = cz + (dz / (l || 1)) * m; } };
  for (const s of ISLES) test(s.x, s.z, s.r - r); for (const q of BRIDGES) { const c = near(q, p); test(c.x, c.z, q.w - r); } if (best > 0) { p.x = bx; p.z = bz; }
}
export const starOn = (x, z, r = 0.6) => { const p = { x, z }; starClamp(p, r); return Math.hypot(p.x - x, p.z - z) < 0.01; };

// 다음에 걸어갈 지점: 다른 섬이면 다리를 차례로 건넌다(자동 시험용 봇이 쓴다)
export function starStep(p, to) {
  const isle = (q) => ISLES.reduce((b, s) => (Math.hypot(q.x - s.x, q.z - s.z) - s.r < Math.hypot(q.x - b.x, q.z - b.z) - b.r ? s : b)), A = isle(p), B = isle(to); if (A === B) return to;
  const from = new Map([[B, null]]), Q = [B]; while (Q.length && !from.has(A)) { const s = Q.shift(); for (const q of BRIDGES) for (const [a, b] of [[q.a, q.b], [q.b, q.a]]) if (a === s && !from.has(b)) { from.set(b, q); Q.push(b); } }
  const q = from.get(A), n = q.a === A ? q.b : q.a, c = near(q, p), k = Math.hypot(n.x - c.x, n.z - c.z); return Math.hypot(c.x - p.x, c.z - p.z) > 1 ? { x: c.x + ((n.x - c.x) / k) * 1.5, z: c.z + ((n.z - c.z) / k) * 1.5 } : n;
}

const TOP = 0x625c74, TOP2 = 0x7d779a, ROCK = 0x3a3450, GOLD = 0xe8c06a, PALE = 0xb9b2d8;
function island(s, R) {
  const c = new THREE.Color(), t = new THREE.Color(), E = s.r + 0.7, n = 40, rim = Array.from({ length: n }, () => E + R() * 0.8), P = [], C = [], v = (a, k, y) => { const i = ((a % n) + n) % n, q = (a / n) * 6.2832; return [s.x + Math.sin(q) * rim[i] * k, y, s.z + Math.cos(q) * rim[i] * k]; }, tri = (...l) => { for (const q of l) P.push(...q); for (let i = 0; i < 3; i++) C.push(c.r, c.g, c.b); };
  const K = [0, 0.18, 0.36, 0.54, 0.72, 0.88, 1]; for (let k = 0; k < 6; k++) for (let a = 0; a < n; a++) for (const w of k ? [0, 1] : [1]) { c.set(TOP).lerp(t.set(TOP2), 0.2 + R() * 0.25); if (k === 5) c.lerp(t.set(PALE), 0.35); if (w) tri(v(a, K[k], 0), v(a, K[k + 1], 0), v(a + 1, K[k + 1], 0)); else tri(v(a, K[k], 0), v(a + 1, K[k + 1], 0), v(a + 1, K[k], 0)); }
  // 아래로 좁아지는 바위
  const D = [[1, 0], [1.02, -1], [0.8, -s.r * 0.35], [0.45, -s.r * 0.8], [0.04, -s.r * 1.25]], j = D.map(() => Array.from({ length: n }, () => 0.9 + R() * 0.2)); const w = (a, k) => v(a, D[k][0] * (k > 1 ? j[k][((a % n) + n) % n] : 1), D[k][1] * (k > 1 ? j[k][((a % n) + n) % n] : 1));
  for (let k = 0; k < 4; k++) for (let a = 0; a < n; a++) { c.set(ROCK).lerp(t.set(0x231f38), k / 4 + R() * 0.2); tri(w(a, k), w(a, k + 1), w(a + 1, k + 1)); c.multiplyScalar(0.94); tri(w(a, k), w(a + 1, k + 1), w(a + 1, k)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}
const crystal = (x, z, s, R, c = 0x9d8cff) => { const l = []; for (let i = 0; i < 3; i++) { const a = i * 2.1 + R(), k = i ? 0.55 : 1; l.push(at(tinted(new THREE.OctahedronGeometry(0.5).scale(0.6, 1.9, 0.6), c), 0, 0, 0, (R() - 0.5) * 0.6, a, i ? 0.4 : 0).scale(s * k, s * k, s * k).translate(x + (i ? Math.sin(a) * 0.6 * s : 0), s * k * 0.6, z + (i ? Math.cos(a) * 0.6 * s : 0))); } return l; };

export function buildStar(root, circles, instances) {
  const g = new THREE.Group(), R = rng(909), anim = []; g.visible = false; root.add(g);
  const parts = ISLES.map(() => []), glow = ISLES.map(() => []), cam = S.camp, ar = S.arena, add = (i, ...q) => parts[i].push(...q);
  const busy = [cam, S.exit, ...LAMPS, ...STAR_CAMPS], free = (x, z, k) => !busy.some((q) => Math.hypot(q.x - x, q.z - z) < 3.6 + k) && !BRIDGES.some((q) => { const c = near(q, { x, z }); return Math.hypot(c.x - x, c.z - z) < 3 + k; });
  ISLES.forEach((s, i) => {
    if (i === 7) return; for (let n = 0, m = 0; n < 60 && m < 9; n++) {
      const a = R() * 6.28, d = s.r * Math.sqrt(0.25 + R() * 0.68), x = s.x + Math.sin(a) * d, z = s.z + Math.cos(a) * d, k = R(); if (!free(x, z, 0.4)) continue; m++;
      if (k < 0.3) { const h = 1.2 + R() * 2.6; add(i, box(1.3, 0.35, 1.3, 0x7d779c, x, 0.17, z, 0, a, 0), cyl(0.4, 0.46, h, 8, PALE, x, 0.3 + h / 2, z)); circles.push({ x, z, r: 0.75 }); }
      else if (k < 0.62) { glow[i].push(...crystal(x, z, 0.6 + R() * 0.6, R, R() < 0.3 ? 0x7fd8ff : 0x9d8cff)); circles.push({ x, z, r: 0.6 }); }
      else if (k < 0.85) { const q = 0.4 + R() * 0.8; add(i, at(tinted(new THREE.DodecahedronGeometry(q, 0), 0x4c4668), x, q * 0.35, z, R(), R() * 6, 0)); if (q > 0.6) circles.push({ x, z, r: q * 0.9 }); }
      else add(i, prop('skull', x, 0, z, R() * 6, 1.2));
    }
  });
  for (const q of LAMPS) circles.push({ x: q.x, z: q.z, r: 1.2 });
  // 야영지: 모닥불과 천문의
  for (let i = 0; i < 9; i++) add(0, at(tinted(new THREE.DodecahedronGeometry(0.24, 0), 0x7d779c), cam.x + Math.cos(i * 0.7) * 0.95, 0.1, cam.z + Math.sin(i * 0.7) * 0.95)); circles.push({ x: cam.x, z: cam.z, r: 0.9 }); flame(g, anim, cam.x, 0.1, cam.z, 1.1, 0x9fb8ff, 22);
  { const x = cam.x - 7, z = cam.z + 4; add(0, cyl(1.1, 1.4, 0.7, 8, 0x7d779c, x, 0.35, z), cyl(0.12, 0.16, 1.6, 6, GOLD, x, 1.4, z), at(tinted(new THREE.TorusGeometry(1, 0.06, 5, 24), GOLD), x, 2.7, z, 0.5, 0.3), at(tinted(new THREE.TorusGeometry(0.8, 0.05, 5, 22), GOLD), x, 2.7, z, 1.5, 0.2)); glow[0].push(at(tinted(new THREE.IcosahedronGeometry(0.3, 1), 0xfff0b0), x, 2.7, z)); circles.push({ x, z, r: 1.4 }); add(0, prop('vcrate', x + 2.4, 0, z + 1.4, 0.4), prop('vbarrel', x + 0.2, 0, z + 2.6)); circles.push({ x: x + 2.4, z: z + 1.4, r: 0.6 }, { x: x + 0.2, z: z + 2.6, r: 0.45 }); }
  // 돌아가는 별의 문
  const gate = starGate(S.exit.x, S.exit.z, -0.7); g.add(gate.group); anim.push(gate.tick);
  // 빈 옥좌: 부서진 기둥이 둘러싼 원형 궁정
  const disc = [cyl(15, 15, 0.1, 40, 0x4a4468, ar.x, 0.02, ar.z), cyl(9, 9, 0.13, 36, 0x7a74a0, ar.x, 0.02, ar.z), cyl(8.5, 8.5, 0.15, 36, 0x3f3a5a, ar.x, 0.02, ar.z)]; for (let i = 0; i < 8; i++) { const a = i * 0.7854; glow[7].push(box(0.22, 0.04, 4.4, i % 2 ? 0x8f7fe0 : GOLD, ar.x + Math.sin(a) * 5.4, 0.1, ar.z + Math.cos(a) * 5.4, 0, a, 0)); }
  for (let i = 0; i < 18; i++) { const a = (i / 18) * 6.283 + 0.17, x = ar.x + Math.sin(a) * 18, z = ar.z + Math.cos(a) * 18; if (Math.abs(x - ar.x) < 5) continue; const h = 2 + R() * 6; add(7, box(1.7, 0.5, 1.7, 0x5f597f, x, 0.25, z, 0, a, 0), cyl(0.55, 0.62, h, 8, PALE, x, 0.5 + h / 2, z)); if (h > 5) add(7, box(1.5, 0.4, 1.5, 0x5f597f, x, h + 0.7, z, 0, a, 0)); circles.push({ x, z, r: 1 }); }
  { const x = ar.x, z = ar.z - 17; add(7, box(6, 0.5, 3.4, 0x5f597f, x, 0.25, z), box(3, 0.9, 2, 0x4a4468, x, 0.9, z), box(3, 4.6, 0.6, 0x4a4468, x, 2.9, z - 1), box(0.6, 1.6, 2, 0x4a4468, x - 1.4, 1.6, z), box(0.6, 1.6, 2, 0x4a4468, x + 1.4, 1.6, z)); for (const k of [-1.1, 0, 1.1]) add(7, at(tinted(new THREE.ConeGeometry(0.35, k ? 1.5 : 2.4, 4), GOLD), x + k, k ? 5.8 : 6.2, z - 1)); circles.push({ x, z, r: 2.6 }); for (const k of [-1, 1]) flame(g, anim, x + k * 5, 0.2, z + 1.5, 1.2, 0xb39cff, k > 0 ? 34 : 0); }
  const topMat = groundMat(vmat()); for (let i = 0; i < 8; i++) { const top = island(ISLES[i], R), f = new THREE.Mesh(top, topMat); if (i === 7) { const q = new THREE.Mesh(mergeGeometries(disc), vmat()); q.receiveShadow = true; g.add(q); } f.receiveShadow = true; g.add(f); const m = new THREE.Mesh(mergeGeometries(parts[i]), seeThrough(vmat(), 0)); m.castShadow = m.receiveShadow = true; g.add(m); if (glow[i].length) { const q = vmat(); q.emissive.set(0x5a48c0); q.emissiveIntensity = 0.55; g.add(new THREE.Mesh(mergeGeometries(glow[i]), q)); } }
  // 다리: 조금씩 어긋난 돌판
  const br = []; for (const q of BRIDGES) { const dx = q.b.x - q.a.x, dz = q.b.z - q.a.z, l = Math.hypot(dx, dz), ry = Math.atan2(dx, dz), a = q.a.r - 0.6, n = Math.round((l - a - q.b.r + 0.6) / 1.5); for (let i = 0; i < n; i++) { const k = (a + ((i + 0.5) * (l - a - q.b.r + 0.6)) / n) / l; br.push(box(4.9 + R() * 0.5, 0.45, 1.36, R() < 0.5 ? 0x7d779c : 0x6b6590, q.a.x + dx * k, -0.27, q.a.z + dz * k, 0, ry + (R() - 0.5) * 0.06, 0)); } }
  const bm = new THREE.Mesh(mergeGeometries(br), vmat()); bm.receiveShadow = true; g.add(bm);
  // 멀리 떠 있는 바위
  const rocks = []; for (let i = 0; i < 90; i++) { const x = S.x + (R() - 0.5) * 190, z = S.z - 10 + (R() - 0.5) * 220, s = 0.8 + R() * R() * 5, y = -14 + R() * 26; if (ISLES.some((q) => Math.hypot(q.x - x, q.z - z) < q.r + 9 + s) || BRIDGES.some((q) => { const c = near(q, { x, z }); return Math.hypot(c.x - x, c.z - z) < 9 + s; })) continue; rocks.push({ x, z, y, s, rx: R(), ry: R() * 6 }); }
  instances(g, new THREE.DodecahedronGeometry(1, 0), vmatc(0x4c4668), rocks, false);
  // 하늘: 별, 고리 행성, 은하수. 주인공을 따라다녀 늘 같은 거리에 보인다
  const sky = new THREE.Group(); g.add(sky); const N = 1100, sp = new Float32Array(N * 3), sc = new Float32Array(N * 3), c = new THREE.Color();
  for (let i = 0; i < N; i++) { const band = i % 2, a = R() * 6.283, y = band ? (R() + R() - 1) * 0.35 : R() * 1.9 - 0.75, k = Math.cos(y); let v = new THREE.Vector3(Math.sin(a) * k, Math.sin(y), Math.cos(a) * k); if (band) v.applyAxisAngle(new THREE.Vector3(1, 0, 0.35).normalize(), 0.95); v.multiplyScalar(230).toArray(sp, i * 3); c.setHSL(R() < 0.75 ? 0.68 : 0.12, 0.7, 0.6 + R() * 0.35).multiplyScalar(1.2 + R() * 2.2).toArray(sc, i * 3); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); sg.setAttribute('color', new THREE.BufferAttribute(sc, 3)); const st = new THREE.Points(sg, new THREE.PointsMaterial({ size: 2.4, sizeAttenuation: false, vertexColors: true, fog: false, depthWrite: false })); st.frustumCulled = false; sky.add(st);
  const pl = new THREE.Group(), ball = new THREE.Mesh(new THREE.IcosahedronGeometry(30, 3), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })), bp = ball.geometry.attributes.position, bc = new Float32Array(bp.count * 3), t = new THREE.Color(); for (let i = 0; i < bp.count; i += 3) { const y = (bp.getY(i) + bp.getY(i + 1)) / 60, x = bp.getX(i) / 30; c.set(0x4b3f86).lerp(t.set(0xc79ad0), 0.5 + 0.5 * Math.sin(y * 13)).multiplyScalar(lerp(0.35, 1, clamp(0.55 + x * 0.6 + y * 0.35, 0, 1))); for (let k = 0; k < 3; k++) c.toArray(bc, (i + k) * 3); } ball.geometry.setAttribute('color', new THREE.BufferAttribute(bc, 3));
  const ringM = new THREE.Mesh(new THREE.RingGeometry(38, 54, 64, 1), new THREE.MeshBasicMaterial({ color: 0xcdb8f0, transparent: true, opacity: 0.35, side: THREE.DoubleSide, fog: false, depthWrite: false })); ringM.rotation.set(1.25, 0.35, 0); pl.add(ball, ringM); pl.position.set(-80, 62, -185); sky.add(pl);
  // 떠다니는 별가루
  const M = 260, dp = new Float32Array(M * 3); for (let i = 0; i < M * 3; i++) dp[i] = R() * 40; const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); const dust = new THREE.Points(dg, pointMat(new THREE.Color(0xffe6a8).multiplyScalar(1.8), 0.16, 0.8)); dust.frustumCulled = false; g.add(dust); const mod = (v) => ((v % 40) + 40) % 40;
  return { group: g, update(time, dt, pos) { for (const f of anim) f(time); sky.position.set(pos.x, 0, pos.z); sky.rotation.y = Math.sin(time * 0.01) * 0.1; for (let i = 0; i < M; i++) { const k = i * 3; dp[k] = pos.x - 20 + mod(dp[k] + Math.sin(time * 0.6 + i) * dt * 0.5 - pos.x + 20); dp[k + 1] = (dp[k + 1] + dt * (0.2 + (i % 5) * 0.12)) % 14; dp[k + 2] = pos.z - 20 + mod(dp[k + 2] - pos.z + 20); } dg.attributes.position.needsUpdate = true; } };
}
const vmatc = (c) => new THREE.MeshLambertMaterial({ color: c, flatShading: true });
// 별의 문: 마을 쪽과 별무덤 쪽에서 같은 모양을 쓴다
export function starGate(x, z, ry) {
  const g = new THREE.Group(), stone = new THREE.Mesh(mergeGeometries([cyl(2.2, 2.5, 0.3, 10, 0x6b6590, 0, 0.15, 0), at(tinted(new THREE.TorusGeometry(1.8, 0.26, 6, 24), 0x7d779c), 0, 2.2, 0), ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.047 + 0.52; return at(tinted(new THREE.OctahedronGeometry(0.26), GOLD), Math.cos(a) * 1.8, 2.2 + Math.sin(a) * 1.8, 0.2); })]), vmat()); stone.castShadow = true;
  const film = new THREE.Mesh(new THREE.CircleGeometry(1.6, 28), new THREE.MeshBasicMaterial({ color: 0x9f8cff, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })); film.position.y = 2.2; g.add(stone, film); g.position.set(x, 0, z); g.rotation.y = ry;
  return { group: g, tick: (t) => { film.material.opacity = 0.45 + Math.sin(t * 2) * 0.15; film.scale.setScalar(1 + Math.sin(t * 3) * 0.02); } };
}
