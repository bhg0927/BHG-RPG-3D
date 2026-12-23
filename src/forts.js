// 점령할 수 있는 야영지(목책)와 숨은 보물의 모양
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { box, cyl, tinted, at, vmat, std, flame } from './geo.js';
import { prop } from './props.js';
import { addCell } from './terrain.js';
import { rng } from './util.js';
import { FORTS } from './data.js';

export const FORT_R = 8.5;
const cloth = [std(0xa8322a, { side: THREE.DoubleSide }), std(0x3f86d0, { side: THREE.DoubleSide })], flags = [];
// free(x, z): 길·용암처럼 막으면 안 되는 자리가 아닌가
export function buildForts(root, anim, circles, reg, height, free) {
  for (const f of FORTS.filter((q) => q.reg === reg)) {
    const R = rng(Math.round(Math.abs(f.x * 7 + f.z * 13))), P = [], turn = R() * 6.28, spot = (a, r) => { const x = f.x + Math.sin(a + turn) * r, z = f.z + Math.cos(a + turn) * r; return { x, z, y: height(x, z) }; };
    // 뾰족한 말뚝 울타리: 드나드는 곳 셋을 비운다
    for (let i = 0; i < 72; i++) { const a = (i / 72) * 6.283, gate = (i % 24) < 9; if (gate) continue; const { x, z, y } = spot(a, FORT_R + (R() - 0.5) * 0.3); if (!free(x, z)) continue; const h = 2 + R() * 0.7, c = [0x6b4a30, 0x7d5838, 0x5a3f2a][i % 3]; P.push(cyl(0.2, 0.24, h, 5, c, x, y + h / 2 - 0.2, z, (R() - 0.5) * 0.12, R() * 3, (R() - 0.5) * 0.12), at(tinted(new THREE.ConeGeometry(0.2, 0.5, 5), 0xb08a5a), x, y + h + 0.02, z)); circles.push({ x, z, r: 0.42 }); }
    // 천막 둘, 짐, 모닥불, 깃대
    for (const [a, c] of [[0.9, 0x7a5a40], [3, 0x5f5148]]) { const { x, z, y } = spot(a, 6); if (!free(x, z)) continue; P.push(at(tinted(new THREE.ConeGeometry(1.9, 2.6, 6), c), x, y + 1.2, z, 0, R() * 3), at(tinted(new THREE.ConeGeometry(0.75, 1.7, 3), 0x241c22), x - Math.sin(a + turn) * 1.05, y + 0.75, z - Math.cos(a + turn) * 1.05, 0, a + turn)); circles.push({ x, z, r: 1.6 }); }
    { const { x, z, y } = spot(4.9, 6.2); if (free(x, z)) { P.push(prop('vcrate', x, y, z, R() * 3), prop('vbarrel', x + 1, y, z + 0.5)); circles.push({ x, z, r: 0.65 }, { x: x + 1, z: z + 0.5, r: 0.45 }); } }
    const y = height(f.x, f.z); for (let i = 0; i < 8; i++) P.push(at(tinted(new THREE.DodecahedronGeometry(0.22, 0), 0x7f7a74), f.x + Math.cos(i * 0.785) * 0.8, y + 0.1, f.z + Math.sin(i * 0.785) * 0.8)); circles.push({ x: f.x, z: f.z, r: 0.75 }); flame(root, anim, f.x, y + 0.1, f.z, 0.85, 0xff8a2b);
    const q = spot(2, 3.4); P.push(cyl(0.09, 0.12, 6.4, 6, 0x4b3222, q.x, q.y + 3.2, q.z), at(tinted(new THREE.OctahedronGeometry(0.2), 0xe8c06a), q.x, q.y + 6.5, q.z)); circles.push({ x: q.x, z: q.z, r: 0.3 });
    const m = new THREE.Mesh(mergeGeometries(P), vmat()); m.castShadow = m.receiveShadow = true; m.geometry.computeBoundingSphere(); root.add(m); addCell(m, root);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.3, 6, 1).translate(1, 0, 0), cloth[0]); flag.position.set(q.x, q.y + 5.5, q.z); flag.castShadow = true; root.add(flag); flags[f.i] = flag; anim.push((t) => { flag.rotation.y = 0.6 + Math.sin(t * 1.3 + f.i) * 0.35; flag.scale.y = 1 + Math.sin(t * 4 + f.i) * 0.04; });
    f.chest = spot(3.95, 5.6); f.face = 3.95 + turn + Math.PI;
  }
}
export const setFlag = (i, mine) => { if (flags[i]) flags[i].material = cloth[mine ? 1 : 0]; };
let mound; export function makeMound() { mound ||= mergeGeometries([at(tinted(new THREE.SphereGeometry(0.9, 9, 5).scale(1, 0.34, 1).toNonIndexed(), 0x6f5238), 0, 0.02, 0), box(1.1, 0.08, 0.2, 0xd8c08a, 0, 0.34, 0, 0, 0.8, 0), box(1.1, 0.08, 0.2, 0xd8c08a, 0, 0.35, 0, 0, -0.8, 0)].map((g) => (g.index ? g.toNonIndexed() : g))); const m = new THREE.Mesh(mound, vmat()); m.receiveShadow = true; return m; }
