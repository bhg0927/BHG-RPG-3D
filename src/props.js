// Quaternius 건물·소품 모델. 정점 색 하나로 그려지므로 기존 도형과 한 메시로 합칠 수 있다
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import file from '../assets/models/props.glb';
import { at } from './geo.js';

const lib = {};
export async function loadProps() {
  const g = await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), ''); g.scene.updateMatrixWorld(true);
  g.scene.traverse((m) => {
    if (!m.isMesh) return; const s = m.geometry.toNonIndexed(), n = s.attributes.position.count, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), v = new THREE.Vector3(), c = s.attributes.color;
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(s.attributes.position, i).applyMatrix4(m.matrixWorld).toArray(pos, i * 3); col[i * 3] = c.getX(i); col[i * 3 + 1] = c.getY(i); col[i * 3 + 2] = c.getZ(i); }
    const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('color', new THREE.BufferAttribute(col, 3)); o.computeVertexNormals(); o.computeBoundingBox(); o.userData.hub = m.userData.hub; lib[m.name] = o;
  });
}
export const raw = (name) => lib[name];
export const size = (name) => lib[name].boundingBox.getSize(new THREE.Vector3());
// 원점은 바닥 가운데, 정면은 +z 방향이다
export const prop = (name, x, y, z, ry = 0, s = 1, sy = s) => at(lib[name].clone().scale(s, sy, s), x, y, z, 0, ry, 0);
export const cart = (x, z) => [prop('cart', x, 0, z, 1.2, 1.25)];
