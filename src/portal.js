// 마을 포탈: 서 있는 곳에 열고 마을로 갔다가, 마을 쪽 포탈로 떠난 자리에 돌아온다
import * as THREE from 'three';
import { VILLAGE } from './data.js';
import { collide, heightAt } from './world.js';
import { burst, pillar, ring } from './fx.js';
import { banner, toast } from './ui.js';
import { dist2, rand } from './util.js';
import { sfx } from './audio.js';
export const PORTAL_CAST = 1.2, TOWN = { x: -3.2, z: 41 }; // 여는 데 걸리는 시간(초), 마을 쪽 포탈 자리
const BLUE = 0x58a8ff, inTown = (p) => dist2(p, VILLAGE) < VILLAGE.r + 3;
// 세로로 긴 푸른 소용돌이
function build() {
  const g = new THREE.Group(), mat = (color, opacity, add = true) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending });
  const oval = new THREE.Group(); oval.scale.set(0.66, 1, 1); oval.position.y = 1.65; const back = new THREE.Mesh(new THREE.CircleGeometry(1.42, 40), mat(0x0c2a66, 0.82, false)), rim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.09, 8, 48), mat(0xa9d8ff, 0.95)); oval.add(back, rim);
  const swirl = [0, 1, 2].map((i) => { const m = new THREE.Mesh(new THREE.RingGeometry(0.3 + i * 0.36, 0.5 + i * 0.36, 36, 1, i * 2, 4.1), mat([0xe4f5ff, 0x86c4ff, BLUE][i], 0.75 - i * 0.12)); m.position.z = 0.03 + i * 0.01; oval.add(m); const n = m.clone(); n.position.z *= -1; oval.add(n); return [m, n]; });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.5, 32).rotateX(-Math.PI / 2), mat(BLUE, 0.28)); floor.position.y = 0.06; g.add(oval, floor); g.userData.swirl = swirl; g.visible = false; return g;
}
export const portal = {
  // at = 밖에 연 포탈 자리(없으면 닫힘), name = 그곳 이름
  at: null, name: '', yaw: 0,
  init(G) {
    this.G = G; this.out = build(); this.town = build(); this.town.position.set(TOWN.x, heightAt(TOWN.x, TOWN.z), TOWN.z); G.scene.add(this.out, this.town); const me = this;
    G.things.push({ get x() { return me.at?.x ?? 1e6; }, get z() { return me.at?.z ?? 1e6; }, r: 2.4, label: '포탈로 마을에 돌아가기', ok: () => !!me.at, on: () => me.enter() });
    G.things.push({ ...TOWN, r: 2.4, get label() { return `포탈로 돌아가기: ${me.name}`; }, ok: () => !!me.at, on: () => me.back() });
  },
  // 지금 열 수 없는 이유
  why() {
    const G = this.G; if (G.trial.on) return '시련 중에는 포탈을 열 수 없습니다'; if (G.boss.active) return '보스와 싸우는 중에는 포탈을 열 수 없습니다'; if (G.vent || G.lamp) return '지금은 포탈을 열 수 없습니다'; if (!G.under && !G.star && inTown(G.player.pos)) return this.at ? '모닥불 앞 포탈로 돌아갈 수 있습니다' : '이미 마을에 있습니다'; return '';
  },
  cast() { const G = this.G, p = G.player, no = this.why(); if (no) return toast(no); if (p.dead || !['move', 'hit'].includes(p.state)) return; G.explore.ride(false); p.set('portal'); p.actor.play('Spellcasting', { restart: true, speed: 1.2 }); sfx('cast'); ring(p.pos.x, p.pos.z, 2, BLUE, PORTAL_CAST); },
  spawn() {
    if (this.why()) return; const G = this.G, p = G.player, at = { x: p.pos.x + Math.sin(p.yaw) * 1.7, z: p.pos.z + Math.cos(p.yaw) * 1.7 }; collide(at, 0.6); if (dist2(at, p.pos) > 2.3) { at.x = p.pos.x; at.z = p.pos.z; } // 벽 너머로 밀려나면 발밑에 연다
    this.at = at; this.yaw = p.yaw; this.name = G.under ? '잊힌 납골당' : G.star ? '별무덤' : G.hot ? '잿불 협곡' : G.cold ? '서리 고개' : '새벽 들판'; this.out.position.set(at.x, heightAt(at.x, at.z), at.z); this.age = 0; sfx('perfect'); pillar(at.x, at.z, BLUE, 1, 0.9); burst(at.x, this.out.position.y + 1.5, at.z, 0xa9d8ff, 26, { speed: 5, grav: 0 });
  },
  // 떨어져 있는 장비는 그대로 두고 오간다. 납골당에서 싸우다 만 방은 처음부터 다시 한다
  hop(fn) { const G = this.G; G.save(); G.travel(() => { const L = G.drops; G.drops = []; if (G.under) G.dun.retry(); G.cleanup(); G.drops = L; fn(); G.save(); }); sfx('perfect'); },
  enter() { const no = this.why(); if (no) return toast(no); this.hop(() => { this.G.player.place({ x: TOWN.x + 2.3, z: TOWN.z }, 0); banner('새벽 마을', '용무를 마치면 포탈로 돌아갈 수 있습니다', 2200); }); },
  back() { const { at, name, yaw } = this; if (!at) return; this.hop(() => { this.G.player.place(at, yaw); banner(name, '', 1700); this.close(); burst(at.x, heightAt(at.x, at.z) + 1.4, at.z, 0xa9d8ff, 20, { speed: 4, grav: 0 }); }); },
  close() { this.at = null; },
  draw(dt, time, cam, pos) {
    this.age = Math.min(1, (this.age ?? 1) + dt * 3);
    for (const [g, p] of [[this.out, this.at], [this.town, this.at && TOWN]]) {
      g.visible = !!p && dist2(p, pos) < 90; if (!g.visible) continue; g.rotation.y = Math.atan2(cam.position.x - p.x, cam.position.z - p.z); g.scale.setScalar(g === this.out ? Math.max(0.05, this.age) : 1); g.userData.swirl.forEach((L, i) => { L[0].rotation.z = time * (3.2 - i * 0.8); L[1].rotation.z = L[0].rotation.z; });
      if (Math.random() < dt * 9) burst(p.x + rand(-0.8, 0.8), g.position.y + rand(0.3, 2.8), p.z, 0xa9d8ff, 1, { speed: 0.5, grav: -1, life: 1, size: 0.08 });
    }
  },
};
