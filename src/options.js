// 화질 · 소리 · 시점 설정. 진행 저장과 따로 보관한다
import { $ } from './ui.js';
import { input } from './input.js';
import { audio, sfx } from './audio.js';
import { music } from './music.js';
import { initPhone } from './phone.js';
import { DIFF } from './data.js';
const KEY = 'bhg-rpg-3d-opt', Q = ['auto', 'high', 'low'], QN = { auto: '자동', high: '높음', low: '낮음 (빠름)' }, Z = [['가까움', 8.5], ['보통', 10.8], ['멀리', 13.5]];
export const opt = { shake: 1, q: 'auto', sfx: 1, bgm: 1, sens: 1, zoom: 1, ui: 1, buzz: 1, auto: 1, full: 0 };
export function initOptions(G) {
  try { const s = JSON.parse(localStorage.getItem(KEY)) || { zoom: Number(localStorage.getItem('bhg-rpg-3d-save-zoom') ?? 1) }; if (Q.includes(s.q)) opt.q = s.q; for (const [k, a, b] of [['sfx', 0, 1], ['bgm', 0, 1], ['sens', 0.4, 2]]) if (s[k] >= a && s[k] <= b) opt[k] = s[k]; for (const k of ['shake', 'buzz', 'auto']) if (s[k] === 0) opt[k] = 0; if (s.full === 1) opt.full = 1; if ([0, 1, 2].includes(s.ui)) opt.ui = s.ui; if (Z[s.zoom]) opt.zoom = s.zoom; } catch { /* 기본값 사용 */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(opt)); } catch { /* 저장 불가 환경 */ } };
  const sound = () => { audio.vol = opt.sfx; music.vol = opt.bgm; input.sens = opt.sens; for (const k of ['sfx', 'bgm', 'sens']) $(`#o-${k} output`).textContent = Math.round(opt[k] * 100) + '%'; };
  const zoom = () => { input.dist = Z[opt.zoom][1]; $('#zoom').textContent = '시점 거리: ' + Z[opt.zoom][0]; }, quality = () => { G.setQuality(opt.q); $('#quality').textContent = '화질: ' + QN[opt.q]; };
  for (const k of ['sfx', 'bgm', 'sens']) { const e = $(`#o-${k} input`); e.value = opt[k] * 100; e.oninput = () => { opt[k] = e.value / 100; sound(); }; e.onchange = () => { save(); if (k === 'sfx') sfx('hit'); }; }
  $('#zoom').onclick = () => { opt.zoom = (opt.zoom + 1) % 3; zoom(); save(); sfx('ui'); }; $('#quality').onclick = () => { opt.q = Q[(Q.indexOf(opt.q) + 1) % 3]; quality(); save(); sfx('ui'); };
  const shake = () => { $('#shake').textContent = '화면 흔들림: ' + (opt.shake ? '켜짐' : '꺼짐'); }; $('#shake').onclick = () => { opt.shake = opt.shake ? 0 : 1; shake(); save(); sfx('ui'); };
  $('#diff').onclick = () => { G.st.diff = ((G.st.diff ?? 1) + 1) % DIFF.length; G.showDiff(); G.save(); sfx('ui'); };
  sound(); zoom(); quality(); shake(); initPhone(save);
}
