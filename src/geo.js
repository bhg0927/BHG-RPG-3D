// 저폴리 형태를 조립하는 공용 도구
import * as THREE from 'three';
import { addCell } from './terrain.js';

export const wind = { value: 0 }, camDist = { value: 9 };
// 휴대폰에서는 거친 표면을 계산이 가벼운 재질로 바꾼다(광택이 거의 없어 차이가 작다)
const light = matchMedia('(pointer: coarse)').matches || /[?&]touch/.test(location.search);
export const std = (color, o = {}) => (light && o.roughness === undefined && o.metalness === undefined ? new THREE.MeshLambertMaterial({ color, flatShading: true, ...o }) : new THREE.MeshStandardMaterial({ color, roughness: 0.9, flatShading: true, ...o }));
export const tinted = (geo, color) => {
  const g = geo.index ? geo.toNonIndexed() : geo; const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g;
};
export const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
export const box = (w, h, d, c, x, y, z, rx, ry, rz) => at(tinted(new THREE.BoxGeometry(w, h, d), c), x, y, z, rx, ry, rz);
export const cyl = (a, b, h, n, c, x, y, z, rx, ry, rz) => at(tinted(new THREE.CylinderGeometry(a, b, h, n), c), x, y, z, rx, ry, rz);
export const vmat = () => std(0xffffff, { vertexColors: true });

// 카메라와 주인공 사이를 가리는 나뭇잎을 점무늬로 비워 시야를 확보한다
export function seeThrough(mat, sway) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uDist = camDist; s.uniforms.uTime = wind;
    s.fragmentShader = 'uniform float uDist;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (vViewPosition.z < uDist - 0.8 && length(vViewPosition.xy / vViewPosition.z) < 0.34 && mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y), 3.0) > 0.5) discard;`);
    if (sway) s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.x += sin(uTime * 1.6 + instanceMatrix[3].x + instanceMatrix[3].z * 0.5) * ${sway} * max(0.0, position.y);`);
  };
  mat.customProgramCacheKey = () => 'st' + sway;
  return mat;
}

export function flame(scene, anim, x, y, z, s, color, light) {
  const m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 }), m2 = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).lerp(new THREE.Color(0xffffff), 0.6) });
  const a = new THREE.Mesh(new THREE.ConeGeometry(0.42 * s, 1.3 * s, 6), m), b = new THREE.Mesh(new THREE.ConeGeometry(0.22 * s, 0.8 * s, 5), m2);
  a.position.set(x, y + 0.6 * s, z); b.position.set(x, y + 0.4 * s, z); const g = new THREE.Group(); g.add(a, b); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y + 0.6 * s, z), 1.5 * s); scene.add(g); addCell(g, scene);
  let l; if (light) { l = new THREE.PointLight(color, light, 17, 1.6); l.position.set(x, y + 1.5, z); scene.add(l); }
  const o = x * 3 + z;
  anim.push((t) => { if (!g.visible) return; const k = Math.sin(t * 9 + o) * 0.12 + Math.sin(t * 15 + o) * 0.08; a.scale.set(1 - k, 1 + k * 1.5, 1 - k); b.scale.y = 1 - k; a.rotation.y = t * 2; if (l) l.intensity = light * (1 + k); });
}

