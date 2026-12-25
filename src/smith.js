// 대장간 화면: 강화 · 합성 · 사고팔기. 누른 뒤의 처리는 panel.js 에 있다
import { $ } from './ui.js';
import { SLOTS, RARITY, STAT, stats, score, price, upCost, LEGEND_FX, FUSE, fuseSet, fuseCount, BAG_SIZE, MAX_UP, POTION_PRICE } from './items.js';
import { PLAYER, SKILLS, ENGRAVE, ENGRAVE_COST } from './data.js';
import { icon } from './icons.js';
import { itemIcon, itemName } from './itemart.js';
import { drawFace } from './portrait.js';
const MODES = { up: ['anvil', '강화', '강화는 실패하지 않소. 맡길 장비를 고르시오.'], fuse: ['fuse', '합성', '같은 등급 셋을 녹여 더 좋은 하나를 벼려 드리리다.'], trade: ['coin', '사고팔기', '안 쓰는 물건은 값을 쳐 드리겠소.'] };
// 팔아도 되는 일반 장비: 잠그지 않았고 지금 것보다 좋지 않은 것
export const junk = (p) => p.bag.filter((x) => x.r === 0 && !x.lock && score(x) <= score(p.eq[x.k]));
export const firstGrade = (p) => Math.max(0, FUSE.findIndex((_, r) => fuseCount(p, r) >= 3));
export function drawSmith(ui, p, { nm, plus, tile, cmp }) {
  const { sel, mode, fz, fx } = ui, coin = icon('coin'), dis = (v) => (v ? 'disabled' : ''), col = (r) => RARITY[r].color, mats = mode === 'fuse' ? fuseSet(p, fz) : [], worn = mode === 'up' ? Object.values(p.eq).filter(Boolean) : [];
  drawFace($('#smithFace'), ui.G, ui.G.npcs.find((n) => n.id === 'smith')); $('#smith p').textContent = MODES[mode][2];
  $('#modes').innerHTML = Object.entries(MODES).map(([k, [i, t]]) => `<button data-do="mode:${k}" class="${k === mode ? 'on' : ''}" aria-pressed="${k === mode}">${icon(i)}${t}</button>`).join('');
  $('#grid').innerHTML = worn.map((x) => tile(x, 'on')).join('') + p.bag.map((x) => tile(x, mats.includes(x) ? 'mat' : mode === 'fuse' && x.r !== fz && x !== sel ? 'dim' : '')).join('') + '<div class="it void"></div>'.repeat(Math.max(0, BAG_SIZE - p.bag.length - worn.length));
  const top = (x, note = '') => `<div class="top ${fx ? 'pop' : ''}"><div class="it r${x.r}">${itemIcon(x, p.cls)}</div><div><h3 style="color:${col(x.r)}">${nm(x)}${plus(x)}</h3><p>${note || `${RARITY[x.r].name} ${SLOTS[x.k].name}${p.eq[x.k] === x ? ' · 착용 중' : ''}`}</p></div></div>`;
  const lack = (n) => (p.gold < n ? `<p class="lack">골드가 ${(n - p.gold).toLocaleString('ko-KR')} 모자랍니다</p>` : ''), lock = (x) => `<button data-do="lock">${icon(x.lock ? 'unlock' : 'lock')}${x.lock ? '잠금 풀기' : '잠그기'}</button>`, tip = (t) => `<p class="tip">${t}</p>`;
  // 전설 무기 각인: 지금 새겨진 것과, 지금 주력으로 새로 새길 것
  const arm = sel?.r === 3 && sel.k === 'weapon', etched = arm && sel.q === p.main, etchInfo = () => (arm ? `<p class="fx">${sel.q ? `✦ ${SKILLS[sel.q].name} 각인: ${ENGRAVE[sel.q]}` : '✦ 각인 없음'}</p>` : '');
  let info = '', act = '';
  if (mode === 'up') {
    if (!sel) info = tip(worn.length || p.bag.length ? '강화할 장비를 누르세요.<br>강화 전과 후의 능력치를 보여 줍니다.' : '맡길 장비가 없습니다.');
    else {
      const max = sel.u >= MAX_UP, a = stats(sel), b = max ? a : stats({ ...sel, u: sel.u + 1 }), keys = Object.keys(STAT).filter((k) => a[k]);
      info = top(sel) + etchInfo() + `<div class="pips" role="img" aria-label="강화 ${sel.u}단계, 최대 ${MAX_UP}단계">${Array.from({ length: MAX_UP }, (_, i) => `<i class="${i < sel.u ? 'on' : i === sel.u && !max ? 'next' : ''} ${fx && i === sel.u - 1 ? 'new' : ''}"></i>`).join('')}<b class="${fx ? 'good' : ''}">${fx ? `+${sel.u} 강화 성공!` : max ? '최대 강화' : `+${sel.u} → +${sel.u + 1}`}</b></div>` + keys.map((k) => (max || a[k] !== b[k] ? cmp(k, a[k], b[k], max) : `<div class="same">${cmp(k, a[k], a[k], true)}</div>`)).join('') + (max ? '' : lack(upCost(sel)));
      act = (max ? '<button class="main max" disabled>더 강화할 수 없음</button>' : `<button class="main" data-do="up" ${dis(p.gold < upCost(sel))}>강화하기 ${coin}${upCost(sel).toLocaleString('ko-KR')}</button>`) + (p.eq[sel.k] === sel ? '' : '<button data-do="equip">착용</button>') + lock(sel) + (arm ? `<button data-do="etch" class="wide" ${dis(etched || p.gold < ENGRAVE_COST)}>${etched ? '지금 주력의 각인이 새겨져 있음' : `${SKILLS[p.main].name} 각인 새기기 ${coin}${ENGRAVE_COST}<small>${ENGRAVE[p.main]}</small>`}</button>` : '');
    }
  } else if (mode === 'fuse') {
    const grades = `<div class="grades">${FUSE.map((_, r) => { const n = fuseCount(p, r); return `<button data-do="fuse:${r}" class="${r === fz ? 'on' : ''}" ${dis(n < 3)} style="color:${col(r)}">${RARITY[r].name}<small>${n}개</small></button>`; }).join('')}</div>`;
    if (fx && sel) { const cur = p.eq[sel.k], a = stats(sel), b = cur ? stats(cur) : {}; info = grades + top(sel, `<span class="good">합성 완료!</span> ${RARITY[sel.r].name} ${SLOTS[sel.k].name}`) + (sel.r === 3 ? `<p class="fx">${LEGEND_FX[sel.k]}</p>${etchInfo()}` : '') + Object.keys(STAT).filter((k) => a[k] || b[k]).map((k) => cmp(k, b[k] || 0, a[k] || 0)).join(''); act = '<button class="main" data-do="equip">착용</button><button data-do="mode:fuse">계속 합성</button>' + lock(sel); } else {
      info = grades + `<div class="melt">${[0, 1, 2].map((i) => (mats[i] ? `<div class="it r${mats[i].r}" title="${nm(mats[i])}">${itemIcon(mats[i], p.cls)}</div>` : '<div class="it none">빈 칸</div>')).join('')}<span>→</span><div class="it r${fz + 1} what">?</div></div>` + (mats.length < 3 ? `<p>${RARITY[fz].name} 장비가 ${3 - mats.length}개 더 필요합니다. 잠갔거나 착용한 것보다 좋은 장비는 세지 않습니다.</p>` : `<p>세 장비가 사라지고 <b style="color:${col(fz + 1)}">${RARITY[fz + 1].name}</b> 장비 1개가 됩니다. ${mats.every((x) => x.k === mats[0].k) ? `모두 ${SLOTS[mats[0].k].name}라서 결과도 ${SLOTS[mats[0].k].name}입니다.` : '종류가 섞여 있어 결과는 무작위입니다.'}</p>${lack(FUSE[fz])}`);
      act = `<button class="main" data-do="fuseok" ${dis(mats.length < 3 || p.gold < FUSE[fz])}>합성하기 ${coin}${FUSE[fz]}</button>`;
    }
  } else {
    const j = junk(p), sum = j.reduce((a, x) => a + price(x), 0), full = p.potions >= PLAYER.maxPotions;
    info = `<div class="goods"><div class="it">${icon('potion')}</div><p><b>물약</b>${full ? '가득 찼습니다' : `${p.potions} / ${PLAYER.maxPotions}개`}</p><button data-do="potion" ${dis(p.gold < POTION_PRICE || full)}>사기 ${coin}${POTION_PRICE}</button></div>` + (sel ? top(sel) + `<p>${score(sel) > score(p.eq[sel.k]) ? '<b class="warn">착용한 것보다 좋은 장비입니다.</b>' : '착용한 것보다 좋지 않은 장비입니다.'}</p>` : tip('팔 장비를 누르세요.'));
    act = (sel ? (sel.lock ? `<button class="main" data-do="sell" disabled>잠긴 장비</button>${lock(sel)}` : `<button class="main" data-do="sell">${ui.sure === sel.id ? `${RARITY[sel.r].name} 장비, 정말 팔기` : `팔기 ${coin}${price(sel)}`}</button>`) : '') + `<button data-do="junk" class="${sel?.lock ? '' : 'wide'}" ${dis(!j.length)}>${j.length ? `일반 ${j.length}개 팔기 ${coin}${sum}` : '팔 일반 장비 없음'}</button>`;
  }
  $('#detail').innerHTML = `<div class="info ${mode === 'fuse' && fx ? 'res' : ''}">${info}</div><div class="act">${act}</div>`;
}
