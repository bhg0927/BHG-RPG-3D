import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import minion from '../assets/models/minion.glb';
import rogue from '../assets/models/rogue.glb';
import warrior from '../assets/models/warrior.glb';
import mage from '../assets/models/mage.glb';
import blade from '../assets/models/blade.glb';
import axe from '../assets/models/axe.glb';
import crossbow from '../assets/models/crossbow.glb';
import staff from '../assets/models/staff.glb';
import shield from '../assets/models/shield_large_a.glb';
import arrow from '../assets/models/arrow.glb';
import slime from '../assets/models/slime.glb';
import bat from '../assets/models/bat.glb';
import dragon from '../assets/models/dragon.glb';
import { rim } from './look.js';
import texUrl from '../assets/skeleton_texture.png';

const FILES = { minion, rogue, warrior, mage, blade, axe, crossbow, staff, shield, arrow, slime, bat, dragon };
// 해골과 뼈대가 다른 몬스터: 모델 배율, 떠 있는 높이, 기본·이동 동작
const BEASTS = { slime: { k: 0.0052, y: 0, idle: 'Idle', move: 'Walk', hit: 'Idle' }, bat: { lit: 1.9, k: 0.0036, y: 0.55, idle: 'Flying', move: 'Flying', hit: 'Hit' }, dragon: { atk: 1, lit: 2, k: 0.0088, y: 0.25, idle: 'Flying', move: 'Flying', hit: 'Hit' } };
const GEAR = { minion: { r: 'blade' }, rogue: { r: 'crossbow' }, warrior: { r: 'axe', l: 'shield' }, mage: { r: 'staff' } };
const lib = {}, clips = {};

export async function loadCharacters(onProgress) {
  const tex = await new THREE.TextureLoader().loadAsync(texUrl); tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace;
  const loader = new GLTFLoader(); let n = 0;
  for (const [k, bytes] of Object.entries(FILES)) {
    const g = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
    if (BEASTS[k]) { lib[k] = g.scene; BEASTS[k].clips = Object.fromEntries(g.animations.map((c) => [c.name, c])); onProgress(++n / Object.keys(FILES).length); continue; }
    g.scene.traverse((o) => { if (o.isMesh) { if (o.material.userData.textured) o.material.map = tex; else { o.material.emissive.set(0x66ccff); o.material.emissiveIntensity = 1.6; } o.material.metalness = 0; o.material.roughness = 0.85; } });
    mergeSkinned(g.scene); lib[k] = g.scene; for (const c of g.animations) clips[c.name] = c.name === 'Running_A' ? soften(c) : c;
    onProgress(++n / Object.keys(FILES).length);
  }
}

// 달릴 때 발이 닿는 순간 몸이 꺾이듯 튕기는 것을 둥글게 다듬는다
function soften(clip) {
  const c = clip.clone(), N = 48, R = 7, w = Array.from({ length: R * 2 + 1 }, (_, j) => Math.exp(-((j - R) ** 2) / 18));
  c.tracks = c.tracks.map((t) => {
    const rot = /\.quaternion$/.test(t.name), n = rot ? 4 : 3; if (!/^hips\.position$|^(hips|spine|chest|head|upperarm.|lowerarm.|wrist.|hand.)\.quaternion$/.test(t.name)) return t;
    const f = t.createInterpolant(), src = [], times = new Float32Array(N + 1), v = new Float32Array((N + 1) * n); for (let i = 0; i < N; i++) src.push([...f.evaluate((i / N) * c.duration)]);
    for (let i = 0; i <= N; i++) {
      const a = src[i % N], o = new Array(n).fill(0); times[i] = (i / N) * c.duration;
      for (let j = -R; j <= R; j++) { const b = src[(i + j + N) % N], sg = rot && a.reduce((x, y, k) => x + y * b[k], 0) < 0 ? -1 : 1; for (let k = 0; k < n; k++) o[k] += b[k] * w[j + R] * sg; }
      const l = rot ? Math.hypot(...o) : w.reduce((x, y) => x + y); for (let k = 0; k < n; k++) v[i * n + k] = o[k] / l;
    }
    return new (rot ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack)(t.name, times, v);
  }); return c;
}

// 부위별로 나뉜 메시를 재질 단위로 합쳐 드로우콜을 줄인다
function mergeSkinned(scene) {
  const groups = new Map(); scene.updateMatrixWorld(true);
  scene.traverse((o) => { if (o.isSkinnedMesh) { const k = o.material.name; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); } });
  for (const list of groups.values()) {
    if (list.length < 2) continue;
    const m = new THREE.SkinnedMesh(mergeGeometries(list.map((o) => o.geometry)), list[0].material); const p = list[0].parent;
    p.add(m); m.bind(list[0].skeleton, list[0].bindMatrix); list.forEach((o) => o.removeFromParent());
  }
}

export class Actor {
  constructor(model) {
    this.root = new THREE.Group(); this.model = model; this.root.add(model); this.mixer = new THREE.AnimationMixer(model); this.acts = {}; this.cur = null; this.mats = []; this.meshes = []; this.flash = 0;
    const seen = new Map();
    model.traverse((o) => { if (o.isMesh) { this.meshes.push(o); o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; if (!seen.has(o.material)) { const m = o.material.clone(); if (m.isMeshStandardMaterial || m.isMeshLambertMaterial) rim(m); m.userData.e = m.emissive.clone(); m.userData.i = m.emissiveIntensity; seen.set(o.material, m); this.mats.push(m); } o.material = seen.get(o.material); } });
  }
  shadow(v) { if (this.sh !== v) { this.sh = v; for (const m of this.meshes) m.castShadow = v; } }
  play(name, { fade = 0.15, once = false, speed = 1, restart = false, at = 0 } = {}) {
    if (this.cur === name && !restart) { this.acts[name].timeScale = speed; return; }
    let a = this.acts[name]; if (!a) a = this.acts[name] = this.mixer.clipAction((this.clips || clips)[name]);
    // 이어지던 비중에서 시작해야 동작이 빠르게 바뀌어도 자세가 튀지 않는다
    const prev = this.cur && this.acts[this.cur], w0 = a.isRunning() ? a.getEffectiveWeight() : 0, w1 = prev ? prev.getEffectiveWeight() : 0; a.reset(); a.time = at; a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once; a.timeScale = speed; a.setEffectiveWeight(1);
    if (prev && prev !== a) { prev._scheduleFading(fade, w1, 0); a._scheduleFading(fade, w0, 1); } a.play(); this.cur = name;
  }
  // 지금 동작이 한 바퀴에서 얼마나 진행됐는지(0~1). 걷기와 달리기를 발맞춰 바꿀 때 쓴다
  phase() { const a = this.acts[this.cur]; return a ? a.time / a.getClip().duration : 0; }
  // 왕관: 머리뼈에 붙인다
  crown() { const h = this.model.getObjectByName('head'); if (!h) return; const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: 0xf0c050, emissive: 0x6a4000, emissiveIntensity: 0.6, metalness: 0.3, roughness: 0.4, flatShading: true }); g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.43, 0.16, 12, 1, true), m)); m.side = THREE.DoubleSide; for (let i = 0; i < 8; i++) { const s = new THREE.Mesh(new THREE.ConeGeometry(0.1, i % 2 ? 0.26 : 0.44, 4), m), a = i * 0.7854; s.position.set(Math.sin(a) * 0.45, i % 2 ? 0.18 : 0.27, Math.cos(a) * 0.45); g.add(s); } g.position.y = 0.95; g.traverse((o) => { o.castShadow = !!o.isMesh; }); h.add(g); }
  hitFlash(c = 0xffffff, t = 0.12) { this.flash = t; this.flashColor = c; }
  update(dt) {
    this.mixer.update(dt);
    if (this.flash > 0) { this.flash -= dt; const on = this.flash > 0; for (const m of this.mats) { if (on) { m.emissive.set(this.flashColor); m.emissiveIntensity = 0.75; } else { m.emissive.copy(m.userData.e); m.emissiveIntensity = m.userData.i; } } }
  }
  dispose() { this.root.removeFromParent(); this.mixer.stopAllAction(); this.mats.forEach((m) => m.dispose()); this.root.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); }
}

// 얼음 정령: 뼈대 없이 결정들이 떠다니는 적
class Spirit extends Actor {
  constructor(hot) { const g = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ color: hot ? 0xffb066 : 0xa5e2ff, emissive: hot ? 0xd8480c : 0x2f86c0, emissiveIntensity: 0.7, roughness: 0.2, flatShading: true }), core = new THREE.Mesh(new THREE.OctahedronGeometry(0.62), mat); core.scale.y = 1.35; g.add(core); const orb = new THREE.Group(); for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), mat); m.scale.y = 1.9; const a = i * 1.047; m.position.set(Math.cos(a) * 1.05, Math.sin(i * 2) * 0.3, Math.sin(a) * 1.05); orb.add(m); } g.add(orb); const e = new THREE.MeshStandardMaterial({ color: 0x10304a }); for (const x of [-0.17, 0.17]) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.075, 8, 6), e); m.position.set(x, 0.12, 0.45); g.add(m); } super(g); this.core = core; this.orb = orb; this.t = Math.random() * 9; this.k = 1; this.name = 'Idle'; }
  play(n) { this.name = n; }
  update(dt) { super.update(dt); this.t += dt; const cast = /Cast|cast/.test(this.name), dead = /Death/.test(this.name), rise = /Awaken/.test(this.name); this.k = dead ? Math.max(0.01, this.k - dt * 2.5) : rise ? Math.min(1, (this.k < 1 ? this.k : 0.05) + dt * 0.6) : Math.min(1, this.k + dt * 3); this.model.scale.setScalar(this.k); this.model.position.y = 1.25 + Math.sin(this.t * 2.4) * 0.14; this.orb.rotation.y += dt * (cast ? 11 : 1.6); this.orb.scale.setScalar(cast ? 1.25 : 1); }
}
// 초록 슬라임의 정점 색을 용암색으로 바꾼 사본(한 번만 만든다)
const redGeo = new Map(), goldGeo = new Map();
function lava(g, gold) { const hotGeo = gold ? goldGeo : redGeo; if (!hotGeo.has(g)) { const n = g.clone(), a = n.attributes.color, c = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { const y = a.getY(i); c.set(gold ? [Math.min(1, y * 1.7), Math.min(1, y * 1.15), y * 0.12] : [Math.min(1, y * 1.5), y * 0.2, y * 0.03], i * 3); } n.setAttribute('color', new THREE.BufferAttribute(c, 3)); hotGeo.set(g, n); } return hotGeo.get(g); }
class Beast extends Actor {
  constructor(kind, tint) { const b = BEASTS[kind], g = new THREE.Group(); g.add(clone(lib[kind])); g.scale.setScalar(b.k); g.position.y = b.y; super(g); const gold = tint === 0xffd040; if (kind === 'slime' && (gold || tint === 0xff9468)) { g.traverse((o) => { if (o.isMesh) o.geometry = lava(o.geometry, gold); }); tint = 0; } this.b = b; this.clips = b.clips; this.k = 1; for (const m of this.mats) { if (tint) m.color.set(tint); if (b.lit) m.color.multiplyScalar(b.lit); } }
  // 해골 동작 이름을 이 몬스터가 가진 동작으로 바꿔 재생한다
  play(n, o = {}) { const b = this.b, dead = /Death/.test(n); if (/Awaken/.test(n)) this.k = 0.02; this.down = dead; const real = b.clips[n] ? n : b.atk && /Melee/.test(n) ? 'Attack' : b.atk && /Spell|Taunt/.test(n) ? 'Attack2' : dead ? 'Death' : /Hit/.test(n) ? b.hit : /Walk|Run/.test(n) ? b.move : b.idle; super.play(real, real === b.idle || real === b.move ? { ...o, once: false, restart: false } : o); }
  update(dt) { super.update(dt); const b = this.b; this.k = Math.min(1, this.k + dt * 0.7); this.model.scale.setScalar(b.k * this.k); this.model.position.y += ((this.down ? -0.1 : b.y) - this.model.position.y) * Math.min(1, dt * 5); }
}
export function makeSkeleton(kind, eye = 0x66ccff, tint) {
  if (BEASTS[kind]) return new Beast(kind, tint);
  if (kind === 'spirit') return new Spirit(eye === 0xffa030);
  const m = clone(lib[kind]), g = GEAR[kind];
  if (g.r) m.getObjectByName('handslotr').add(clone(lib[g.r])); if (g.l) m.getObjectByName('handslotl').add(clone(lib[g.l]));
  const a = new Actor(m); for (const x of a.mats) if (!x.map) { x.color.set(eye); x.emissive.set(eye); x.userData.e.set(eye); } else if (tint) x.color.set(tint);
  return a;
}
export const makeArrow = () => { const m = clone(lib.arrow); m.traverse((o) => { if (o.isMesh) o.castShadow = true; }); return m; };

// 뼈대에 붙은 수십 개의 부위를 재질별 한 덩어리로 합친다(그리기 호출 50여 회 → 몇 회)
function bake(m, skip) {
  m.updateMatrixWorld(true); const groups = new Map(), bones = [], drop = [];
  m.traverse((o) => { if (!o.isMesh || o.isSkinnedMesh || o === skip) return; const q = o.material, plain = !q.map && !q.metalness && !o.userData.part && !q.flatShading && q.emissive.getHex() === 0, k = plain ? 'plain' : q; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(o); if (!bones.includes(o.parent)) bones.push(o.parent); drop.push(o); });
  const skel = new THREE.Skeleton(bones), id = new THREE.Matrix4();
  for (const [k, list] of groups) {
    const map = k !== 'plain' && k.map, geo = mergeGeometries(list.map((o) => {
      const g = new THREE.BufferGeometry(), s = o.geometry, n = s.attributes.position.count; g.setAttribute('position', new THREE.Float32BufferAttribute(n * 3, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n * 3, 3)); const v = new THREE.Vector3();
      for (const a of ['position', 'normal']) for (let i = 0; i < n; i++) { v.fromBufferAttribute(s.attributes[a], i); g.attributes[a].setXYZ(i, v.x, v.y, v.z); } g.applyMatrix4(o.matrixWorld);
      if (map) { g.setAttribute('uv', new THREE.Float32BufferAttribute(n * 2, 2)); for (let i = 0; i < n; i++) g.attributes.uv.setXY(i, s.attributes.uv.getX(i), s.attributes.uv.getY(i)); }
      const b = bones.indexOf(o.parent), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { si[i * 4] = b; sw[i * 4] = 1; o.material.color.toArray(c, i * 3); }
      g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); if (k === 'plain') g.setAttribute('color', new THREE.BufferAttribute(c, 3));
      g.setIndex(s.index ? Array.from(s.index.array) : Array.from({ length: n }, (_, i) => i)); return g;
    }));
    const mesh = new THREE.SkinnedMesh(geo, k === 'plain' ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75 }) : k); mesh.userData.part = list[0].userData.part; m.add(mesh); mesh.updateMatrixWorld(true); mesh.bind(skel, id);
  }
  drop.forEach((o) => o.removeFromParent());
}

// ── 직접 만든 사람 모델: 같은 뼈대에 부위를 붙인다 ──
export function makeHuman(o) {
  const m = clone(lib.minion), kill = []; m.traverse((x) => { if (x.isSkinnedMesh) kill.push(x); }); kill.forEach((x) => x.removeFromParent()); m.updateMatrixWorld(true);
  const cache = {}, mat = (c, ex) => (cache[c] ||= new THREE.MeshStandardMaterial({ color: c, roughness: 0.75, ...ex }));
  const steel = 0xb9c4d0, gold = 0xd8a840;
  const add = (bone, geo, color, x, y, z, r = [0, 0, 0], s = [1, 1, 1]) => { const k = new THREE.Mesh(geo, mat(color, color === steel || color === gold ? { metalness: 0.45, roughness: 0.4 } : {})); k.position.set(x, y, z); k.rotation.set(...r); k.scale.set(...s); m.add(k); if (color === steel) k.userData.part = 'steel'; k.updateMatrixWorld(true); m.getObjectByName(bone).attach(k); return k; };
  const S = (r) => new THREE.SphereGeometry(r, 18, 14), C = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), P = Math.PI;
  const { skin = 0xf0c39c, hair = 0x5a3825, cloth = 0x2f5f9e, cloth2 = 0x24456f, pants = 0x4a4038, boots = 0x5b3a24, armor = false, dress = false, beard = false, cape = null, hood = null, sword = false, gear = null } = o;
  // 머리
  add('head', S(0.4), skin, 0, 1.62, 0.02, [0, 0, 0], [1, 0.96, 0.95]);
  for (const x of [-0.15, 0.15]) { add('head', S(0.052), 0x2a2430, x, 1.61, 0.375, [0, 0, 0], [0.9, 1.5, 0.5]); add('head', S(0.017), 0xffffff, x + 0.018, 1.645, 0.405); add('head', new THREE.BoxGeometry(0.11, 0.026, 0.03), beard ? 0xd8d8d8 : hair, x, 1.735, 0.385, [-0.25, 0, x > 0 ? 0.1 : -0.1]); add('head', S(0.07), skin, x * 2.62, 1.58, 0); }
  add('head', S(0.035), skin, 0, 1.54, 0.405);
  if (gear) { const h = clone(lib[gear.from].getObjectByName(gear.hat)); h.traverse((x) => { if (x.isMesh) { x.material = x.material.clone(); x.material.color.set(gear.tint); } }); m.getObjectByName('head').add(h); if (gear.hat.includes('Hat')) { add('head', new THREE.SphereGeometry(0.43, 18, 14, 0, P * 2, 0, P * 0.55), hair, 0, 1.64, -0.06, [-0.5, 0, 0]); } }
  else if (hood) { add('head', new THREE.SphereGeometry(0.47, 18, 14, 0, P * 2, 0, P * 0.6), hood, 0, 1.65, -0.07, [-0.45, 0, 0]); add('chest', C(0.28, 0.4, 0.2), hood, 0, 1.24, 0); }
  else {
    add('head', new THREE.SphereGeometry(0.44, 18, 14, 0, P * 2, 0, P * 0.52), hair, 0, 1.665, -0.045, [-0.42, 0, 0]);
    if (!beard) for (const [x, y, z, r, a, b] of [[-0.22, 1.9, 0.26, 0.13, 2.2, 0.5], [0, 1.93, 0.31, 0.14, 2.3, -0.15], [0.2, 1.91, 0.27, 0.12, 2.2, -0.6], [0, 2.07, -0.05, 0.2, -0.4, 0], [-0.24, 1.98, -0.12, 0.17, -0.5, 0.7], [0.24, 1.98, -0.12, 0.17, -0.5, -0.7], [0, 1.62, -0.38, 0.2, -2.3, 0], [-0.22, 1.6, -0.32, 0.15, -2.4, 0.3], [0.22, 1.6, -0.32, 0.15, -2.4, -0.3]]) add('head', new THREE.ConeGeometry(r, 0.34, 6), hair, x, y, z, [a, 0, b]);
    else { add('head', new THREE.ConeGeometry(0.27, 0.6, 9), 0xe6e4de, 0, 1.24, 0.27, [P - 0.2, 0, 0]); add('head', S(0.09), 0xe6e4de, -0.09, 1.47, 0.38, [0, 0, 0.3], [1.4, 0.6, 0.7]); add('head', S(0.09), 0xe6e4de, 0.09, 1.47, 0.38, [0, 0, -0.3], [1.4, 0.6, 0.7]); }
  }
  // 몸통
  add('chest', C(0.2, 0.31, 0.5), cloth, 0, 1.03, 0, [0, 0, 0], [1.12, 1, 0.85]); add('chest', C(0.12, 0.14, 0.14), skin, 0, 1.29, 0);
  add('spine', C(0.31, 0.32, 0.22), cloth, 0, 0.71, 0, [0, 0, 0], [1.1, 1, 0.86]); add('spine', C(0.345, 0.345, 0.085), 0x6b4326, 0, 0.665, 0, [0, 0, 0], [1.08, 1, 0.88]); add('spine', new THREE.BoxGeometry(0.13, 0.11, 0.05), gold, 0, 0.665, 0.3);
  add('hips', C(0.33, dress ? 0.46 : 0.4, dress ? 0.55 : 0.26), cloth2, 0, dress ? 0.38 : 0.53, 0, [0, 0, 0], [1.05, 1, 0.88]);
  if (armor) { add('chest', S(0.31), steel, 0, 1.04, 0.045, [0, 0, 0], [1.08, 0.86, 0.86]); add('chest', new THREE.OctahedronGeometry(0.065), gold, 0, 1.07, 0.315); add('chest', new THREE.TorusGeometry(0.17, 0.055, 8, 16), cape || cloth, 0, 1.27, 0.02, [P / 2, 0, 0]); }
  for (const s of [1, -1]) {
    const k = s > 0 ? 'l' : 'r', A = [0, 0, P / 2];
    add('upperarm' + k, C(0.085, 0.095, 0.28), cloth, s * 0.34, 1.107, 0, A); if (armor) add('upperarm' + k, S(0.175), steel, s * 0.27, 1.16, 0, [0, 0, s * -0.3], [1.1, 0.8, 1]); else add('upperarm' + k, S(0.12), cloth, s * 0.23, 1.11, 0);
    add('lowerarm' + k, C(0.09, 0.085, 0.27), armor ? 0x6b4326 : cloth, s * 0.58, 1.107, 0, A); if (armor) add('lowerarm' + k, C(0.105, 0.105, 0.05), steel, s * 0.66, 1.107, 0, A);
    add('hand' + k, S(0.105), armor ? 0x6b4326 : skin, s * 0.8, 1.107, 0);
    add('upperleg' + k, C(0.125, 0.11, 0.26), pants, s * 0.17, 0.4, 0); add('lowerleg' + k, C(0.115, 0.13, 0.2), boots, s * 0.17, 0.21, 0); add('foot' + k, S(0.135), boots, s * 0.17, 0.09, 0.07, [0, 0, 0], [0.95, 0.72, 1.5]);
  }
  const a = { sway: null };
  if (cape) {
    const g = new THREE.CylinderGeometry(0.3, 0.52, 0.98, 12, 4, true, P * 0.6, P * 0.8); g.translate(0, -0.49, 0); const cm = new THREE.MeshStandardMaterial({ color: cape, side: THREE.DoubleSide, roughness: 0.9 });
    const c = new THREE.Mesh(g, cm); c.position.set(0, 1.26, 0.02); m.add(c); c.updateMatrixWorld(true); m.getObjectByName('chest').attach(c); a.sway = c;
  }
  if (gear) { const w = clone(lib[gear.weapon]); w.traverse((x) => { if (x.isMesh) { x.material = x.material.clone(); x.userData.part = 'blade'; } }); m.getObjectByName('handslotr').add(w); }
  if (sword) {
    const w = new THREE.Group(), bl = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.105, 1.2, 4), new THREE.MeshStandardMaterial({ color: 0xe4eef8, metalness: 0.5, roughness: 0.25, flatShading: true })); bl.scale.z = 0.3; bl.position.y = 0.86; bl.userData.part = 'blade';
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.2, 4), bl.material); tip.scale.z = 0.3; tip.position.y = 1.56; const gu = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.13), mat(gold, { metalness: 0.45, roughness: 0.4 })); gu.position.y = 0.23; const hd = new THREE.Mesh(C(0.045, 0.045, 0.36, 8), mat(0x4a2f22)); const po = new THREE.Mesh(S(0.075), mat(gold)); po.position.y = -0.2; const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.065), new THREE.MeshStandardMaterial({ color: 0x57c8ff, emissive: 0x2aa0ff, emissiveIntensity: 1 })); gem.position.set(0, 0.23, 0.07);
    w.add(bl, tip, gu, hd, po, gem); m.getObjectByName('handslotr').add(w);
  }
  bake(m, a.sway); const act = new Actor(m); act.sway = a.sway; m.traverse((x) => { if (x.userData.part) act[x.userData.part] = x.material; }); return act;
}
