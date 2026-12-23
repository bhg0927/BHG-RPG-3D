// 탈것: 부위별 도형으로 만든 말. 다리는 달리는 속도에 맞춰 움직인다
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, tinted, at, vmat } from './geo.js';
import { damp } from './util.js';
const B = 0x8a5a34, B2 = 0x6b4326, M = 0x3a2620, S = 0xb8352f, G = 0xd8a840, W = 0xf0e6d6;
export function makeHorse() {
  const g = new THREE.Group(), body = new THREE.Group(), mat = vmat(), legs = []; g.add(body);
  const add = (p, l, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(mergeGeometries(l.map((q) => (q.index ? q.toNonIndexed() : q))), mat); m.position.set(x, y, z); m.castShadow = true; p.add(m); return m; };
  add(body, [box(0.74, 0.74, 1.5, B, 0, 1.22, 0), at(tinted(new THREE.IcosahedronGeometry(0.46, 1).scale(0.92, 0.95, 0.9), B), 0, 1.27, 0.68), at(tinted(new THREE.IcosahedronGeometry(0.48, 1).scale(0.9, 0.95, 0.9), B), 0, 1.26, -0.68), box(0.82, 0.1, 0.8, S, 0, 1.6, -0.02), box(0.86, 0.5, 0.62, S, 0, 1.38, -0.02), box(0.5, 0.16, 0.6, B2, 0, 1.68, -0.02), box(0.5, 0.24, 0.1, B2, 0, 1.78, -0.34), box(0.87, 0.07, 0.64, G, 0, 1.15, -0.02)]);
  const neck = add(body, [box(0.36, 0.95, 0.44, B, 0, 0.34, 0.14, 0.55), box(0.3, 0.34, 0.5, B, 0, 0.84, 0.5, 0.35), box(0.24, 0.24, 0.34, B2, 0, 0.7, 0.84, 0.35), box(0.12, 0.5, 0.03, W, 0, 0.93, 0.74, -1.15), box(0.1, 1, 0.16, M, 0, 0.52, -0.1, 0.55), box(0.12, 0.2, 0.18, M, 0, 1.06, 0.36, 0.2), at(tinted(new THREE.ConeGeometry(0.07, 0.24, 4), B2), 0.1, 1.1, 0.34), at(tinted(new THREE.ConeGeometry(0.07, 0.24, 4), B2), -0.1, 1.1, 0.34), box(0.05, 0.08, 0.08, 0x181216, 0.155, 0.9, 0.56), box(0.05, 0.08, 0.08, 0x181216, -0.155, 0.9, 0.56), box(0.34, 0.06, 0.4, G, 0, 0.72, 0.62, 0.35)], 0, 1.42, 0.72);
  const tail = add(body, [box(0.16, 0.9, 0.18, M, 0, -0.4, -0.1, 0.25)], 0, 1.5, -1.02);
  for (const [x, z, p] of [[0.24, 0.62, 0], [-0.24, 0.62, 0.5], [0.24, -0.66, 0.6], [-0.24, -0.66, 0.1]]) legs.push({ p, m: add(g, [cyl(0.14, 0.1, 0.55, 6, B, 0, -0.24, 0), cyl(0.09, 0.08, 0.5, 6, z > 0 ? W : B2, 0, -0.68, 0), box(0.2, 0.13, 0.24, M, 0, -0.93, 0.02)], x, 1, z) });
  let t = 0, k = 0;
  return { root: g, back: 1.2, update(dt, speed) { t += dt * (3 + speed * 0.72); k = damp(k, Math.min(1, speed / 9), 8, dt); for (const l of legs) l.m.rotation.x = Math.sin(t + l.p * 6.283) * 0.95 * k; const b = Math.sin(t * 2) * 0.07 * k; body.position.y = Math.abs(b) * 1.2; body.rotation.x = Math.sin(t) * 0.05 * k; neck.rotation.x = 0.12 * k + Math.sin(t + 1) * 0.1 * k + Math.sin(t * 0.4) * 0.03; tail.rotation.x = 0.2 + k * 0.7 + Math.sin(t * 1.4) * 0.1; tail.rotation.z = Math.sin(t * 0.5) * 0.15; return body.position.y; } };
}
