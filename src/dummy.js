// 훈련용 허수아비: 마을에서 빌드를 시험하고 초당 피해를 잰다. 큰 것은 쓰러지지 않고, 작은 둘은 부서졌다가 다시 일어나 처치 효과를 시험할 수 있다
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { at, box, cyl, tinted, vmat } from './geo.js';
import { heightAt } from './world.js';
import { burst } from './fx.js';
import { dist2 } from './util.js';
import { sfx } from './audio.js';
import { $, show } from './ui.js';
export const YARD = { x: 6, z: 42 }, SPOTS = [{ x: 0, z: 0, k: 1.15 }, { x: -2.6, z: -1.6, k: 0.85 }, { x: 2.6, z: -1.6, k: 0.85 }];
const HOLD = 3; // 이만큼 때리지 않으면 재기를 끝낸다(초)
let shape, skin;
// 모든 조각을 한 덩어리로 합쳐 하나에 한 번만 그린다
function straw() {
  const cone = (r, h, n, c, ...a) => at(tinted(new THREE.ConeGeometry(r, h, n), c), ...a), L = [cyl(0.08, 0.1, 1.9, 6, 0x6b4a2c, 0, 0.95, 0), cyl(0.06, 0.06, 1.7, 6, 0x7a5633, 0, 1.45, 0, 0, 0, Math.PI / 2), cyl(0.36, 0.28, 0.95, 9, 0xc9a35c, 0, 1.2, 0), at(tinted(new THREE.IcosahedronGeometry(0.27, 1), 0xd8b878), 0, 1.98, 0), cyl(0.2, 0.33, 0.24, 8, 0x77706a, 0, 2.18, 0), cyl(0.21, 0.21, 0.04, 16, 0xb8402f, 0, 1.2, 0.35, Math.PI / 2), cyl(0.1, 0.1, 0.04, 12, 0xf0e2c0, 0, 1.2, 0.37, Math.PI / 2)];
  for (const y of [0.88, 1.2, 1.52]) L.push(at(tinted(new THREE.TorusGeometry(0.35 - Math.abs(y - 1.35) * 0.1, 0.035, 5, 14), 0x6e4a26), 0, y, 0, Math.PI / 2)); for (const s of [-1, 1]) L.push(cone(0.13, 0.36, 6, 0xd8b060, s * 0.88, 1.45, 0, 0, 0, s * 1.57), box(0.07, 0.03, 0.04, 0x2a1c12, s * 0.1, 2, 0.25, 0, 0, s * 0.5));
  return mergeGeometries(L);
}
function build(k) { const g = new THREE.Group(), body = new THREE.Mesh((shape ||= straw()), (skin ||= vmat())); body.castShadow = true; g.add(body); g.scale.setScalar(k); g.userData.body = body; return g; }
export const yard = {
  list: [], sum: 0, time: 0, idle: 9, best: 0,
  init(G) {
    this.G = G; const me = this;
    this.list = SPOTS.map((s, i) => { const x = YARD.x + s.x, z = YARD.z + s.z, mesh = build(s.k); mesh.position.set(x, heightAt(x, z), z); G.scene.add(mesh); return { dummy: true, kind: 'dummy', main: !i, mesh, home: { x, z }, pos: mesh.position, r: 0.5, lv: 1, def: { scale: s.k, name: '허수아비', h: 2.6 }, state: 'idle', dead: false, hp: 1, maxHp: 1, t: 0, kx: 0, kz: 0, shakeT: 0, hurt(d, from) { me.hurt(this, d, from); } }; });
  },
  near(d = 14) { const G = this.G, p = G.player.pos; return dist2(p, YARD) < d && !G.trial.on && !G.under; },
  targets() { return this.near(13) ? this.list.filter((e) => !e.dead) : []; },
  hurt(e, d, from) {
    if (e.dead) return; if (this.idle > HOLD) { this.sum = this.time = 0; } this.sum += d; this.idle = 0; e.shakeT = 0.3; e.dir = Math.atan2(e.pos.x - from.x, e.pos.z - from.z); if (e.main) return;
    if ((e.hp -= d) <= 0) { e.dead = true; e.t = 0; e.burnT = e.chill = e.shock = 0; sfx('bone'); burst(e.pos.x, e.pos.y + 1, e.pos.z, 0xe0c070, 18, { size: 0.12 }); this.G.player.slain(e); }
  },
  step(dt) {
    const near = this.near(), hp = Math.round(this.G.player.atk * 7); this.idle += dt; if (this.idle < HOLD && this.sum) this.time += dt;
    for (const e of this.list) { if (e.main) e.hp = e.maxHp = 1e9; else if (e.maxHp !== hp) e.hp = e.maxHp = hp; e.shakeT = Math.max(0, e.shakeT - dt); if (e.dead && (e.t += dt) > 1.6) { e.dead = false; e.hp = e.maxHp; } if (near) this.G.status(e, dt); }
    const rate = this.sum && this.time > 0.5 ? this.sum / this.time : 0; on = near && (this.idle < 6 || this.near(4.5)); if (on !== this.on) { this.on = on; show('#dps', on); } if (!near) this.sum = this.time = 0; if (!on) return;
    const s = rate ? `${Math.round(rate).toLocaleString('ko-KR')}|${this.time.toFixed(0)}초 동안 ${Math.round(this.sum).toLocaleString('ko-KR')}` : '-|허수아비를 때려 보세요'; if (s !== this.last) { this.last = s; const [a, b] = s.split('|'); $('#dps b').textContent = a; $('#dps small').textContent = b; }
  },
  draw(dt, pos) { for (const e of this.list) { const b = e.mesh.userData.body; e.mesh.visible = dist2(e.pos, pos) < 80; if (!e.mesh.visible) continue; const k = e.dead ? Math.min(1, e.t * 5) * (e.t > 1.3 ? (1.6 - e.t) / 0.3 : 1) : 0, a = e.shakeT > 0 ? Math.sin(e.shakeT * 40) * e.shakeT * 0.6 : 0; b.rotation.x = a * Math.cos(e.dir || 0) - k * 1.45; b.rotation.z = -a * Math.sin(e.dir || 0); } },
};
