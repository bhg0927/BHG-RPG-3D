// 장비 생성·강화·가격. 수치 조정은 여기서 한다
import { skillsOf } from './data.js';
export const SLOTS = { weapon: { name: '무기' }, shield: { name: '방패' }, armor: { name: '갑옷' }, ring: { name: '반지' } };
export const RARITY = [{ name: '일반', color: '#d9d4c7', mult: 1 }, { name: '희귀', color: '#62b2ff', mult: 1.35 }, { name: '영웅', color: '#c98bff', mult: 1.8 }, { name: '전설', color: '#ff9a3d', mult: 2.3 }];
export const STAT = { atk: '공격력', hp: '체력', mp: '마나', crit: '치명타', ls: '흡혈', block: '막기', spd: '이동 속도' };
export const pct = { crit: 1, ls: 1, spd: 1, block: 1 };
export const BAG_SIZE = 24, MAX_UP = 5, POTION_PRICE = 30;
const TIER = ['낡은', '강철', '기사단', '룬', '왕가의', '용염'], BASE = { weapon: '장검', shield: '방패', armor: '갑옷', ring: '반지' }, EPIC = ['새벽을 부르는', '잿불 서린', '파수꾼의', '별을 삼킨', '왕관의'], LEGEND = ['태초의 불꽃', '이그니스의', '새벽을 연'];
// 전설 장비의 고유 효과. 실제 동작은 player.js 에 있다
export const LEGEND_FX = { weapon: '치명타가 터지면 주변을 태웁니다', shield: '막아 내면 주변의 적에게 반격합니다', armor: '받는 피해가 15% 줄어듭니다', ring: '연동 스킬과 궁극기 재사용이 15% 빨라집니다' };
const MAIN = { weapon: { atk: [3, 6, 9.5, 14, 20, 27] }, shield: { block: [5, 6, 6, 7, 8, 9], hp: [5, 9, 14, 20, 30, 40] }, armor: { hp: [15, 28, 45, 68, 100, 135] }, ring: { mp: [8, 12, 18, 26, 36, 46], crit: [3, 4, 5, 6, 8, 10] } };
const AFFIX = { atk: (t) => 1 + t * 1.3, hp: (t) => 6 + t * 7, mp: (t) => 4 + t * 4, crit: () => 3 + Math.random() * 3, ls: () => 1.5 + Math.random() * 1.5, spd: () => 3 + Math.random() * 3 };
// 전설 무기에 새겨질 스킬은 지금 직업에서 고른다(절반은 지금 주력)
export const taste = { cls: 'warrior', main: 'combo' };
const engrave = () => { const L = skillsOf(taste.cls); return Math.random() < 0.5 ? taste.main : L[Math.floor(Math.random() * L.length)]; };
export const tierOf = (lv) => (lv >= 16 ? 6 : lv >= 12 ? 5 : lv >= 8 ? 4 : lv >= 5 ? 3 : lv >= 3 ? 2 : 1);
let uid = Date.now() % 1e9;
// 방패는 조금 덜 나온다. 나머지 장비가 바뀌는 속도를 크게 늦추지 않으려는 것
const pickSlot = () => { const x = Math.random(); return x < 0.28 ? 'weapon' : x < 0.56 ? 'armor' : x < 0.82 ? 'ring' : 'shield'; };
export function roll(lv, minR = 0, slot, exact) {
  const x = Math.random(), r = exact ?? Math.max(minR, x < 0.07 ? 2 : x < 0.34 ? 1 : 0), t = tierOf(lv), k = slot || pickSlot(), s = {};
  for (const [n, v] of Object.entries(MAIN[k])) s[n] = Math.round(v[t - 1] * RARITY[r].mult * (0.92 + Math.random() * 0.16));
  const pool = Object.keys(AFFIX).filter((n) => !s[n]); for (let i = 0; i < r; i++) { const n = pool.splice(Math.floor(Math.random() * pool.length), 1)[0]; s[n] = Math.max(1, Math.round(AFFIX[n](t))); }
  return { id: ++uid, k, t, r, s, u: 0, g: Math.floor(Math.random() * 1000), ...(r === 3 && k === 'weapon' ? { q: engrave() } : {}), n: `${r === 3 ? LEGEND[Math.floor(Math.random() * LEGEND.length)] : r === 2 ? EPIC[Math.floor(Math.random() * EPIC.length)] : TIER[t - 1]} ${BASE[k]}` };
}
export const starter = () => ({ id: ++uid, k: 'weapon', t: 1, r: 0, s: { atk: 1 }, u: 0, g: 0, n: '수련용 장검' });
// 강화는 주 능력치만 단계당 12% 올린다
export const stats = (it) => { const o = { ...it.s }; for (const n of Object.keys(MAIN[it.k])) o[n] = Math.round(o[n] * (1 + 0.12 * it.u) + (it.u && o[n] < 9 ? it.u * 0.5 : 0)); return o; };
export const score = (it) => { if (!it) return 0; const s = stats(it); return (s.atk || 0) * 6 + (s.hp || 0) + (s.mp || 0) * 0.6 + (s.crit || 0) * 4 + (s.ls || 0) * 9 + (s.block || 0) * 4 + (s.spd || 0) * 3; };
export const price = (it) => Math.round((6 + it.t * 7) * (1 + it.r * 1.4) * (1 + it.u * 0.3));
export const upCost = (it) => Math.round(22 * it.t * (it.u + 1) * (1 + it.r * 0.4));
// 합성: 같은 등급 3개 → 바로 위 등급 1개. 비용은 재료 등급별
export const FUSE = [60, 220, 900];
const dull = (p, x) => !x.lock && score(x) <= score(p.eq[x.k]);
export const fuseSet = (p, r) => p.bag.filter((x) => x.r === r && dull(p, x)).sort((a, b) => score(a) - score(b)).slice(0, 3);
export const fuseCount = (p, r) => p.bag.filter((x) => x.r === r && dull(p, x)).length;
export function fuse(p, r) {
  const l = fuseSet(p, r); if (l.length < 3 || p.gold < FUSE[r]) return null; p.gold -= FUSE[r]; p.bag = p.bag.filter((x) => !l.includes(x));
  const t = Math.round(l.reduce((a, x) => a + x.t, 0) / 3), it = roll([1, 3, 5, 8, 12, 16][t - 1], 0, l.every((x) => x.k === l[0].k) ? l[0].k : undefined, r + 1); p.bag.push(it); return it;
}
export const valid = (it) => it && SLOTS[it.k] && RARITY[it.r] && it.s && it.t >= 1;
// 그림 번호(0~999). 번호가 없는 예전 장비는 이름과 능력치로 정해, 불러올 때마다 같은 그림이 나오게 한다
export const artNo = (o) => (Number.isInteger(o.g) && o.g >= 0 && o.g < 1000 ? o.g : [...(String(o.n) + JSON.stringify(o.s || {}))].reduce((a, c) => (a * 31 + c.codePointAt(0)) % 9973, 7) % 1000);
