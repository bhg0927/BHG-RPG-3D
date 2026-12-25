// 저장 백업: 파일 또는 복사용 코드로 내보내고 불러온다
import { $, show, toast } from './ui.js';
import { SLOTS, RARITY, STAT, MAX_UP, BAG_SIZE, artNo } from './items.js';
import { SKILLS, CLASSES, STAGES, SIDE, TALENTS, TALENT_MAX, DIFF, DUEL, PLAYER, WAYPOINTS, RUNE_SLOTS, cleanBuild, cleanRunes, cleanMast, CHESTS, FORTS, TREASURES, CHAMPS } from './data.js';
import { sfx } from './audio.js';
const HEAD = 'BHG1', num = (v, a, b, d = a) => (Number.isFinite(Number(v)) && v !== null && v !== '' ? Math.min(b, Math.max(a, Number(v))) : d), int = (v, a, b, d) => Math.floor(num(v, a, b, d));
const sum = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h.toString(36); };
let uid = 1;
// 외부에서 온 값은 알려진 항목만, 허용 범위로 다듬어 받는다
function item(o) {
  if (!o || !Object.hasOwn(SLOTS, o.k) || !RARITY[o.r]) return null; const s = {}; for (const k of Object.keys(STAT)) if (o.s?.[k] > 0) s[k] = num(o.s[k], 0, 400);
  return { id: uid++, k: o.k, r: int(o.r, 0, RARITY.length - 1), t: int(o.t, 1, 6), u: int(o.u, 0, MAX_UP), s, g: artNo(o), n: String(o.n || '장비').replace(/[<>&"'`]/g, '').slice(0, 24), ...(o.lock ? { lock: 1 } : {}), ...(o.r === 3 && o.k === 'weapon' && Object.hasOwn(SKILLS, o.q) ? { q: o.q } : {}) };
}
export function clean(o) {
  if (!o || typeof o !== 'object' || !Object.hasOwn(CLASSES, o.cls || 'warrior') || !(o.lv >= 1)) return null; uid = Date.now() % 1e9;
  const idx = (a, n) => [...new Set((Array.isArray(a) ? a : []).filter((x) => Number.isInteger(x) && x >= 0 && x < n))], side = {}, tal = {}, tips = {};
  for (const q of SIDE) { const x = o.side?.[q.id]; if (x) side[q.id] = { n: int(x.n, 0, q.need), ...(x.d ? { d: 1 } : {}) }; } for (const k of Object.keys(TALENTS)) tal[k] = int(o.tal?.[k], 0, TALENT_MAX); for (const k of ['dodge', 'skill', 'build', 'rune', 'dry', 'potion', 'sprint', 'bag', 'talent', 'ult', 'map', 'wolf', 'golem', 'beetle', 'scorpion', 'shade', 'sentinel', 'horse', 'fort', 'dig', 'portal', 'dummy']) if (o.tips?.[k]) tips[k] = 1;
  return { v: 2, cls: o.cls || 'warrior', lv: int(o.lv, 1, PLAYER.maxLevel), exp: int(o.exp, 0, 1e5), potions: int(o.potions, 0, PLAYER.maxPotions, PLAYER.potions), gold: int(o.gold, 0, 1e8), bag: (Array.isArray(o.bag) ? o.bag : []).map(item).filter(Boolean).slice(0, BAG_SIZE), eq: Object.fromEntries(Object.keys(SLOTS).map((k) => { const x = item(o.eq?.[k]); return [k, x?.k === k ? x : null]; })), tal, build: cleanBuild(o.build), runes: cleanRunes(o.runes), mast: cleanMast(o.mast), gift: int(o.gift, 0, RUNE_SLOTS.length), side, tips,
    stage: int(o.stage, 0, STAGES.length - 1), kills: int(o.kills, 0, 1e6), chests: idx(o.chests, CHESTS.length), seals: idx(o.seals, 3), vents: idx(o.vents, 3), lamps: idx(o.lamps, 3), forts: idx(o.forts, FORTS.length), dig: idx(o.dig, TREASURES.length), champs: idx(o.champs, CHAMPS.length), ...(/^[0-9a-f]{153}$/.test(o.fog) ? { fog: o.fog } : {}), wp: WAYPOINTS.map((w) => w.id).filter((id) => Array.isArray(o.wp) && o.wp.includes(id)), best: int(o.best, 0, 999), duel: Object.fromEntries(DUEL.list.filter((b) => o.duel?.[b.id]).map((b) => { const q = o.duel[b.id], r = int(q.r, 0, DUEL.max); return [b.id, { r, t: Array.from({ length: r }, (_, i) => num(q.t?.[i], 0, 9999)) }]; })), ult: o.ult ? 1 : 0, diff: int(o.diff, 0, DIFF.length - 1, 1), ...(o.tut === undefined ? {} : { tut: int(o.tut, 0, 9) }) };
}
export function encode(o) { const j = JSON.stringify(o), b = btoa(String.fromCharCode(...new TextEncoder().encode(j))); return `${HEAD}.${sum(b)}.${b}`; }
export function decode(t) {
  const [h, c, b] = String(t).replace(/\s+/g, '').split('.'); if (h !== HEAD || !b) return { error: '저장 코드가 아닙니다. BHG1로 시작하는 전체 코드를 넣어 주세요' }; if (sum(b) !== c) return { error: '코드가 중간에 잘렸거나 바뀌었습니다. 전체를 다시 복사해 주세요' };
  try { const o = clean(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), (x) => x.charCodeAt(0))))); return o ? { data: o } : { error: '저장 내용을 읽을 수 없습니다' }; } catch { return { error: '저장 내용을 읽을 수 없습니다' }; }
}
export const about = (s) => `${CLASSES[s.cls || 'warrior'].name} 레벨 ${s.lv} · ${STAGES[Math.min(s.stage || 0, STAGES.length - 1)].title}`;
export function initSave(G, KEY) {
  const box = $('#code'), msg = (t, bad) => { $('#saveMsg').textContent = t; $('#saveMsg').classList.toggle('bad', !!bad); }, get = (k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
  const back = () => { const o = get(KEY + '-old'); show('#undoSave', !!o); if (o) $('#undoSave').textContent = `덮어쓰기 전 저장으로 되돌리기 (${about(o)})`; };
  let from = 'title', ready = null; const reset = () => { ready = null; $('#useCode').textContent = '불러오기'; };
  G.openSave = () => { from = G.mode; if (from === 'pause') G.save(); G.enter('save'); reset(); const s = get(KEY); box.value = s ? encode(s) : ''; show('#exports', !!s); msg(s ? `지금 저장: ${about(s)}` : '아직 저장이 없습니다. 다른 기기에서 만든 코드나 파일을 불러오세요'); back(); };
  // 새로 시작하거나 불러오기 전에 지금 저장을 따로 보관한다
  G.keepOld = () => { try { const s = localStorage.getItem(KEY); if (s) localStorage.setItem(KEY + '-old', s); } catch { /* 저장 불가 환경 */ } };
  const apply = (d) => { try { G.keepOld(); localStorage.setItem(KEY, JSON.stringify(d)); } catch { return msg('이 환경에서는 저장할 수 없습니다', true); } sfx('quest'); G.title(); toast(`불러왔습니다: ${about(d)}`); };
  $('#backup').onclick = $('#restore').onclick = () => { sfx('ui'); G.openSave(); }; $('#closeSave').onclick = () => { sfx('ui'); if (from === 'pause') G.enter('pause'); else G.title(); };
  $('#copyCode').onclick = async () => { const s = get(KEY); if (!s) return; reset(); box.value = encode(s); let ok = false; try { await navigator.clipboard.writeText(box.value); ok = true; } catch { box.focus(); box.select(); try { ok = document.execCommand('copy'); } catch { /* 아래 안내 */ } } msg(ok ? '코드를 복사했습니다. 메모장이나 메신저에 붙여 보관하세요' : '자동 복사가 막혀 있습니다. 위 코드를 모두 선택해 직접 복사하세요', !ok); };
  $('#fileSave').onclick = () => { const s = get(KEY); if (!s) return; const a = document.createElement('a'), d = new Date(), n = (x) => String(x).padStart(2, '0'); a.href = 'data:text/plain;charset=utf-8,' + encodeURIComponent(encode(s)); /* 파일로 연 페이지에서는 blob 주소가 파일 이름을 잃는다 */ a.download = `ash-crown-save-${d.getFullYear()}${n(d.getMonth() + 1)}${n(d.getDate())}.txt`; document.body.append(a); a.click(); a.remove(); msg('파일로 저장했습니다. 내려받은 파일이 없으면 코드 복사를 쓰세요'); };
  const check = () => { const r = decode(box.value); if (r.error) { reset(); return msg(r.error, true); } if (ready !== box.value) { ready = box.value; $('#useCode').textContent = '이 저장으로 바꾸기'; return msg(`불러올 저장: ${about(r.data)}. 한 번 더 누르면 지금 저장을 바꿉니다`); } apply(r.data); };
  $('#useCode').onclick = () => { sfx('ui'); check(); }; box.oninput = reset; $('#fileOpen').onclick = () => $('#fileIn').click();
  $('#fileIn').onchange = async (e) => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 2e5) return msg('저장 파일이 아닙니다', true); box.value = (await f.text()).trim(); reset(); check(); };
  $('#undoSave').onclick = () => { const o = clean(get(KEY + '-old')); if (o) apply(o); };
}
