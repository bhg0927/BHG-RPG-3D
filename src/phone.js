// 휴대폰 전용 기능: 전체 화면, 진동, 버튼 크기, 시점 자동 회전, 홈 화면 앱
import { $, show } from './ui.js';
import { input, isTouch, looking } from './input.js';
import { angDiff, clamp } from './util.js';
import { opt } from './options.js';
import { sfx } from './audio.js';
const d = document, el = d.documentElement, SIZE = [['작게', 0.85], ['보통', 1], ['크게', 1.2]];
const app = () => matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches || !!navigator.standalone;
const canFull = () => isTouch && !!d.fullscreenEnabled && !app(), full = () => !!d.fullscreenElement;
export const buzz = (p) => { if (isTouch && opt.buzz) try { navigator.vibrate?.(p); } catch { /* 진동이 없는 기기 */ } };
const goFull = () => { try { el.requestFullscreen({ navigationUI: 'hide' })?.catch?.(() => {}); } catch { /* 지원하지 않는 브라우저 */ } };
export function initPhone(save) {
  const size = () => { input.ui = SIZE[opt.ui][1]; el.style.setProperty('--ui', input.ui); $('#uiSize').textContent = '버튼 크기: ' + SIZE[opt.ui][0]; };
  const text = () => { $('#buzz').textContent = '진동: ' + (opt.buzz ? '켜짐' : '꺼짐'); $('#auto').textContent = '시점 자동 회전: ' + (opt.auto ? '켜짐' : '꺼짐'); for (const b of ['#full', '#full2']) $(b).textContent = '전체 화면: ' + (full() ? '켜짐' : '꺼짐'); };
  for (const b of ['#full', '#full2']) { show(b, canFull()); $(b).onclick = () => { opt.full = full() ? 0 : 1; if (full()) d.exitFullscreen(); else goFull(); save(); sfx('ui'); }; }
  show('#buzz', !!navigator.vibrate);
  // 전에 전체 화면을 켰다면 게임을 시작할 때 다시 켠다(브라우저가 누르는 순간에만 허용한다)
  for (const b of ['#cont', '#clsOk']) $(b).addEventListener('click', () => { if (opt.full && canFull() && !full()) goFull(); });
  d.addEventListener('fullscreenchange', text);
  $('#uiSize').onclick = () => { opt.ui = (opt.ui + 1) % 3; size(); save(); sfx('ui'); };
  $('#buzz').onclick = () => { opt.buzz = opt.buzz ? 0 : 1; text(); save(); sfx('ui'); buzz(40); };
  $('#auto').onclick = () => { opt.auto = opt.auto ? 0 : 1; text(); save(); sfx('ui'); };
  size(); text(); install();
}
// 손으로 시점을 돌리지 않는 동안, 옆으로 달리면 그쪽을 천천히 바라보고 보스전에서는 보스를 화면 안에 둔다
let idle = 0, turn = 0;
export function autoLook(dt, p, boss) {
  const m = Math.hypot(input.jx, input.jy); idle = looking() ? 0 : idle + dt; let want = 0;
  if (opt.auto && isTouch && idle > 0.7) {
    if (boss) { const a = angDiff(input.yaw, Math.atan2(boss.pos.x - p.pos.x, boss.pos.z - p.pos.z)); if (Math.hypot(boss.pos.x - p.pos.x, boss.pos.z - p.pos.z) > 2.5) want = Math.sign(a) * clamp((Math.abs(a) - 0.45) * 2.2, 0, 2); }
    else if (m > 0.3 && p.state === 'move') want = -input.jx * (input.jy > 0.6 ? 0.25 : 1) * 0.8;
  }
  turn += (want - turn) * (1 - Math.exp(-5 * dt)); if (looking()) turn = 0; if (Math.abs(turn) > 0.002) input.yaw += turn * dt;
}
// 공개 주소에서만: 홈 화면에 추가하면 앱처럼 열리고, 한 번 연 뒤에는 인터넷 없이도 실행된다
function install() {
  if (!/\.github\.io$/.test(location.hostname) && !/[?&]pwa/.test(location.search)) return;
  for (const [rel, href] of [['manifest', 'manifest.webmanifest'], ['icon', 'icons/icon-192.png'], ['apple-touch-icon', 'icons/icon-192.png']]) { const l = d.createElement('link'); l.rel = rel; l.href = href; d.head.append(l); }
  navigator.serviceWorker?.register('sw.js').catch(() => {});
}
