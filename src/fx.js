import * as THREE from 'three';
import { rand } from './util.js';
import { heightAt } from './world.js';
let scene, parts, N = 420, idx = 0, soft = []; const P = [], tmp = new THREE.Object3D(), live = [];
export function initFx(s) {
  scene = s; parts = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), N); parts.frustumCulled = false;
  const c = new THREE.Color(1, 1, 1); for (let i = 0; i < N; i++) { P.push({ t: 0 }); parts.setColorAt(i, c); } s.add(parts); soft = [cloud(true, 520), cloud(false, 220)]; s.add(...soft.map((q) => q.mesh));
}
// 부드러운 알갱이: 빛(더하기)과 연기·먼지(덮기) 두 묶음. 묶음마다 한 번에 그린다
function cloud(glow, n) {
  const g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), col = new Float32Array(n * 4), siz = new Float32Array(n); for (const [k, a, w] of [['position', pos, 3], ['aCol', col, 4], ['aSize', siz, 1]]) g.setAttribute(k, new THREE.BufferAttribute(a, w).setUsage(THREE.DynamicDrawUsage));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: glow ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { uH: { value: 700 } }, vertexShader: 'attribute vec4 aCol; attribute float aSize; varying vec4 vC; uniform float uH; void main() { vC = aCol; vec4 p = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * p; gl_PointSize = aCol.a > 0.0 ? min(aSize * uH * projectionMatrix[1][1] * 0.5 / max(0.5, gl_Position.w), uH * 0.45) : 0.0; }', fragmentShader: glow ? 'varying vec4 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0, a = max(0.0, 1.0 - d); if (a <= 0.0) discard; gl_FragColor = vec4(vC.rgb * (0.6 + a * a * 1.6), vC.a * a * a); }' : 'varying vec4 vC; void main() { vec2 q = gl_PointCoord - 0.5; float d = length(q) * 2.0, a = smoothstep(1.0, 0.25, d); if (a <= 0.0) discard; gl_FragColor = vec4(vC.rgb * (1.0 - q.y * 0.5), vC.a * a); }' });
  const mesh = new THREE.Points(g, m), v4 = new THREE.Vector4(); mesh.frustumCulled = false; mesh.renderOrder = glow ? 6 : 5; mesh.onBeforeRender = (r) => { m.uniforms.uH.value = r.getCurrentViewport(v4).w; }; return { mesh, n, i: 0, L: Array.from({ length: n }, () => ({ t: 0 })), pos, col, siz };
}
const tone = new THREE.Color();
// 알갱이 n 개. grow = 사라질 때까지 커지는 배율, smoke = 덮는 연기
export function puff(x, y, z, color, n = 6, o = {}) {
  const { smoke = false, size = 0.8, life = 0.5, speed = 1, up = 0.5, spread = 0.3, grow = 1.8, alpha = smoke ? 0.4 : 0.7, grav = 0 } = o, C = soft[smoke ? 1 : 0]; tone.set(color);
  for (let j = 0; j < n; j++) { const a = rand(6.28), s = rand(0.35, 1) * speed; C.i = (C.i + 1) % C.n; const k = C.i * 4; C.col[k] = tone.r; C.col[k + 1] = tone.g; C.col[k + 2] = tone.b; const l = life * rand(0.65, 1.15); Object.assign(C.L[C.i], { x: x + Math.sin(a) * rand(spread), y: y + rand(-0.4, 0.4) * spread, z: z + Math.cos(a) * rand(spread), vx: Math.sin(a) * s, vz: Math.cos(a) * s, vy: up * rand(0.4, 1), t: l, life: l, size: size * rand(0.7, 1.25), grow, alpha, grav }); }
}
function drawSoft(dt) {
  for (const C of soft) { let any = C.on; C.on = false; for (let i = 0; i < C.n; i++) { const p = C.L[i]; if (p.t > 0) { C.on = any = true; p.t -= dt; const k = 1 - Math.max(0, p.t) / p.life, f = Math.exp(-3 * dt); p.vx *= f; p.vz *= f; p.vy = p.vy * f - p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; C.pos[i * 3] = p.x; C.pos[i * 3 + 1] = p.y; C.pos[i * 3 + 2] = p.z; C.siz[i] = p.size * (1 + (p.grow - 1) * k); C.col[i * 4 + 3] = p.t > 0 ? p.alpha * (1 - k) * Math.min(1, k * 8 + 0.3) : 0; } } C.mesh.visible = C.on; if (any) for (const a of Object.values(C.mesh.geometry.attributes)) a.needsUpdate = true; }
}
// 땅에 눕히기: 비탈이면 비탈을 따라 기울인다
const up0 = new THREE.Vector3(0, 1, 0), nor = new THREE.Vector3(); const lay = (m, x, z, y) => { m.position.set(x, heightAt(x, z) + y, z); nor.set(heightAt(x - 1, z) - heightAt(x + 1, z), 2, heightAt(x, z - 1) - heightAt(x, z + 1)).normalize(); if (nor.y > 0.8) m.quaternion.setFromUnitVectors(up0, nor); return m; };
const keep = (g) => { g.userData.keep = 1; return g; }, flat = keep(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2)), paint = (S, f) => { const c = document.createElement('canvas'); c.width = c.height = S; f(c.getContext('2d'), S / 2); return new THREE.CanvasTexture(c); };
let glowT, crackT;
// 바닥에 번지는 빛
export function glow(x, z, r, color, life = 0.4, k0 = 0.5) { glowT ||= paint(64, (c, h) => { const g = c.createRadialGradient(h, h, 0, h, h, h); g.addColorStop(0, '#fff'); g.addColorStop(0.35, '#7a7a7a'); g.addColorStop(1, '#000'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); }); const m = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ color, map: glowT, transparent: true, opacity: k0, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); lay(m, x, z, 0.14); m.scale.setScalar(r); add(m, life, (k) => { m.material.opacity = k0 * (1 - k) ** 1.5; }); }
// 갈라진 땅: 어두운 금이 잠시 남는다
export function crack(x, z, r, color = 0x120a08, life = 1.6) {
  crackT ||= paint(256, (c, h) => { c.translate(h, h); c.lineCap = 'round'; c.strokeStyle = '#fff'; const go = (x0, y0, a, l, w, d) => { let x1 = x0, y1 = y0; for (let i = 0; i < 5; i++) { a += (Math.random() - 0.5) * 0.7; const X = x1 + Math.cos(a) * l / 5, Y = y1 + Math.sin(a) * l / 5; c.lineWidth = w * (1 - i / 6); c.beginPath(); c.moveTo(x1, y1); c.lineTo(X, Y); c.stroke(); x1 = X; y1 = Y; if (d && Math.random() < 0.55) go(x1, y1, a + (Math.random() < 0.5 ? 0.8 : -0.8), l * 0.35, w * 0.5, 0); } }; for (let i = 0; i < 11; i++) go(0, 0, i * 0.571 + Math.random() * 0.3, h * (0.65 + Math.random() * 0.33), 9, 1); });
  const m = new THREE.Mesh(flat, new THREE.MeshBasicMaterial({ color, alphaMap: crackT, map: crackT, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); lay(m, x, z, 0.07); m.rotateY(rand(6.28)); m.scale.setScalar(r * 1.05); add(m, life, (k) => { m.material.opacity = 0.85 * Math.min(1, (1 - k) * 2); });
}
// 도는 칼날: 꼬리가 긴 두 줄기 빛이 몸을 한 바퀴 감는다
const swirlG = keep((() => { const g = new THREE.RingGeometry(0.3, 1, 64, 5).rotateX(-Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), u = ((Math.atan2(z, x) + Math.PI) % Math.PI) / Math.PI, r = (Math.hypot(x, z) - 0.3) / 0.7, e = r > 0.99 ? 0.15 : r > 0.75 ? 1 : r * r * 0.4; c.set([0.55 + r * 0.6, 0.65 + r * 0.5, 0.8 + r * 0.4, u ** 2.4 * e], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; })()); let turnA = 0;
export function swirl(root, r, color, life = 0.3, y = 1) {
  const h = new THREE.Group(), L = [[1, 0, 0.09], [0.72, 0.3, -0.16]].map(([k, dy, t]) => { const m = new THREE.Mesh(swirlG, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.7), vertexColors: true, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); m.scale.set(r * k, 1, r * k); m.position.y = dy; m.rotation.z = t; h.add(m); return m; }), a0 = turnA; turnA += 2.6; h.position.copy(root.position); h.position.y += y;
  add(h, life, (k) => { h.position.set(root.position.x, root.position.y + y, root.position.z); h.rotation.y = -(a0 + k * 4.4); for (const m of L) m.material.opacity = 0.95 * Math.min(1, (1 - k) * 2.2); });
}
// 폭발: 섬광, 불덩이, 연기, 파편, 충격파를 한꺼번에
export function boom(x, z, r, color, o = {}) { const y = heightAt(x, z), n = o.n ?? 10; glow(x, z, r * 1.4, color, 0.45); ring(x, z, r, color, 0.4); puff(x, y + 0.7, z, color, n, { size: r * 0.55, speed: r * 2.2, up: 2.4, life: 0.42, spread: r * 0.35, grow: 1.7, alpha: 0.75 }); puff(x, y + 0.8, z, 0xfff2cc, 3, { size: r * 0.7, speed: 0.5, life: 0.2, alpha: 0.8 }); if (o.smoke !== 0) puff(x, y + 0.6, z, o.smoke || 0x3b322e, Math.ceil(n * 0.6), { smoke: true, size: r * 0.55, speed: r * 1.1, up: 2.2, life: 1, spread: r * 0.5, grow: 2.2 }); burst(x, y + 0.5, z, color, n, { speed: 5 + r * 1.4, size: 0.14, up: 4 }); if (o.crack) crack(x, z, r * 0.95, o.crack === true ? undefined : o.crack); }
// 내려찍기: 흙먼지와 돌조각, 갈라진 땅
export function smash(x, z, r, tint) { const y = heightAt(x, z); crack(x, z, r); if (tint) crack(x, z, r * 0.9, tint, 0.7); glow(x, z, r * 1.4, tint || 0xffc98a, 0.3, 0.35); ring(x, z, r, tint || 0xffdcae, 0.35); puff(x, y + 0.3, z, 0xa58a68, 12, { smoke: true, size: r * 0.42, speed: r * 2.6, up: 1.4, life: 0.75, spread: r * 0.45, grow: 2.3, alpha: 0.45 }); burst(x, y + 0.2, z, 0x9a7d5a, 14, { speed: 6, up: 6, size: 0.17, dull: 1, life: 0.7 }); }

export function burst(x, y, z, color, n = 10, o = {}) {
  const c = new THREE.Color(color).multiplyScalar(o.dull ? 0.8 : 1.7), { speed = 4, size = 0.1, life = 0.5, grav = 9, up = 2, spread = 0.2 } = o;
  for (let i = 0; i < n; i++) { const a = rand(6.28), s = rand(0.3, 1) * speed; idx = (idx + 1) % N; Object.assign(P[idx], { x: x + rand(-spread, spread), y: y + rand(-spread, spread), z: z + rand(-spread, spread), vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: rand(0, 1) * speed * 0.6 + up, t: life * rand(0.6, 1), life, size: size * rand(0.6, 1.3), grav, dull: o.dull }); parts.setColorAt(idx, c); }
  parts.instanceColor.needsUpdate = true;
}
// 끼운 원소 룬에 따라 주력 스킬의 빛깔이 달라진다
export const hue = (M, base) => (M?.fire ? 0xff7a2a : M?.ice ? 0x7fd8ff : M?.volt ? 0xffe45a : base);
// 장식 효과는 동시에 80개까지만 그린다(예고·낙하 공격은 제한 없음)
const wipe = (m) => m.traverse((o) => { if (!o.geometry?.userData.keep) o.geometry?.dispose(); o.material?.dispose(); });
const add = (mesh, life, tick) => { if (live.length > 80) { wipe(mesh); return mesh; } scene.add(mesh); live.push({ mesh, life, t: 0, tick }); return mesh; };
const basic = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending });
// 타격 섬광: 카메라를 보는 별 모양
export const view = new THREE.Quaternion(); const starS = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? 0.13 : i % 4 ? 0.55 : 1; starS[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
let stars = 0; // 한 장면에 별빛은 네 개까지(치명타는 늘 보인다)
export function spark(x, y, z, color, size) { if (size < 1.2 && stars++ > 3) return; const h = new THREE.Group(), m = new THREE.Mesh(new THREE.ShapeGeometry(starS), basic(color, 1)); m.rotation.z = rand(3); m.material.depthTest = false; h.add(m); h.position.set(x, y, z); h.quaternion.copy(view); add(h, 0.14, (k) => { m.scale.setScalar(size * (0.5 + k * 0.8)); m.material.opacity = 1 - k * k; }); }
// 앞쪽 끝과 바깥 날이 가장 밝은 초승달 모양
const arc = (rev) => { const g = new THREE.RingGeometry(1.15, 2.8, 32, 5, 0, 2.7), p = g.attributes.position, c = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const u = Math.min(1, Math.max(0, Math.atan2(p.getY(i), p.getX(i)) / 2.7)), a = rev ? u : 1 - u, r = (Math.hypot(p.getX(i), p.getY(i)) - 1.15) / 1.65, in_ = 1 - a * 0.75; c.set([0.75 + 0.5 * r, 0.85 + 0.4 * r, 1.2, r > in_ - 0.1 && r < 0.99 ? a * a * r : r >= 0.99 ? 0 : a * a * r * r * 0.35], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; }, arcs = [arc(false), arc(true)];
export function slash(root, i, size = 1, color = 0xa8dcff) {
  const g = arcs[i === 1 ? 1 : 0].clone(), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.9), vertexColors: true, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false })), h = new THREE.Group(); h.position.copy(root.position); h.position.y += 1.1; h.rotation.y = root.rotation.y; h.scale.setScalar(size); h.add(m);
  const dir = i === 1 ? 1 : -1; m.rotation.set(i === 2 ? -0.35 : -Math.PI / 2 + (i ? 0.25 : -0.4), i === 2 ? Math.PI / 2 : 0, 0); const base = i === 2 ? 0.1 : -Math.PI / 2 - 1.35;
  add(h, 0.2, (k) => { m.rotation.z = base + dir * (k - 0.5) * 1.6; m.material.opacity = 0.95 * (1 - k * k); });
}
// 충격파: 바깥 날은 밝고 안쪽으로 옅어진다
const ringG = keep((() => { const g = new THREE.RingGeometry(0.45, 1, 48, 5).rotateX(-Math.PI / 2), p = g.attributes.position, c = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const r = (Math.hypot(p.getX(i), p.getZ(i)) - 0.45) / 0.55; c.set([1, 1, 1, r > 0.99 ? 0 : r > 0.75 ? 1 : r * r * 0.4], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; })());
export function ring(x, z, r, color, life = 0.45, y = 0.25) { const m = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); lay(m, x, z, y); add(m, life, (k) => { m.scale.setScalar(Math.max(0.01, r * (1 - (1 - k) ** 3))); m.material.opacity = 0.9 * (1 - k); }); }
export function pillar(x, z, color, r = 1, life = 0.7) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 6, 20, 1, true), basic(color, 0.28)); m.position.set(x, heightAt(x, z) + 3, z); add(m, life, (k) => { m.scale.set(1 - k * 0.8, 1, 1 - k * 0.8); m.material.opacity = 0.28 * (1 - k); }); }
// 보스 장판 예고: 안쪽 원이 바깥까지 차오르면 폭발
export function telegraph(x, z, r, time, onEnd) {
  const g = new THREE.Group(); g.position.set(x, heightAt(x, z) + 0.17, z); const mat = (o) => new THREE.MeshBasicMaterial({ color: 0xff3a22, transparent: true, opacity: o, depthWrite: false });
  const a = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), mat(0.25)), b = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), mat(0.4)), c = new THREE.Mesh(new THREE.RingGeometry(r * 0.95, r, 40).rotateX(-Math.PI / 2), mat(0.95)); b.position.y = 0.02; c.position.y = 0.04; g.add(a, b, c);
  const e = { mesh: g, life: time, t: 0, tick: (k) => b.scale.setScalar(Math.max(0.01, k)), onEnd }; scene.add(g); live.push(e); return e;
}
// 하늘에서 떨어지는 투사체(화살비·유성)
export function falling(x, z, color, size, time, onEnd) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(size), new THREE.MeshBasicMaterial({ color })), arrow = size > 0.05 && size < 0.2, hot = size >= 0.25; m.scale.set(arrow ? 0.4 : 1, arrow ? 9 : hot ? 1.3 : 2.4, arrow ? 0.4 : 1); m.rotation.z = -0.3; const y = heightAt(x, z); m.position.set(x + 4, y + 13, z); scene.add(m); live.push({ mesh: m, life: time, t: 0, tick: (k) => { m.position.set(x + 4 * (1 - k), y + 13 * (1 - k), z); if (hot) { m.rotation.x += 0.2; puff(m.position.x, m.position.y + 0.2, z, color, 2, { size: size * 2.6, speed: 0.4, up: 0.6, life: 0.32, grow: 0.4, spread: size * 0.6 }); } }, onEnd: () => { if (arrow) puff(x, y + 0.2, z, 0x9c8c6c, 1, { smoke: true, size: 0.5, up: 1, life: 0.4 }); onEnd?.(); } }); }
export function area(x, z, r, color, time) { const m = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color, vertexColors: true, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, fog: false, blending: THREE.AdditiveBlending })); lay(m, x, z, 0.2); m.scale.setScalar(r); add(m, time, (k) => { m.material.opacity = 0.7 * (1 - k * 0.6); }); }
// a 에서 b 까지 뻗는 빛줄기(폭의 절반 w)
export function beam(a, b, w, color, life) { const l = Math.hypot(b.x - a.x, b.z - a.z) || 0.1, g = new THREE.Group(), q = (k, o, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 2 * k, l).rotateX(-Math.PI / 2).translate(0, y, l / 2), basic(color, o)); m.userData.o = o; g.add(m); }; q(1, 0.1, 0); q(0.6, 0.14, 0.03); q(0.2, 0.6, 0.06); g.position.set(a.x, heightAt(a.x, a.z) + 0.95, a.z); g.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); add(g, life, (k) => { for (const m of g.children) m.material.opacity = m.userData.o * (1 - k); }); }
// 지그재그 번개 줄기
export function zap(a, b, color) { const n = 6, p = []; for (let i = 0; i <= n; i++) { const k = i / n, j = i && i < n ? 0.35 : 0; p.push(new THREE.Vector3(a.x + (b.x - a.x) * k + rand(-j, j), a.y + 1.2 + (b.y - a.y) * k + rand(-j, j), a.z + (b.z - a.z) * k + rand(-j, j))); } const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p, false, 'catmullrom', 0), 12, 0.07, 4), basic(color, 1)); add(m, 0.18, (k) => { m.material.opacity = 1 - k; }); }
// 땅에 놓인 덫: 깜박이다가 터진다
export function mine(x, z, time, onEnd) { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 0.22, 8), new THREE.MeshBasicMaterial({ color: 0x5a4632 })), c = new THREE.Color(0xffc05a), d = new THREE.Color(0x5a4632); m.position.set(x, heightAt(x, z) + 0.12, z); scene.add(m); live.push({ mesh: m, life: time, t: 0, tick: (k) => m.material.color.copy(Math.sin(k * k * 40) > 0 ? c : d), onEnd }); }
// 순식간에 지나가는 빛줄기
export function ray(x, y, z, yaw, len, color) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.26, len).translate(0, 0, len / 2), basic(color, 0.95)); m.position.set(x, y, z); m.rotation.y = yaw; add(m, 0.3, (k) => { m.scale.x = m.scale.y = 1 - k; m.material.opacity = 0.95 * (1 - k); }); }
// 직선 돌진 예고
export function telegraphLine(x, z, yaw, len, w, time, onEnd) {
  const g = new THREE.Group(); g.position.set(x, heightAt(x, z) + 0.17, z); g.rotation.y = yaw; const q = (o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, len).rotateX(-Math.PI / 2).translate(0, 0, len / 2), new THREE.MeshBasicMaterial({ color: 0xff3a22, transparent: true, opacity: o, depthWrite: false })); g.add(m); return m; };
  q(0.3); const b = q(0.45); b.position.y = 0.02; scene.add(g); live.push({ mesh: g, life: time, t: 0, tick: (k) => { b.scale.z = Math.max(0.01, k); }, onEnd }); return live[live.length - 1];
}
// 고리 모양 예고: 가운데와 바깥은 안전하다
export function telegraphRing(x, z, r1, r2, time, onEnd) {
  const m = new THREE.Mesh(new THREE.RingGeometry(r1, r2, 56).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff3a22, transparent: true, opacity: 0.1, depthWrite: false })); m.position.set(x, heightAt(x, z) + 0.17, z); scene.add(m); live.push({ mesh: m, life: time, t: 0, tick: (k) => { m.material.opacity = 0.12 + k * 0.42; }, onEnd });
}
const kill = (e) => { e.mesh.removeFromParent(); wipe(e.mesh); };
export function cancelFx(e) { const i = live.indexOf(e); if (i >= 0) { live.splice(i, 1); kill(e); } }
export function clearFx() { live.forEach(kill); live.length = 0; }
export function updateFx(dt) {
  stars = 0;
  // onEnd 가 보스를 쓰러뜨리면 목록이 통째로 비워지므로 복사본으로 돈다
  for (const e of live.slice().reverse()) { const i = live.indexOf(e); if (i < 0) continue; if (!e) continue; /* 끝난 효과가 보스를 쓰러뜨리면 목록이 통째로 비워진다 */ e.t += dt; if (e.t >= e.life) { live.splice(i, 1); kill(e); e.onEnd?.(); } else e.tick(e.t / e.life); }
  for (let i = 0; i < N; i++) { const p = P[i]; if (p.t > 0) { p.t -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; tmp.position.set(p.x, p.y, p.z); const w = Math.max(0, p.t / p.life) * p.size, v = Math.hypot(p.vx, p.vy, p.vz); if (p.dull || v < 1.5) { tmp.scale.setScalar(w); tmp.rotation.set(p.t * 9, p.t * 7, 0); } else { tmp.scale.set(w * 0.42, w * 0.42, w * (1 + v * 0.32)); tmp.lookAt(p.x + p.vx, p.y + p.vy, p.z + p.vz); } /* 빠른 불똥은 날아가는 쪽으로 길게 늘인다 */ } else tmp.scale.setScalar(0); tmp.updateMatrix(); parts.setMatrixAt(i, tmp.matrix); }
  parts.instanceMatrix.needsUpdate = true; drawSoft(dt);
}
