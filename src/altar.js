// 시련의 제단 화면: 끝없는 시련 또는 기억의 결투를 고른다
import { $, toast } from './ui.js';
import { DUEL } from './data.js';
import { lock } from './input.js';
import { sfx } from './audio.js';
import { icon } from './icons.js';
export const clock = (t) => (t >= 60 ? `${Math.floor(t / 60)}분 ${Math.floor(t % 60)}초` : `${t.toFixed(1)}초`);
const sel = {};
export function openAltar(G) {
  const st = G.st, D = (st.duel ||= {}), top = (id) => Math.min(DUEL.max, (D[id]?.r || 0) + 1);
  const draw = () => {
    $('#altarList').innerHTML = `<div class="duel"><i>${icon('portal')}</i><p><b>끝없는 시련</b>${st.best ? `최고 ${st.best}단계` : '몰려오는 적을 단계별로 막아 냅니다'}</p><button data-go="wave">도전</button></div>` + DUEL.list.map((b) => {
      const open = st.stage >= b.after, r = (sel[b.id] = Math.min(sel[b.id] || top(b.id), top(b.id))), t = D[b.id]?.t?.[r - 1];
      return open ? `<div class="duel"><i>${icon(b.icon)}</i><p><b>${b.name}</b>${t ? `${r}단계 기록 ${clock(t)}` : `${r}단계 첫 도전`}</p><span><button data-r="${b.id}:-1" aria-label="단계 낮추기" ${r <= 1 ? 'disabled' : ''}>−</button><em>${r}단계</em><button data-r="${b.id}:1" aria-label="단계 높이기" ${r >= top(b.id) ? 'disabled' : ''}>+</button></span><button data-go="${b.id}">도전</button></div>` : `<div class="duel off"><i>${icon('lock')}</i><p><b>???</b>이야기에서 먼저 쓰러뜨려야 합니다</p></div>`;
    }).join('');
  };
  const close = () => { G.enter('play'); lock(); };
  $('#altarList').onclick = (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; sfx('ui'); if (b.dataset.r) { const [id, k] = b.dataset.r.split(':'); sel[id] += Number(k); draw(); } else if (b.dataset.go === 'wave') G.enterTrial(); else G.enterDuel(b.dataset.go, sel[b.dataset.go]); };
  onkeydown = (e) => { if (G.mode === 'altar' && e.code === 'Escape') close(); };
  $('#closeAltar').onclick = () => { sfx('ui'); close(); }; draw(); G.enter('altar');
}
export function duelWon(st, id, r, t) { const D = ((st.duel ||= {})[id] ||= { r: 0, t: [] }), old = D.t[r - 1], first = r > D.r; D.r = Math.max(D.r, r); const best = !old || t < old; if (best) D.t[r - 1] = Math.round(t * 10) / 10; if (first && r < DUEL.max) { sel[id] = r + 1; toast(`${r + 1}단계가 열렸습니다`); } return best; }
