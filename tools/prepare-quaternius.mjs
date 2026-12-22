// Quaternius 원본 FBX(CC0)를 게임용 GLB로 바꾼다. 재질 색은 정점 색으로 구워 모델 하나를 한 번에 그리게 한다.
// 사용: node tools/prepare-quaternius.mjs <마을 팩 폴더> <던전 팩 폴더> <몬스터 팩 폴더>
import { readFileSync, writeFileSync, statSync, readdirSync } from 'node:fs';
globalThis.window = globalThis.self = globalThis;
globalThis.document = { createElementNS: () => ({ addEventListener() {}, removeEventListener() {} }) };
globalThis.FileReader = class { readAsArrayBuffer(b) { b.arrayBuffer().then((r) => { this.result = r; this.onloadend(); }); } };
const THREE = await import('three');
const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
const { mergeGeometries } = await import('three/addons/utils/BufferGeometryUtils.js');
const { NodeIO } = await import('@gltf-transform/core');
const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions');
const { weld, quantize, prune, dedup, resample } = await import('@gltf-transform/functions');
const [, , VIL, DUN, MON] = process.argv;
if (!MON) throw new Error('원본 폴더 세 곳의 경로가 필요합니다');

// 이름: [폴더, 원본, 배율(원본 단위 → m), 옵션]. skip=뺄 재질, cut=보이지 않아 버릴 면
const down = (n) => n.y < -0.3;
const P = {
  house1: [VIL, 'House_1', 0.0195], house2: [VIL, 'House_2', 0.0195], inn: [VIL, 'Inn', 0.02], smithy: [VIL, 'Blacksmith', 0.0175], tower: [VIL, 'Bell_Tower', 0.022], mill: [VIL, 'Mill', 0.023],
  well: [VIL, 'Well', 0.026], stand1: [VIL, 'MarketStand_1', 0.027], stand2: [VIL, 'MarketStand_2', 0.027], cart: [VIL, 'Cart', 0.027], vbarrel: [VIL, 'Barrel', 0.05], vcrate: [VIL, 'Crate', 0.055], bench: [VIL, 'Bench_1', 0.026], hay: [VIL, 'Hay', 0.06], bags: [VIL, 'Bags', 0.05], cauldron: [VIL, 'Cauldron', 0.03],
  floor: [DUN, 'Floor_Modular', 0.02, { cut: down }], wall: [DUN, 'Wall_Modular', 0.02, { cut: (n) => n.z < -0.3 || down(n) }], column: [DUN, 'Column', 0.01, { cut: down }], torch: [DUN, 'Torch', 0.011, { skip: ['Fire'] }],
  trap: [DUN, 'Trap_empty', 0.0195, { cut: down }], spikes: [DUN, 'Spikes', 0.0195, { cut: down }], chest: [DUN, 'Chest', 0.0125, { cut: down }], chestOpen: [DUN, 'Chest_Gold', 0.0125, { skip: ['Gold'] }],
  horse: [DUN, 'Statue_Horse', 0.0062], banner: [DUN, 'Banner_wall', 0.009], barrel: [DUN, 'Barrel', 0.009], table: [DUN, 'Table_Big', 0.0095], chair: [DUN, 'Chair', 0.0095], skull: [DUN, 'Skull', 0.007], vase: [DUN, 'Vase', 0.02],
};
const M = { slime: 'Slime', bat: 'Bat', dragon: 'Dragon' };
const fbx = (dir, n) => { const f = readdirSync(dir, { recursive: true }).find((x) => x.endsWith(`/${n}.fbx`)); if (!f) throw new Error(`${n}.fbx 없음`); const b = readFileSync(`${dir}/${f}`); return new FBXLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), ''); };

// 재질 색 → 정점 색. FBX의 색은 이미 선형 값이라 로더의 변환을 되돌린다. 창문은 불 켜진 색으로 바꾼다
function bake(mesh, skip = []) {
  const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone(), mats = [].concat(mesh.material), n = g.attributes.position.count, col = new Float32Array(n * 3), keep = [];
  for (const q of g.groups.length ? g.groups : [{ start: 0, count: n, materialIndex: 0 }]) {
    const m = mats[q.materialIndex]; if (skip.includes(m.name)) continue; const c = m.name === 'Windows' ? new THREE.Color(0xffd27a) : m.color.clone().convertLinearToSRGB();
    for (let i = q.start; i < Math.min(n, q.start + q.count); i++) { c.toArray(col, i * 3); keep.push(i); }
  }
  const o = new THREE.BufferGeometry(); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  for (const k of ['position', 'color', 'skinIndex', 'skinWeight']) { const a = g.attributes[k]; if (!a) continue; const s = a.itemSize, r = new a.array.constructor(keep.length * s); keep.forEach((v, i) => { for (let j = 0; j < s; j++) r[i * s + j] = a.array[v * s + j]; }); o.setAttribute(k, new THREE.BufferAttribute(r, s)); }
  return o;
}
const mat = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
async function save(root, animations, to) {
  const doc = await io.readBinary(new Uint8Array(await new GLTFExporter().parseAsync(root, { binary: true, animations, onlyVisible: false })));
  await doc.transform(weld(), resample(), dedup(), quantize({ quantizePosition: 13, quantizeColor: 12 }), prune({ keepLeaves: true, keepAttributes: true })); await io.write(to, doc); console.log(to, Math.round(statSync(to).size / 1024) + 'KB');
}

// 떨어진 덩어리 중 조건에 맞는 것만 떼어낸다 (풍차 날개)
function split(pos, col, pick) {
  const n = pos.length / 9, par = [...Array(n).keys()], find = (i) => { while (par[i] !== i) i = par[i] = par[par[i]]; return i; }, seen = new Map();
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const q = [0, 1, 2].map((j) => pos[i * 9 + k * 3 + j].toFixed(3)).join(); if (seen.has(q)) par[find(i)] = find(seen.get(q)); else seen.set(q, i); }
  const bx = new Map(); for (let i = 0; i < n; i++) { const r = find(i); if (!bx.has(r)) bx.set(r, new THREE.Box3()); for (let k = 0; k < 3; k++) bx.get(r).expandByPoint(new THREE.Vector3(...pos.slice(i * 9 + k * 3, i * 9 + k * 3 + 3))); }
  const A = [[], []], B = [[], []]; for (let i = 0; i < n; i++) { const t = pick(bx.get(find(i))) ? B : A; t[0].push(...pos.slice(i * 9, i * 9 + 9)); t[1].push(...col.slice(i * 9, i * 9 + 9)); } return [A, B];
}
const all = new THREE.Group();
for (const [name, [dir, file, k, o = {}]] of Object.entries(P)) {
  const src = fbx(dir, file); src.updateMatrixWorld(true); const pos = [], col = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), nrm = new THREE.Vector3();
  src.traverse((m) => {
    if (!m.isMesh) return; const g = bake(m, o.skip).applyMatrix4(m.matrixWorld), p = g.attributes.position, flip = m.matrixWorld.determinant() < 0;
    for (let i = 0; i < p.count; i += 3) {
      const t = flip ? [i, i + 2, i + 1] : [i, i + 1, i + 2]; [a, b, c].forEach((v, j) => v.fromBufferAttribute(p, t[j])); nrm.crossVectors(b.clone().sub(a), c.clone().sub(a)); if (nrm.lengthSq() < 1e-9) continue; if (o.cut?.(nrm.normalize())) continue;
      for (const j of t) { pos.push(p.getX(j) * k, p.getY(j) * k, p.getZ(j) * k); col.push(g.attributes.color.getX(j), g.attributes.color.getY(j), g.attributes.color.getZ(j)); }
    }
  });
  let blade; if (name === 'mill') { const [A, B] = split(pos, col, (b) => b.min.z > 2.8); pos.length = col.length = 0; A[0].forEach((v) => pos.push(v)); A[1].forEach((v) => col.push(v)); blade = B; }
  // 바닥 가운데를 원점으로 맞춘다
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeBoundingBox(); const q = g.boundingBox; g.translate(-(q.min.x + q.max.x) / 2, -q.min.y, -(q.min.z + q.max.z) / 2);
  if (blade) { const w = new THREE.BufferGeometry(), cx = -(q.min.x + q.max.x) / 2, cz = -(q.min.z + q.max.z) / 2; w.setAttribute('position', new THREE.Float32BufferAttribute(blade[0], 3)); w.setAttribute('color', new THREE.Float32BufferAttribute(blade[1], 3)); w.translate(cx, -q.min.y, cz); const t = new THREE.Mesh(w, mat()); t.name = 'blades'; t.userData.hub = [0.04 + cx, 7.18 - q.min.y, 3 + cz]; all.add(t); console.log('blades', blade[0].length / 9 + '면'); }
  const m = new THREE.Mesh(g, mat()); m.name = name; all.add(m); console.log(name.padEnd(10), pos.length / 9 + '면', [q.max.x - q.min.x, q.max.y - q.min.y, q.max.z - q.min.z].map((v) => v.toFixed(2)).join(' × '));
}
await save(all, [], 'assets/models/props.glb');
for (const [name, file] of Object.entries(M)) {
  const src = fbx(MON, file), ms = []; src.updateMatrixWorld(true); src.traverse((m) => { if (m.isMesh) { m.geometry = bake(m); m.material = mat(); ms.push(m); } });
  const body = ms.find((m) => m.name !== 'Eyes'), eyes = ms.find((m) => m.name === 'Eyes');
  if (eyes) { // 눈은 별도 뼈대라 몸을 따라가지 않는다 → 머리 뼈에 붙인다
    const g = eyes.geometry, h = body.skeleton.bones.findIndex((b) => b.name === 'Head'); g.applyMatrix4(body.matrixWorld.clone().invert().multiply(eyes.matrixWorld)); const I = g.attributes.skinIndex, W = g.attributes.skinWeight; for (let i = 0; i < I.count; i++) { I.setXYZW(i, h, 0, 0, 0); W.setXYZW(i, 1, 0, 0, 0); }
    body.geometry = mergeGeometries([body.geometry, g]); eyes.removeFromParent(); src.getObjectByName('EyeArmature')?.removeFromParent();
  }
  for (const c of src.animations) c.name = c.name.split('|').pop().split('_').pop();
  await save(src, src.animations, `assets/models/${name}.glb`);
}
writeFileSync('assets/LICENSE-Quaternius.txt', readFileSync(`${VIL}/License.txt`));
