// 저폴리 형태를 조립하는 공용 도구
import * as THREE from 'three';
import { addCell } from './terrain.js';
import { U, fireMesh } from './look.js';

export const wind = U.uTime, camDist = { value: 9 };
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

// 카메라와 주인공 사이를 가리는 것을 고운 점무늬로 비워 시야를 확보한다. 가운데가 가장 많이 비고 가장자리는 서서히 채워진다
export function seeThrough(mat, sway) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uDist = camDist; s.uniforms.uTime = wind;
    s.fragmentShader = 'uniform float uDist;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      { float q = length(vViewPosition.xy / vViewPosition.z), open = (1.0 - smoothstep(0.16, 0.36, q)) * smoothstep(0.5, 1.6, uDist - vViewPosition.z); open = max(open, (1.0 - smoothstep(2.0, 5.0, vViewPosition.z)) * step(4.0, uDist)); if (open * 0.86 > fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))))) discard; }`);
    if (sway) s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed.x += sin(uTime * 1.6 + instanceMatrix[3].x + instanceMatrix[3].z * 0.5) * ${sway} * max(0.0, position.y);`);
  };
  mat.customProgramCacheKey = () => 'st' + sway;
  return mat;
}

export function flame(scene, anim, x, y, z, s, color, light) {
  const g = fireMesh(color); g.position.set(x, y - 0.05 * s, z); g.scale.setScalar(s); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(x, y + 0.6 * s, z), 2.2 * s); g.renderOrder = 2; scene.add(g); addCell(g, scene); g.boundingSphere = undefined; // 남겨 두면 엔진이 위치를 두 번 더해 엉뚱하게 숨긴다
  if (!light) return; const l = new THREE.PointLight(color, light, 17, 1.6), o = x * 3 + z; l.position.set(x, y + 1.5, z); scene.add(l);
  anim.push((t) => { l.intensity = light * (1 + Math.sin(t * 9 + o) * 0.1 + Math.sin(t * 15 + o) * 0.07); });
}
