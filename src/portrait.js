// 게임 안의 3D 인물을 한 번 찍어 초상화로 쓴다. 같은 모습이면 다시 찍지 않는다
import * as THREE from 'three';
const LAYER = 5, cam = new THREE.PerspectiveCamera(24, 1, 0.1, 30), shots = new Map(), dir = new THREE.Vector3(), bgs = {};
cam.layers.set(LAYER);
function backdrop(name, inner, outer) {
  if (bgs[name]) return bgs[name]; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, name === 'hero' ? 112 : 46, 4, 64, 64, 92); g.addColorStop(0, inner); g.addColorStop(1, outer); x.fillStyle = g; x.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (bgs[name] = t);
}
// root=인물, o={h: 바라보는 높이, d: 거리, fov, turn: 비껴 선 각도, w, H: 찍을 크기}
function shoot(G, root, o, bg) {
  const { r, scene } = G, sm = r.shadowMap, lights = [], keep = { bg: scene.background, near: scene.fog.near, far: scene.fog.far, auto: sm.autoUpdate, need: sm.needsUpdate, vis: root.visible }, W = r.domElement.width, H = r.domElement.height, pr = r.getPixelRatio(), k = Math.min(1, W / o.w, H / o.H), w = Math.floor(o.w * k), h = Math.floor(o.H * k), P = root.position, a = root.rotation.y;
  const out = document.createElement('canvas'); out.width = w; out.height = h;
  // 조명의 개수가 바뀌면 재질을 다시 준비하느라 멈칫하므로, 수는 그대로 두고 세기와 방향만 잠시 바꾼다
  scene.traverse((l) => { if (!l.isLight) return; l.layers.enable(LAYER); if (l.isPointLight) return; const s = { l, i: l.intensity, c: l.color.clone(), p: l.position.clone(), sh: l.shadow?.intensity }; lights.push(s); l.color.set(l.isDirectionalLight ? 0xffe6c4 : 0xe4e6ff); l.intensity = l.isDirectionalLight ? 2.6 : 2.1; if (l.isDirectionalLight) { l.shadow.intensity = 0; dir.set(Math.sin(a + 0.95) * 9, 9, Math.cos(a + 0.95) * 9); l.position.copy(l.target.position).add(dir); l.updateMatrixWorld(); } });
  root.traverse((m) => m.layers.enable(LAYER)); root.visible = true; root.updateMatrixWorld(true);
  cam.fov = o.fov; cam.aspect = w / h; cam.updateProjectionMatrix(); cam.position.set(P.x + Math.sin(a + o.turn) * o.d, P.y + o.h + 0.15, P.z + Math.cos(a + o.turn) * o.d); cam.lookAt(P.x, P.y + o.h, P.z);
  scene.background = bg; scene.fog.near = 200; scene.fog.far = 400; sm.autoUpdate = false; sm.needsUpdate = false;
  try { r.setScissorTest(true); r.setViewport(0, 0, w / pr, h / pr); r.setScissor(0, 0, w / pr, h / pr); r.render(scene, cam); out.getContext('2d').drawImage(r.domElement, 0, H - h, w, h, 0, 0, w, h); } finally {
    r.setScissorTest(false); r.setViewport(0, 0, W / pr, H / pr); scene.background = keep.bg; scene.fog.near = keep.near; scene.fog.far = keep.far; sm.autoUpdate = keep.auto; sm.needsUpdate = keep.need; root.visible = keep.vis; root.traverse((m) => m.layers.disable(LAYER));
    for (const s of lights) { s.l.intensity = s.i; s.l.color.copy(s.c); s.l.position.copy(s.p); if (s.l.isDirectionalLight) s.l.shadow.intensity = s.sh; s.l.updateMatrixWorld(); }
    G.post.render(scene, G.cam); // 초상화가 게임 화면에 잠깐이라도 비치지 않게 바로 다시 그린다
  }
  return out;
}
const put = (box, G, key, make) => { let c = shots.get(key); if (!c) { try { c = make(); } catch { return; } if (shots.size > 24) shots.delete(shots.keys().next().value); shots.set(key, c); } if (box.firstChild !== c) box.replaceChildren(c); };
export const drawFace = (box, G, n) => put(box, G, 'npc-' + n.id, () => shoot(G, n.actor.root, { h: 1.62, d: 3.1, fov: 25, turn: 0.16, w: 320, H: 320 }, backdrop('face', '#b39ccc', '#4b3863')));
export const drawHero = (box, G) => { const p = G.player; put(box, G, ['hero', p.cls, p.eq.weapon?.r ?? 'x', p.eq.armor?.r ?? 'x'].join('-'), () => shoot(G, p.actor.root, { h: 1.25, d: 6.4, fov: 27, turn: 0.4, w: 300, H: 400 }, backdrop('hero', '#e8b866', '#3a2619'))); };
