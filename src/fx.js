import * as THREE from 'three';
import { rand } from './util.js';
import { heightAt } from './world.js';
let scene, parts, N = 420, idx = 0; const P = [], tmp = new THREE.Object3D(), live = [];
export function initFx(s) {
  scene = s; parts = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }), N); parts.frustumCulled = false;
  const c = new THREE.Color(1, 1, 1); for (let i = 0; i < N; i++) { P.push({ t: 0 }); parts.setColorAt(i, c); } s.add(parts);
}
export function burst(x, y, z, color, n = 10, o = {}) {
  const c = new THREE.Color(color).multiplyScalar(1.7), { speed = 4, size = 0.1, life = 0.5, grav = 9, up = 2, spread = 0.2 } = o;
  for (let i = 0; i < n; i++) { const a = rand(6.28), s = rand(0.3, 1) * speed; idx = (idx + 1) % N; Object.assign(P[idx], { x: x + rand(-spread, spread), y: y + rand(-spread, spread), z: z + rand(-spread, spread), vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: rand(0, 1) * speed * 0.6 + up, t: life * rand(0.6, 1), life, size: size * rand(0.6, 1.3), grav }); parts.setColorAt(idx, c); }
  parts.instanceColor.needsUpdate = true;
}
// 장식 효과는 동시에 60개까지만 그린다(예고·낙하 공격은 제한 없음)
const add = (mesh, life, tick) => { if (live.length > 60) { mesh.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); return mesh; } scene.add(mesh); live.push({ mesh, life, t: 0, tick }); return mesh; };
const basic = (color, opacity = 1) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
// 타격 섬광: 카메라를 보는 별 모양
export const view = new THREE.Quaternion(); const starS = new THREE.Shape(); for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, r = i % 2 ? 0.13 : i % 4 ? 0.55 : 1; starS[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
export function spark(x, y, z, color, size) { const h = new THREE.Group(), m = new THREE.Mesh(new THREE.ShapeGeometry(starS), basic(color, 1)); m.rotation.z = rand(3); m.material.depthTest = false; h.add(m); h.position.set(x, y, z); h.quaternion.copy(view); add(h, 0.14, (k) => { m.scale.setScalar(size * (0.5 + k * 0.8)); m.material.opacity = 1 - k * k; }); }
// 앞쪽 끝과 바깥 날이 가장 밝은 초승달 모양
const arc = (rev) => { const g = new THREE.RingGeometry(1.15, 2.8, 32, 5, 0, 2.7), p = g.attributes.position, c = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const u = Math.min(1, Math.max(0, Math.atan2(p.getY(i), p.getX(i)) / 2.7)), a = rev ? u : 1 - u, r = (Math.hypot(p.getX(i), p.getY(i)) - 1.15) / 1.65, in_ = 1 - a * 0.75; c.set([0.75 + 0.5 * r, 0.85 + 0.4 * r, 1.2, r > in_ - 0.1 && r < 0.99 ? a * a * r : r >= 0.99 ? 0 : a * a * r * r * 0.35], i * 4); } g.setAttribute('color', new THREE.BufferAttribute(c, 4)); return g; }, arcs = [arc(false), arc(true)];
export function slash(root, i, size = 1) {
  const g = arcs[i === 1 ? 1 : 0].clone(), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(0xa8dcff).multiplyScalar(1.9), vertexColors: true, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false })), h = new THREE.Group(); h.position.copy(root.position); h.position.y += 1.1; h.rotation.y = root.rotation.y; h.scale.setScalar(size); h.add(m);
  const dir = i === 1 ? 1 : -1; m.rotation.set(i === 2 ? -0.35 : -Math.PI / 2 + (i ? 0.25 : -0.4), i === 2 ? Math.PI / 2 : 0, 0); const base = i === 2 ? 0.1 : -Math.PI / 2 - 1.35;
  add(h, 0.2, (k) => { m.rotation.z = base + dir * (k - 0.5) * 1.6; m.material.opacity = 0.95 * (1 - k * k); });
}
export function ring(x, z, r, color, life = 0.45, y = 0.25) { const m = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 40).rotateX(-Math.PI / 2), basic(color, 0.9)); m.position.set(x, heightAt(x, z) + y, z); add(m, life, (k) => { m.scale.setScalar(Math.max(0.01, r * (1 - (1 - k) ** 3))); m.material.opacity = 0.9 * (1 - k); }); }
export function pillar(x, z, color, r = 1, life = 0.7) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 6, 20, 1, true), basic(color, 0.28)); m.position.set(x, heightAt(x, z) + 3, z); add(m, life, (k) => { m.scale.set(1 - k * 0.8, 1, 1 - k * 0.8); m.material.opacity = 0.28 * (1 - k); }); }
// 보스 장판 예고: 안쪽 원이 바깥까지 차오르면 폭발
export function telegraph(x, z, r, time, onEnd) {
  const g = new THREE.Group(); g.position.set(x, heightAt(x, z) + 0.17, z); const mat = (o) => new THREE.MeshBasicMaterial({ color: 0xff3a22, transparent: true, opacity: o, depthWrite: false });
  const a = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), mat(0.25)), b = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-Math.PI / 2), mat(0.4)), c = new THREE.Mesh(new THREE.RingGeometry(r * 0.95, r, 40).rotateX(-Math.PI / 2), mat(0.95)); b.position.y = 0.02; c.position.y = 0.04; g.add(a, b, c);
  const e = { mesh: g, life: time, t: 0, tick: (k) => b.scale.setScalar(Math.max(0.01, k)), onEnd }; scene.add(g); live.push(e); return e;
}
// 하늘에서 떨어지는 투사체(화살비·유성)
export function falling(x, z, color, size, time, onEnd) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(size), new THREE.MeshBasicMaterial({ color })); m.scale.y = 2.4; const y = heightAt(x, z); m.position.set(x + 4, y + 13, z); scene.add(m); live.push({ mesh: m, life: time, t: 0, tick: (k) => m.position.set(x + 4 * (1 - k), y + 13 * (1 - k), z), onEnd }); }
export function area(x, z, r, color, time) { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.93, r, 40).rotateX(-Math.PI / 2), basic(color, 0.8)); m.position.set(x, heightAt(x, z) + 0.2, z); add(m, time, (k) => { m.material.opacity = 0.8 * (1 - k * 0.6); }); }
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
const kill = (e) => { e.mesh.removeFromParent(); e.mesh.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); };
export function cancelFx(e) { const i = live.indexOf(e); if (i >= 0) { live.splice(i, 1); kill(e); } }
export function clearFx() { live.forEach(kill); live.length = 0; }
export function updateFx(dt) {
  // onEnd 가 보스를 쓰러뜨리면 목록이 통째로 비워지므로 복사본으로 돈다
  for (const e of live.slice().reverse()) { const i = live.indexOf(e); if (i < 0) continue; if (!e) continue; /* 끝난 효과가 보스를 쓰러뜨리면 목록이 통째로 비워진다 */ e.t += dt; if (e.t >= e.life) { live.splice(i, 1); kill(e); e.onEnd?.(); } else e.tick(e.t / e.life); }
  for (let i = 0; i < N; i++) { const p = P[i]; if (p.t > 0) { p.t -= dt; p.vy -= p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; tmp.position.set(p.x, p.y, p.z); tmp.scale.setScalar(Math.max(0, p.t / p.life) * p.size); tmp.rotation.set(p.t * 9, p.t * 7, 0); } else tmp.scale.setScalar(0); tmp.updateMatrix(); parts.setMatrixAt(i, tmp.matrix); }
  parts.instanceMatrix.needsUpdate = true;
}
