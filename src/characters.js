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
import { painted, capeTex } from './paint.js';
import { FOES, BARE, drake } from './foes.js';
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
    model.traverse((o) => { if (o.isMesh) { this.meshes.push(o); o.castShadow = true; o.receiveShadow = false; o.frustumCulled = false; if (!seen.has(o.material)) { const m = o.material.clone(); if (m.isMeshStandardMaterial || m.isMeshLambertMaterial) { rim(m); if (model.userData.fine && !m.map && !m.flatShading) painted(m); } m.userData.e = m.emissive.clone(); m.userData.i = m.emissiveIntensity; seen.set(o.material, m); this.mats.push(m); } o.material = seen.get(o.material); } });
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
  hitFlash(c = 0xffffff, t = 0.12) { this.flash = t; this.flashColor = c; }
  update(dt) {
    this.mixer.update(dt);
    if (this.flash > 0) { this.flash -= dt; const on = this.flash > 0; for (const m of this.mats) { if (on) { m.emissive.set(this.flashColor); m.emissiveIntensity = 0.75; } else { m.emissive.copy(m.userData.e); m.emissiveIntensity = m.userData.i; } } }
  }
  // 장비가 바뀌어 새로 만든 몸으로 갈아입는다. 뿌리(위치)와 하던 동작은 그대로 이어 간다
  swap(old) { const a = old.acts[old.cur]; old.model.removeFromParent(); this.root = old.root; this.root.add(this.model); this.sh = undefined; if (a) this.play(old.cur, { fade: 0, at: a.time, once: a.loop === THREE.LoopOnce, speed: a.timeScale }); this.update(0); old.root = new THREE.Group(); old.root.add(old.model); old.dispose(); return this; }
  dispose() { this.root.removeFromParent(); if (this.own) this.root.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); this.mixer.stopAllAction(); this.mats.forEach((m) => m.dispose()); this.root.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); }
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
// 비율 조정: 뼈마다 부위 크기(K)와 다음 뼈까지의 거리(L)를 바꾼다. 동작 파일은 그대로 쓴다
const sides = (o) => { const r = {}; for (const [k, v] of Object.entries(o)) if (/^(upper|lower|hand|foot|wrist)/.test(k)) { r[k.replace(/l$/, '') === k ? k + 'l' : k] = v; r[k.replace(/l$/, '') + 'r'] = v; } else r[k] = v; return r; };
function reshape(act, m, K, L, hipK) {
  K = sides(K); L = sides(L); const seen = new Set();
  m.traverse((x) => { const sk = x.isSkinnedMesh && x.skeleton; if (!sk || seen.has(sk)) return; seen.add(sk); sk.boneInverses = sk.boneInverses.map((v, i) => { const k = K[sk.bones[i].name], c = v.clone(); return k ? c.premultiply(new THREE.Matrix4().makeScale(...k)) : c; }); });
  const hip = m.getObjectByName('hips'), bs = [...Object.entries(L).map(([n, k]) => [m.getObjectByName(n), k]), [hip, hipK]], last = new Map(), up = act.update.bind(act);
  // 동작 재생기는 값이 바뀔 때만 뼈를 다시 쓰므로, 새로 쓴 값에만 배율을 곱한다
  const fit = () => { for (const [b, k] of bs) { const l = last.get(b); if (l && l.equals(b.position)) continue; if (b === hip) { const t = Math.min(1, Math.max(0, (b.position.y - 0.1) / 0.2)); b.position.y += ((k - 1) * 0.41 - 0.25 * (b.position.y - 0.41)) * t * t * (3 - 2 * t); /* 서 있을 때는 높이를 올리고 출렁임을 줄이며, 쓰러지면 바닥에 닿게 한다 */ } else b.position.multiplyScalar(k); last.set(b, b.position.clone()); } };
  act.update = (dt) => { up(dt); fit(); };
}
const BONY = { head: [0.62, 0.66, 0.64], upperleg: [0.95, 1.42, 0.95], lowerleg: [0.92, 1.42, 0.92], upperarm: [0.95, 1.15, 0.95], lowerarm: [0.95, 1.15, 0.95], chest: [1, 1.1, 0.95], spine: [0.92, 1.1, 0.92] };
// 몸·투구·무기·장식을 한 덩어리로 합친다. 장식은 무늬 그림의 가장 밝은 점에 색을 곱해 그려서 재질이 하나면 된다. 한 번 만든 모양은 같은 병종끼리 함께 쓴다
const fused = new Map(); let spot = null, hide = null;
function brightSpot(img) { const c = document.createElement('canvas'), n = (c.width = c.height = 128), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data; let b = -1, at = 0; for (let i = 0; i < n * n; i++) { const v = Math.min(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); if (v > b) { b = v; at = i; } } return { d, n, u: ((at % n) + 0.5) / n, v: (Math.floor(at / n) + 0.5) / n, c: new THREE.Color().setRGB(d[at * 4] / 255, d[at * 4 + 1] / 255, d[at * 4 + 2] / 255, THREE.SRGBColorSpace) }; }
function fuse(m, key, deco, wash) {
  m.updateMatrixWorld(true); let main; const rigid = []; m.traverse((o) => { if (!o.isMesh || !o.material.map) return; if (o.isSkinnedMesh) main = o; else rigid.push(o); }); const sk = main.skeleton, hands = ['handslotr', 'handslotl'].map((n) => m.getObjectByName(n)), bones = [...sk.bones, ...hands], inv = [...sk.boneInverses.map((x) => x.clone()), new THREE.Matrix4(), new THREE.Matrix4()];
  if (!fused.has(key)) {
    spot ||= brightSpot(main.material.map.image); hide ||= Object.assign(main.material.clone(), { vertexColors: true }); const back = main.bindMatrix.clone().invert(), parts = [[main, -1]];
    const add = (bone, geo, color, x, y, z, r = [0, 0, 0], s = [1, 1, 1]) => { const k = new THREE.Mesh(geo); k.position.set(x, y, z); k.rotation.set(...r); k.scale.set(...s); m.add(k); k.updateMatrixWorld(true); m.getObjectByName(bone).attach(k); k.updateMatrixWorld(true); k.userData.c = new THREE.Color(color); if (wash) for (const q of ['r', 'g', 'b']) k.userData.c[q] /= Math.max(0.12, wash[q]); rigid.push(k); };
    deco?.({ add, THREE, S: (r) => new THREE.SphereGeometry(r, 10, 8), C: (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n), B: (x, y, z) => new THREE.BoxGeometry(x, y, z), T: (r, w) => new THREE.TorusGeometry(r, w, 5, 18) });
    for (const o of rigid) { let p = o.parent; while (p && !bones.includes(p)) p = p.parent; parts.push([o, bones.indexOf(p)]); }
    const pos = [], nor = [], uv = [], col = [], si = [], sw = [], idx = [], v = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), c = new THREE.Color();
    for (const [o, b] of parts) { const g = o.geometry, a = g.attributes, n = a.position.count, base = pos.length / 3, tone = o.userData.c; if (b >= 0) { M.copy(back).multiply(inv[b].clone().invert()).multiply(bones[b].matrixWorld.clone().invert()).multiply(o.matrixWorld); N.getNormalMatrix(M); }
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(a.position, i); if (b >= 0) v.applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(a.normal, i); if (b >= 0) v.applyMatrix3(N).normalize(); nor.push(v.x, v.y, v.z); if (tone) { uv.push(spot.u, spot.v); c.copy(tone).multiplyScalar(1.15 + v.y * 0.25); col.push(c.r / spot.c.r, c.g / spot.c.g, c.b / spot.c.b); } else { const U = a.uv.getX(i), V = a.uv.getY(i), t = (Math.min(spot.n - 1, Math.floor((V - Math.floor(V)) * spot.n)) * spot.n + Math.min(spot.n - 1, Math.floor((U - Math.floor(U)) * spot.n))) * 4, R = spot.d[t], hot = R > 110 && R - spot.d[t + 2] > 85; uv.push(U, V); if (hot) col.push(0.42, 0.5, 0.62); else col.push(1, 1, 1); /* 튀는 주황·빨강 천은 낡은 색으로 가라앉힌다 */ } if (b >= 0) { si.push(b, 0, 0, 0); sw.push(1, 0, 0, 0); } else for (let j = 0; j < 4; j++) { si.push(a.skinIndex.getComponent(i, j)); sw.push(a.skinWeight.getComponent(i, j)); } }
      if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(base + g.index.getX(i)); else for (let i = 0; i < n; i++) idx.push(base + i); }
    const g = new THREE.BufferGeometry(), F = (n, l, s) => g.setAttribute(n, new THREE.Float32BufferAttribute(l, s)); F('position', pos, 3); F('normal', nor, 3); F('uv', uv, 2); F('color', col, 3); F('skinWeight', sw, 4); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setIndex(idx); fused.set(key, g);
  }
  const one = new THREE.SkinnedMesh(fused.get(key), hide); main.parent.add(one); one.bind(new THREE.Skeleton(bones, inv), main.bindMatrix); main.removeFromParent(); rigid.forEach((o) => o.removeFromParent());
}
export function makeSkeleton(kind, eye = 0x66ccff, tint, form) {
  if (BEASTS[kind]) { const a = new Beast(kind, tint); if (form === 'ignis') spikes(a); return a; }
  if (kind === 'spirit') return new Spirit(eye === 0xffa030);
  const m = clone(lib[kind]), g = GEAR[kind]; if (BARE.includes(form)) for (const x of [...m.getObjectByName('head').children]) if (!x.isBone && /Hat/.test(x.name)) x.removeFromParent();
  if (g.r) m.getObjectByName('handslotr').add(clone(lib[g.r])); if (g.l) m.getObjectByName('handslotl').add(clone(lib[g.l]));
  fuse(m, form || kind, FOES[form || kind], form && tint ? new THREE.Color(tint) : null);
  const a = new Actor(m); for (const x of a.mats) if (!x.map) { x.color.set(eye); x.emissive.set(eye); x.userData.e.set(eye); } else x.color.set(tint || 0xdcd4c8);
  reshape(a, m, BONY, { lowerleg: 1.42, foot: 1.42, lowerarm: 1.15, wrist: 1.15, chest: 1.1, head: 1.25 }, 1.4); return a;
}
// 화염룡의 뿔과 가시: 뼈마다 하나로 합쳐 붙인다
function spikes(a) {
  const m = a.model, by = new Map(), p = new THREE.Vector3(), k = 0.88; a.root.updateMatrixWorld(true);
  drake((bone, h, r, o, rot, color) => { const b = m.getObjectByName(bone); if (!b) return; const g = new THREE.ConeGeometry(r * 1.45, h * 1.6, 6).translate(0, h * 0.35, 0).toNonIndexed(), c = new THREE.Color(color), n = g.attributes.position.count, l = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(l, i * 3); g.setAttribute('color', new THREE.BufferAttribute(l, 3)); b.getWorldPosition(p); g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rot))); g.translate(p.x + o[0] * k, p.y + o[1] * k, p.z + o[2] * k); if (!by.has(b)) by.set(b, []); by.get(b).push(g); });
  const mt = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, flatShading: true }); a.mats.push(mt); mt.userData.e = mt.emissive.clone(); mt.userData.i = 1; for (const [b, l] of by) { const q = new THREE.Mesh(mergeGeometries(l), mt); q.castShadow = true; q.frustumCulled = false; a.root.add(q); q.updateMatrixWorld(true); b.attach(q); a.meshes.push(q); }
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
      for (const a of ['position', 'normal']) for (let i = 0; i < n; i++) { v.fromBufferAttribute(s.attributes[a], i); g.attributes[a].setXYZ(i, v.x, v.y, v.z); } g.applyMatrix4(o.matrixWorld); if (m.userData.robe > 1 && o.parent.name === 'hips') { const q = g.attributes.position; for (let i = 0; i < n; i++) if (q.getY(i) < 0.41) { const d = 0.41 - q.getY(i), w = 1 + d * 0.45; q.setXYZ(i, q.getX(i) * w, 0.41 - d * m.userData.robe, q.getZ(i) * w); } } // 밑단을 넓혀 걸을 때 장화가 뚫고 나오지 않게 한다
     
      if (map) { g.setAttribute('uv', new THREE.Float32BufferAttribute(n * 2, 2)); for (let i = 0; i < n; i++) g.attributes.uv.setXY(i, s.attributes.uv.getX(i), s.attributes.uv.getY(i)); }
      const b = bones.indexOf(o.parent), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), c = new Float32Array(n * 3); for (let i = 0; i < n; i++) { si[i * 4] = b; sw[i * 4] = 1; const ny = g.attributes.normal.getY(i), y = g.attributes.position.getY(i), sk = o.material.userData.soft ? 0.55 : 1, sh = (1 - (0.22 - ny * 0.2) * sk) * (1 - Math.max(0, 0.9 - y) * 0.28); o.material.color.toArray(c, i * 3); c[i * 3] *= sh; c[i * 3 + 1] *= sh * (0.97 + 0.03 * ny); c[i * 3 + 2] *= sh * 1.02; }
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
  const steel = 0xb9c4d0, gold = 0xb08a48;
  const add = (bone, geo, color, x, y, z, r = [0, 0, 0], s = [1, 1, 1]) => { const k = new THREE.Mesh(geo, mat(color, color === steel || color === gold ? { metalness: 0.45, roughness: 0.4 } : {})); k.position.set(x, y, z); k.rotation.set(...r); k.scale.set(...s); m.add(k); if (color === steel) k.userData.part = 'steel'; k.updateMatrixWorld(true); m.getObjectByName(bone).attach(k); return k; };
  const S = (r) => new THREE.SphereGeometry(r, 18, 14), C = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n), P = Math.PI;
  let { skin = 0xdcab84, hair = 0x5a3825, cloth = 0x2f5f9e, cloth2 = 0x24456f, pants = 0x4a4038, boots = 0x5b3a24, armor = false, dress = false, beard = false, cape = null, hood = null, sword = false, gear = null } = o;
  const hero = o.hero, tab = hero ? { staff: 0x5a48b8, crossbow: 0x5f7f3c }[gear?.weapon] || 0x9a2a2a : cloth; if (hero) { const up = (c, k) => new THREE.Color(c).multiplyScalar(k).getHex(); cloth = up(cloth, 1.7); cloth2 = up(cloth2, 1.7); pants = up(pants, 1.4); boots = up(boots, 1.45); }
  // 머리: 턱을 좁히고 눈을 가늘게 해 차분한 인상으로
  const face = new THREE.SphereGeometry(0.4, 26, 20); { const q = face.attributes.position; for (let n = 0; n < q.count; n++) { let x = q.getX(n), y = q.getY(n), z = q.getZ(n); const t = Math.max(0, -y / 0.4); x *= 1 - 0.2 * t * t - 0.05; if (z > 0) { z *= 1 - 0.06 * t; if (y > -0.06 && y < 0.1) z -= 0.012; } y *= y < 0 ? 1.12 : 1; q.setXYZ(n, x, y, z); } face.computeVertexNormals(); }
  add('head', face, skin, 0, 1.62, 0.02, [0, 0, 0], [0.96, 0.98, 0.95]); cache[skin].userData.soft = 1; const B3 = (x, y, z) => new THREE.BoxGeometry(x, y, z), hoar = beard === true, dark = new THREE.Color(hoar ? 0x8a8680 : beard || hair).multiplyScalar(hoar ? 1 : 0.6).getHex();
  for (const x of [-0.145, 0.145]) { const g = x > 0 ? 1 : -1; add('head', S(0.06), 0xe9e4da, x, 1.6, 0.352, [0, g * 0.3, 0], [1.05, 0.7, 0.42]); add('head', S(0.034), o.eye || 0x3d5a6c, x - g * 0.004, 1.6, 0.377, [0, 0, 0], [0.92, 1.05, 0.4]); add('head', S(0.018), 0x14100f, x - g * 0.004, 1.6, 0.39, [0, 0, 0], [1, 1.1, 0.3]); add('head', S(0.008), 0xffffff, x + 0.01, 1.614, 0.396); add('head', B3(0.125, 0.02, 0.03), 0x2a1c18, x, 1.648, 0.375, [-0.1, g * 0.32, g * 0.1]); add('head', B3(0.16, 0.044, 0.05), dark, x, 1.698, 0.366, [-0.2, g * 0.3, g * 0.22 * (o.brow || 1)], [1, o.brow || 1, 1]); add('head', B3(0.1, 0.012, 0.02), 0xa87558, x, 1.548, 0.366, [0.1, g * 0.35, g * -0.12]); add('head', S(0.07), skin, x * 2.62, 1.58, 0, [0, 0, 0], [0.6, 1, 0.8]); }
  add('head', new THREE.ConeGeometry(0.04, 0.15, 5), skin, 0, 1.555, 0.4, [-0.22, 0, 0], [0.9, 1, 0.9]); add('head', B3(0.115, 0.018, 0.03), 0x7a4a3a, 0, 1.425, 0.372, [0.15, 0, 0]); if (o.stubble) { const jw = new THREE.SphereGeometry(0.404, 24, 10, 0, P, P * 0.6, P * 0.28); { const q = jw.attributes.position; for (let n = 0; n < q.count; n++) { const t = Math.max(0, -q.getY(n) / 0.4); q.setX(n, q.getX(n) * (1 - 0.2 * t * t - 0.05)); q.setY(n, q.getY(n) * 1.12); } } add('head', jw, 0xbd9069, 0, 1.62, 0.02, [0, 0, 0], [0.955, 0.98, 0.945]); }
  const strand = (x, y, z, r, h, a, b, c = hair) => add('head', new THREE.SphereGeometry(r, 8, 6), c, x, y, z, [a, 0, b], [1, h / r / 2, 0.55]);
  if (gear) { const h = clone(lib[gear.from].getObjectByName(gear.hat)); h.traverse((x) => { if (x.isMesh) { x.material = x.material.clone(); x.material.color.set(gear.tint); } }); m.getObjectByName('head').add(h); for (const g of [-1, 1]) strand(g * 0.3, 1.66, 0.22, 0.09, 0.42, 0.1, g * 0.12); strand(0.13, 1.86, 0.32, 0.1, 0.3, 1, -0.9); strand(-0.13, 1.86, 0.32, 0.1, 0.3, 1, 0.9); if (gear.hat.includes('Hat')) { add('head', new THREE.SphereGeometry(0.43, 18, 14, 0, P * 2, 0, P * 0.55), hair, 0, 1.64, -0.06, [-0.5, 0, 0]); for (const g of [-1, 1]) strand(g * 0.32, 1.45, 0.06, 0.12, 0.6, 0, g * 0.05); } }
  else if (hood) { add('head', new THREE.SphereGeometry(0.46, 22, 16, 0, P * 2, 0, P * 0.6), hood, 0, 1.65, -0.06, [-0.45, 0, 0]); add('head', new THREE.TorusGeometry(0.4, 0.035, 8, 26), cloth2, 0, 1.66, 0.12, [-0.12, 0, 0], [0.98, 1.05, 1]); add('chest', C(0.24, 0.42, 0.24), hood, 0, 1.23, 0); }
  else {
    if (o.hairdo !== 'bald') add('head', new THREE.SphereGeometry(0.425, 22, 16, 0, P * 2, 0, P * 0.52), hair, 0, 1.665, -0.045, [-0.46, 0, 0]);
    if (!beard && !o.hairdo) { const lit = new THREE.Color(hair).lerp(new THREE.Color(0xffffff), 0.03).getHex(); for (const [x, y, z, r, h, a, b, c] of [[-0.24, 1.9, 0.27, 0.12, 0.34, 2.1, 0.75], [-0.08, 1.93, 0.33, 0.12, 0.36, 2.2, 0.35, lit], [0.1, 1.95, 0.32, 0.14, 0.4, 1.9, -0.6], [0.27, 1.88, 0.22, 0.11, 0.3, 2.1, -0.9, lit], [-0.12, 2.04, 0.08, 0.18, 0.42, -0.9, 0.25, lit], [0.14, 2.05, 0.02, 0.18, 0.42, -1, -0.25], [0, 2.03, -0.16, 0.2, 0.42, -1.3, 0], [-0.26, 1.9, -0.18, 0.17, 0.4, -1.5, 0.6], [0.26, 1.9, -0.18, 0.17, 0.4, -1.5, -0.6, lit], [-0.37, 1.66, 0.08, 0.08, 0.3, 3, 0.1], [0.37, 1.66, 0.08, 0.08, 0.3, 3, -0.1], [0, 1.58, -0.38, 0.19, 0.42, -2.6, 0, lit], [-0.2, 1.57, -0.33, 0.15, 0.4, -2.7, 0.2], [0.2, 1.57, -0.33, 0.15, 0.4, -2.7, -0.2]]) add('head', new THREE.ConeGeometry(r, h, 6), c || hair, x, y, z, [a, 0, b], [1, 1, 0.75]); }
    if (beard) { for (const [x, y, z, r, h, b] of [[0, 1.24, 0.3, 0.16, 0.62, 0], [-0.13, 1.32, 0.27, 0.13, 0.48, 0.18], [0.13, 1.32, 0.27, 0.13, 0.48, -0.18], [-0.27, 1.45, 0.16, 0.1, 0.4, 0.2], [0.27, 1.45, 0.16, 0.1, 0.4, -0.2]]) strand(x, y, z, r, h, -0.12, b, hoar ? (x ? 0xd6d2c8 : 0xe6e4de) : beard); for (const g of [-1, 1]) add('head', S(0.09), hoar ? 0xe6e4de : beard, g * 0.09, 1.475, 0.37, [0, 0, g * -0.45], [1.4, 0.5, 0.6]); }
  }
  // 몸통
  add('chest', C(0.2, 0.31, 0.5), cloth, 0, 1.03, 0, [0, 0, 0], [1.12, 1, 0.85]); add('chest', C(0.105, 0.13, 0.24), skin, 0, 1.32, 0);
  add('spine', C(0.31, 0.32, 0.22), cloth, 0, 0.71, 0, [0, 0, 0], [1.1, 1, 0.86]); add('spine', C(0.345, 0.345, 0.085), 0x6b4326, 0, 0.665, 0, [0, 0, 0], [1.08, 1, 0.88]); add('spine', new THREE.BoxGeometry(0.13, 0.11, 0.05), gold, 0, 0.665, 0.3);
  add('hips', C(0.33, dress ? 0.46 : 0.4, dress ? 0.55 : 0.26), cloth2, 0, dress ? 0.38 : 0.53, 0, [0, 0, 0], [1.05, 1, 0.88]);
  if (armor) { add('chest', S(0.31), steel, 0, 1.05, 0.04, [0, 0, 0], [1.02, 0.84, 0.82]); add('chest', new THREE.OctahedronGeometry(0.065), gold, 0, 1.07, 0.315); add('chest', new THREE.TorusGeometry(0.17, 0.055, 8, 16), cape || cloth, 0, 1.27, 0.02, [P / 2, 0, 0]); }
  const lea = 0x4a2f1f, trim = gold, metal = steel; {
    const T = (bone, r, w, y, z = 0.88, c = trim) => add(bone, new THREE.TorusGeometry(r, w, 6, 28), c, 0, y, 0, [P / 2, 0, 0], [1.06, z, 1]);
    if (dress) { T('hips', 0.462, 0.018, 0.125); T('hips', 0.447, 0.01, 0.2); add('hips', B3(0.2, 0.5, 0.03), hero ? tab : new THREE.Color(cloth).multiplyScalar(1.25).getHex(), 0, 0.39, 0.365, [-0.2, 0, 0]); add('hips', B3(0.025, 0.5, 0.035), trim, -0.1, 0.39, 0.367, [-0.2, 0, 0]); add('hips', B3(0.025, 0.5, 0.035), trim, 0.1, 0.39, 0.367, [-0.2, 0, 0]); add('chest', C(0.17, 0.4, 0.26, 18), cloth2, 0, 1.17, 0, [0, 0, 0], [1.05, 1, 0.9]); add('chest', new THREE.TorusGeometry(0.395, 0.016, 6, 26), trim, 0, 1.045, 0, [P / 2, 0, 0], [1.05, 0.9, 1]); }
    else { T('hips', 0.4, 0.016, 0.41); add('hips', B3(0.22, 0.3, 0.03), tab, 0, 0.45, 0.335, [-0.16, 0, 0]); add('hips', B3(0.22, 0.022, 0.04), trim, 0, 0.31, 0.36, [-0.16, 0, 0]); }
    add('spine', B3(0.13, 0.13, 0.09), lea, 0.27, 0.61, 0.2, [0, 0.8, 0]); add('spine', B3(0.14, 0.05, 0.1), 0x5f3f2a, 0.272, 0.665, 0.203, [0, 0.8, 0]);
    if (armor) { add('chest', new THREE.TorusGeometry(0.2, 0.035, 8, 22), metal, 0, 1.25, 0.02, [P / 2, 0, 0]); add('chest', B3(0.02, 0.32, 0.03), trim, 0, 1.0, 0.31, [0.05, 0, 0]); for (const g of [-1, 1]) { add('hips', B3(0.2, 0.24, 0.03), metal, g * 0.25, 0.5, 0.24, [-0.16, g * 0.65, 0]); add('hips', B3(0.2, 0.02, 0.036), trim, g * 0.254, 0.39, 0.262, [-0.16, g * 0.65, 0]); } }
    else if (!dress && o.sash !== false) { add('chest', B3(0.07, 0.62, 0.02), lea, 0, 1.0, 0.262, [0.12, 0, 0.62]); add('chest', B3(0.09, 0.07, 0.03), trim, 0.02, 1.0, 0.275, [0.12, 0, 0.62]); }
    if (gear && gear.weapon === 'crossbow') { add('chest', C(0.1, 0.085, 0.5, 10), lea, -0.12, 1.12, -0.33, [0.1, 0, 0.45]); for (let n = 0; n < 5; n++) { add('chest', C(0.01, 0.01, 0.2, 5), 0x9a7a4a, -0.25 + (n % 3) * 0.05, 1.4 + (n % 2) * 0.03, -0.33 - (n % 2) * 0.05, [0.1, 0, 0.45]); add('chest', B3(0.045, 0.09, 0.012), 0xb9a07a, -0.28 + (n % 3) * 0.05, 1.47 + (n % 2) * 0.03, -0.335 - (n % 2) * 0.05, [0.1, n, 0.45]); } } }
  for (const s of [1, -1]) {
    const k = s > 0 ? 'l' : 'r', A = [0, 0, P / 2];
    add('upperarm' + k, C(0.085, 0.095, 0.28), cloth, s * 0.34, 1.107, 0, A); if (armor) { for (const [r, x, y] of [[0.185, 0.25, 1.17], [0.165, 0.33, 1.13], [0.145, 0.4, 1.11]]) { add('upperarm' + k, new THREE.SphereGeometry(r, 18, 10, 0, P * 2, 0, P * 0.55), metal, s * x, y - 0.03, 0, [0, 0, s * -0.45], [1.05, 0.85, 1.1]); add('upperarm' + k, new THREE.TorusGeometry(r * 0.99, 0.011, 5, 22), trim, s * x, y - 0.03, 0, [P / 2, s * -0.45, 0], [1.05, 1.1, 1]); } } else add('upperarm' + k, S(0.12), cloth, s * 0.23, 1.11, 0);
    add('lowerarm' + k, C(0.09, 0.085, 0.27), armor ? 0x6b4326 : cloth, s * 0.58, 1.107, 0, A); if (armor) add('lowerarm' + k, C(0.105, 0.105, 0.05), steel, s * 0.66, 1.107, 0, A);
    if (!armor && !dress) add('lowerarm' + k, C(0.105, 0.098, 0.2), lea, s * 0.6, 1.107, 0, A); if (dress) add('lowerarm' + k, C(0.085, 0.15, 0.2), cloth, s * 0.62, 1.107, 0, [0, 0, s * P / 2]); if (dress) add('lowerarm' + k, new THREE.TorusGeometry(0.148, 0.013, 5, 20), trim, s * 0.72, 1.107, 0, [0, P / 2, 0]);
    add('hand' + k, S(0.105), armor ? 0x6b4326 : skin, s * 0.8, 1.107, 0);
    add('upperleg' + k, C(0.125, 0.11, 0.26), pants, s * 0.17, 0.4, 0); add('lowerleg' + k, C(0.115, 0.13, 0.2), boots, s * 0.17, 0.21, 0); add('lowerleg' + k, new THREE.TorusGeometry(0.122, 0.022, 6, 18), armor ? metal : lea, s * 0.17, 0.3, 0, [P / 2, 0, 0]); if (armor) { add('lowerleg' + k, C(0.128, 0.138, 0.18, 14), metal, s * 0.17, 0.2, 0.012); add('lowerleg' + k, S(0.085), metal, s * 0.17, 0.32, 0.075, [0, 0, 0], [1, 1, 0.6]); }
    add('foot' + k, S(0.135), boots, s * 0.17, 0.09, 0.07, [0, 0, 0], [0.95, 0.72, 1.5]);
  }
  const a = { sway: null }, trimS = 0xa8823a;
  if (hero) { // 주인공: 직업 문장이 있는 망토를 한쪽으로 걸치고, 다른 쪽에는 갑옷과 짐이 보인다
    const cls = { staff: 'mage', crossbow: 'ranger' }[gear?.weapon] || 'warrior', tone = { mage: 0x3d3a86, ranger: 0x3f5a34, warrior: 0x8a2224 }[cls], L = 1.1, g = new THREE.CylinderGeometry(0.27, 0.5, L, 40, 14, true, P * 0.52, P * 0.55).translate(0, -L / 2, 0), q = g.attributes.position, uv = g.attributes.uv;
    for (let n = 0; n < q.count; n++) { const t = -q.getY(n) / L, a = Math.atan2(q.getX(n), -q.getZ(n)), w = 1 + (Math.sin(a * 11 + 1) * 0.075 + Math.sin(a * 5 + 1) * 0.04) * t; q.setXYZ(n, q.getX(n) * w, q.getY(n) + (Math.sin(a * 9 + 1) * 0.03 + Math.abs(uv.getX(n) - 0.5) * 0.12) * t * t, q.getZ(n) * w - Math.sin(t * 3.1) * 0.05); } g.computeVertexNormals();
    const c = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: capeTex(cls, tone, cls === 'mage' ? '#b9a6e8' : '#d0a354'), side: THREE.DoubleSide, roughness: 0.92 })); c.position.set(0, 1.27, 0.02); m.add(c); c.updateMatrixWorld(true); m.getObjectByName('chest').attach(c); a.sway = c;
    add('chest', new THREE.TorusGeometry(0.235, 0.062, 8, 26), new THREE.Color(tone).multiplyScalar(0.8).getHex(), 0, 1.275, -0.02, [P / 2 - 0.1, 0, 0], [1.08, 0.94, 0.9]); for (const g of [-1, 1]) add('chest', S(0.05), gold, g * 0.17, 1.225, 0.2, [0, 0, 0], [1, 1, 0.5]);
    add('spine', B3(0.15, 0.16, 0.1), lea, -0.3, 0.58, -0.14, [0, 0.9, 0]); add('spine', B3(0.16, 0.06, 0.11), 0x6d4a30, -0.302, 0.645, -0.142, [0, 0.9, 0]);
    if (cls === 'warrior') { for (let n = 0; n < 13; n++) { const q = -1.9 + n * 0.316; add('chest', S(0.1), n % 2 ? 0x8a7458 : 0x6c5844, Math.sin(q) * 0.27, 1.3, -Math.cos(q) * 0.24, [0, q, 0], [1, 0.8, 0.9]); } const q = [0.16, 0, 0.62]; add('chest', B3(0.1, 0.92, 0.055), 0x3a261b, -0.02, 0.98, -0.34, q); add('chest', B3(0.112, 0.09, 0.065), gold, -0.27, 1.34, -0.28, q); add('chest', B3(0.112, 0.1, 0.065), gold, 0.23, 0.63, -0.4, q); add('chest', B3(0.112, 0.04, 0.065), gold, -0.02, 0.98, -0.34, q); }
    if (cls === 'mage') { add('spine', B3(0.2, 0.25, 0.08), 0x5a2f3a, 0.36, 0.5, -0.05, [0, 1.3, 0]); add('spine', B3(0.17, 0.22, 0.085), 0xd8cba6, 0.367, 0.5, -0.05, [0, 1.3, 0]); }
  } else if (cape) {
    const g = new THREE.CylinderGeometry(0.25, 0.55, 1.5, 36, 8, true, P * 0.6, P * 0.8); g.translate(0, -0.75, 0); { const q = g.attributes.position; for (let n = 0; n < q.count; n++) { const t = -q.getY(n) / 1.5, a = Math.atan2(q.getX(n), -q.getZ(n)), w = 1 + Math.sin(a * 13) * 0.05 * t; q.setXYZ(n, q.getX(n) * w, q.getY(n) + Math.sin(a * 7) * 0.02 * t, q.getZ(n) * w); } g.computeVertexNormals(); } const cm = new THREE.MeshStandardMaterial({ color: cape, side: THREE.DoubleSide, roughness: 0.9 });
    const c = new THREE.Mesh(g, cm); c.position.set(0, 1.26, 0.02); m.add(c); c.updateMatrixWorld(true); m.getObjectByName('chest').attach(c); a.sway = c; if (armor) for (let n = 0; n < 11; n++) { const q = -1.75 + n * 0.35; add('chest', S(0.1), n % 2 ? 0x6e5a48 : 0x5c4a3a, Math.sin(q) * 0.24, 1.27, -Math.cos(q) * 0.21, [0, q, 0], [1, 0.75, 0.9]); }
  }
  let arm = null; // 손에 든 무기와 그 재질(b: 날, g: 금장식)
  if (gear && gear.weapon === 'staff') { const w = new THREE.Group(), wood = mat(0x4b3324), gm = mat(trimS, { metalness: 0.4, roughness: 0.45 }), cr = new THREE.MeshStandardMaterial({ color: 0x9fb4ff, emissive: 0x4a62e8, emissiveIntensity: 0.9, roughness: 0.2, flatShading: true }), put = (geo, mt, x, y, z, r = [0, 0, 0], sc = [1, 1, 1], part) => { const q = new THREE.Mesh(geo, mt); q.position.set(x, y, z); q.rotation.set(...r); q.scale.set(...sc); if (part) q.userData.part = part; w.add(q); }; put(C(0.035, 0.045, 1.9, 8), wood, 0, 0.35, 0); put(new THREE.TorusGeometry(0.05, 0.02, 6, 14), gm, 0, 0.75, 0, [P / 2, 0, 0]); put(C(0.075, 0.04, 0.12, 8), gm, 0, 1.3, 0); for (let n = 0; n < 4; n++) { const q = n * P / 2; put(new THREE.TorusGeometry(0.17, 0.022, 6, 12, 2.3), gm, 0, 1.52, 0, [0, q, -1.3]); } put(new THREE.OctahedronGeometry(0.13), cr, 0, 1.56, 0, [0, 0.4, 0], [0.8, 1.5, 0.8], 'blade'); m.getObjectByName('handslotr').add(w); arm = { w, b: cr, g: gm }; }
  else if (gear && gear.weapon === 'crossbow') { const w = new THREE.Group(), wood = mat(0x4b3324), st = new THREE.MeshStandardMaterial({ color: 0xb9c4d0, metalness: 0.45, roughness: 0.4 }), put = (geo, mt, p, r = [0, 0, 0], part) => { const q = new THREE.Mesh(geo, mt); q.position.set(...p); q.rotation.set(...r); if (part) q.userData.part = part; w.add(q); }, B = (x, y, z) => new THREE.BoxGeometry(x, y, z);
    put(B(0.09, 0.09, 1.05), wood, [0, 0.03, 0.32]); put(B(0.075, 0.17, 0.3), wood, [0, -0.02, -0.27], [0.25, 0, 0]); put(B(0.035, 0.03, 0.8), st, [0, 0.09, 0.42], [0, 0, 0], 'blade'); put(B(0.12, 0.12, 0.09), mat(gold, { metalness: 0.45, roughness: 0.4 }), [0, 0.04, 0.78]);
    for (const g of [-1, 1]) { put(B(0.34, 0.05, 0.06), st, [g * 0.17, 0.06, 0.78], [0, g * 0.25, 0], 'blade'); put(B(0.28, 0.04, 0.045), st, [g * 0.44, 0.06, 0.66], [0, g * 0.6, 0], 'blade'); put(C(0.007, 0.007, 0.72, 5), mat(0xd8cfb8), [g * 0.28, 0.1, 0.36], [P / 2, 0, g * -0.88]); }
    put(C(0.013, 0.013, 0.62, 6), mat(0x9a7a4a), [0, 0.12, 0.5], [P / 2, 0, 0]); put(new THREE.ConeGeometry(0.03, 0.1, 5), st, [0, 0.12, 0.85], [P / 2, 0, 0], 'blade'); m.getObjectByName('handslotr').add(w); arm = { w, b: st, g: mat(gold, { metalness: 0.45, roughness: 0.4 }) }; }
  else if (gear) { const w = clone(lib[gear.weapon]); w.traverse((x) => { if (x.isMesh) { x.material = x.material.clone(); x.userData.part = 'blade'; } }); m.getObjectByName('handslotr').add(w); }
  if (sword) {
        const w = new THREE.Group(), bl = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.088, 1.35, 4), new THREE.MeshStandardMaterial({ color: 0xe4eef8, metalness: 0.5, roughness: 0.25, flatShading: true })); bl.scale.z = 0.3; bl.position.y = 0.93; bl.userData.part = 'blade';
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.24, 4), bl.material); tip.scale.z = 0.3; tip.position.y = 1.725; const gu = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.09), mat(gold, { metalness: 0.45, roughness: 0.4 })); gu.position.y = 0.23; const hd = new THREE.Mesh(C(0.045, 0.045, 0.36, 8), mat(0x4a2f22)); const po = new THREE.Mesh(S(0.075), mat(gold)); po.position.y = -0.2; const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.065), new THREE.MeshStandardMaterial({ color: 0x57c8ff, emissive: 0x2aa0ff, emissiveIntensity: 1 })); gem.position.set(0, 0.23, 0.07);
    w.add(bl, tip, gu, hd, po, gem); m.getObjectByName('handslotr').add(w); arm = { w, b: bl.material, g: mat(gold, { metalness: 0.45, roughness: 0.4 }) };
  }
  // 손에 든 물건: 팔이 흔들려도 땅과 수직으로 선다
  const held = [], hold = (k) => { const g = new THREE.Group(); m.getObjectByName('handslot' + k).add(g); held.push(g); return (geo, color, x, y, z, r = [0, 0, 0], sc = [1, 1, 1]) => { const q = new THREE.Mesh(geo, mat(color, color === steel ? { metalness: 0.45, roughness: 0.4 } : {})); q.position.set(x, y, z); q.rotation.set(...r); q.scale.set(...sc); if (color === steel) q.userData.part = 'steel'; g.add(q); }; };
  o.kit?.({ THREE, add, strand, hold, S, C, B: B3, T: (r, w) => new THREE.TorusGeometry(r, w, 6, 24), steel, gold, skin, arm, part: (geo, c, p, r = [0, 0, 0], sc = [1, 1, 1]) => { const q = new THREE.Mesh(geo, arm[c] || mat(c)); q.position.set(...p); q.rotation.set(...r); q.scale.set(...sc); if (c === 'b') q.userData.part = 'blade'; arm.w.add(q); } });
  m.userData.fine = 1; m.userData.robe = dress ? 2.1 : 1; bake(m, a.sway); const act = new Actor(m); {
    const K = { head: [0.5, 0.525, 0.515], upperlegl: [0.98, 2.1, 0.98], lowerlegl: [0.92, 2.1, 0.92], upperarml: [1, 1.24, 1], lowerarml: [0.92, 1.24, 0.92], handl: [0.76, 0.84, 0.76], footl: [0.86, 0.95, 0.9], chest: [0.96, 1.12, 0.9], spine: [0.8, 1.2, 0.82], hips: [0.8, 1.12, 0.84] };
    if (dress) { K.hips = [0.84, 1.16, 0.88]; K.lowerlegl = [0.74, 2.1, 0.74]; K.footl = [0.74, 0.9, 0.72]; } if (o.bulk) for (const n of ['chest', 'spine', 'hips', 'upperarml', 'lowerarml']) { K[n][0] *= o.bulk; K[n][2] *= o.bulk; }
    if (!dress) K.chest[0] *= 1.06;
    reshape(act, m, K, { lowerleg: 2.1, foot: 2.1, lowerarm: 1.3, wrist: 1.3, chest: 1.16, head: 1.32 }, 1.98);
    if (o.lean || held.length) { const up = act.update.bind(act), last = new Map(), e = new THREE.Euler(), q = new THREE.Quaternion(), w = new THREE.Quaternion(), L = Object.entries(o.lean || {}).map(([n, r]) => [m.getObjectByName(n), new THREE.Quaternion().setFromEuler(e.set(...r))]); act.update = (dt) => { up(dt); for (const [b, r] of L) { const l = last.get(b); if (l && l.equals(b.quaternion)) continue; b.quaternion.multiply(r); last.set(b, b.quaternion.clone()); } if (held.length) { act.root.getWorldQuaternion(w); for (const g of held) g.quaternion.copy(g.parent.getWorldQuaternion(q)).invert().multiply(w); } }; }
  } act.own = true; /* 이 몸만의 모양이라 버릴 때 함께 지운다 */ act.sway = a.sway; m.traverse((x) => { if (x.userData.part) act[x.userData.part] = x.material; }); return act;
}
