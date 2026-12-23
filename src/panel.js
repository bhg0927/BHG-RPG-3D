// 가방 · 대장간 · 의뢰 화면
import { $, show, toast, bigMap } from './ui.js';
import { SLOTS, RARITY, STAT, pct, stats, score, price, upCost, LEGEND_FX, FUSE, fuse, fuseSet, fuseCount, BAG_SIZE, MAX_UP, POTION_PRICE } from './items.js';
import { SIDE, STAGES, PLAYER, TALENTS, TALENT_MAX, TRIAL, DUEL } from './data.js';
import { input } from './input.js';
import { sfx } from './audio.js';
import { icon, itemIcon } from './icons.js';
import { drawHero } from './portrait.js';
// 무기 이름은 현재 직업의 무기로 바꿔 보여 준다
const nm = (it) => it.n.replace('장검', panel.G.player.C.weapon);
const val = (k, v) => (pct[k] ? v + '%' : v), plus = (it) => (it.u ? ` +${it.u}` : '');
export const panel = { fz: null, sure: null, G: null, tab: 'bag', shop: false, sel: null,
  init(G) {
    this.G = G; $('#closeBag').onclick = () => G.closeBag(); for (const b of document.querySelectorAll('#bag [data-tab]')) b.onclick = () => { this.tab = b.dataset.tab; this.draw(); };
    $('#bag').addEventListener('click', (e) => {
      const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const p = G.player, it = this.sel, [act, arg] = b.dataset.do.split(':'); sfx('ui'); if (act !== 'sell') this.sure = null; if (act !== 'fuse' && act !== 'fuseok') this.fz = null;
      if (act === 'go') { G.fastTravel(arg); return; }
      if (act === 'lock') { if (it.lock) delete it.lock; else it.lock = 1; }
      if (act === 'sort') { const v = p.bag; v.sort((a, b) => b.r - a.r || a.k.localeCompare(b.k) || score(b) - score(a)); }
      if (act === 'fuse') { this.sel = null; this.fz = Number(arg); }
      if (act === 'fuseok') { const r = fuse(p, this.fz); this.fz = null; if (r) { this.sel = r; sfx('level'); toast(`${RARITY[r.r].name} 장비 '${nm(r)}' 완성`); } }
      if (act === 'pick') this.sel = p.bag.find((x) => x.id == arg) || Object.values(p.eq).find((x) => x?.id == arg);
      if (act === 'learn' && p.learn(arg)) sfx('quest'); if (act === 'reset') { p.setTalents({}); p.calc(); toast('특성을 초기화했습니다'); }
      if (act === 'equip') p.equip(it); if (act === 'off' && !p.unequip(it.k)) toast('가방이 가득 찼습니다');
      if (act === 'sell' && it.r >= 2 && this.sure !== it.id) { this.sure = it.id; this.draw(); return; }
      if (act === 'sell' && !it.lock) { p.gold += price(it); p.bag.splice(p.bag.indexOf(it), 1); this.sel = null; }
      if (act === 'junk') { const eq = p.eq, j = p.bag.filter((x) => x.r === 0 && !x.lock && score(x) <= score(eq[x.k])); p.gold += j.reduce((a, x) => a + price(x), 0); p.bag = p.bag.filter((x) => !j.includes(x)); this.sel = null; toast(j.length ? `${j.length}개를 팔았습니다` : '팔 만한 일반 장비가 없습니다'); }
      if (act === 'up' && p.gold >= upCost(it) && it.u < MAX_UP) { p.gold -= upCost(it); it.u++; p.calc(); sfx('quest'); }
      if (act === 'potion' && p.gold >= POTION_PRICE && p.potions < PLAYER.maxPotions) { p.gold -= POTION_PRICE; p.potions++; }
      G.save(); this.draw();
    });
  },
  open(tab, shop) { this.tab = tab; this.shop = shop; this.sel = null; this.fz = null; this.sure = null; this.draw(); },
  draw() {
    const p = this.G.player, st = this.G.st; $('#gold em').textContent = p.gold.toLocaleString('ko-KR'); for (const b of document.querySelectorAll('#bag [data-tab]')) b.classList.toggle('on', b.dataset.tab === this.tab); $('[data-tab=bag]').innerHTML = `${icon(this.shop ? 'anvil' : 'bag')}<em>${this.shop ? '대장간' : '가방'}</em>`; show('#tabBag', this.tab === 'bag'); show('#tabQuest', this.tab !== 'bag'); show('[data-tab=talent] u', p.points > 0); $('[data-tab=talent] u').textContent = p.points;
    $('#tabQuest').classList.toggle('mapTab', this.tab === 'map');
    if (this.tab === 'map') { const G = this.G; $('#tabQuest').innerHTML = `<div><h3></h3><canvas id="big" width="560" height="560"></canvas></div><div id="wps"><h3>빠른 이동</h3>${G.waypoints().map((w) => `<button data-do="go:${w.id}" ${w.why ? 'disabled' : ''}>${w.name}${w.why ? `<small>${w.why}</small>` : ''}</button>`).join('')}<p class="note">새벽 마을은 전투 중이 아니면 언제든 갈 수 있고, 다른 곳은 모닥불 옆에서만 출발할 수 있습니다.</p></div>`; $('#tabQuest h3').textContent = bigMap($('#big'), p.pos, input.yaw, G.enemies.filter((e) => e.boss), G.npcs, G.goal(), G.dun, G.marks(), G.found(), G.explore) + ` · ${G.explore.known}% 탐험`; return; }
    if (this.tab === 'talent') { const u = p.sk.ult, pc = (x) => Math.round(x * 100) + '%'; $('#tabQuest').innerHTML = `<div class="tal"><i>${icon(u.icon)}</i><p><b>궁극기 · ${u.name}</b>${p.lv < PLAYER.ultLevel ? `레벨 ${PLAYER.ultLevel}에 해금됩니다` : `3번 칸으로 사용 · 마나 ${u.mp} · 재사용 ${Math.round(p.cds.ult.max)}초`}</p></div>` + Object.entries(TALENTS).map(([k, t]) => `<div class="tal"><i>${icon(t.icon)}</i><p><b>${t.name} ${p.tal[k]}/${TALENT_MAX}</b>${t.text} +${pc(p.bonus(k))}${p.tal[k] < TALENT_MAX ? ` → +${pc((p.tal[k] + 1) * t.v)}` : ''}</p><button data-do="learn:${k}" aria-label="${t.name} 올리기" ${p.points && p.tal[k] < TALENT_MAX ? '' : 'disabled'}>＋</button></div>`).join('') + `<p class="note">남은 포인트 ${p.points} · 레벨이 오를 때마다 1점을 얻습니다 <button data-do="reset">초기화 (무료)</button></p>`; return; }
    if (this.tab === 'quest') {
      const q = STAGES[st.stage]; let h = `<div><h3>${q.title}</h3>${q.text}</div>`; for (const s of SIDE) { const x = st.side[s.id]; if (x) h += `<div class="${x.d ? 'fin' : ''}"><h3>${s.title}</h3>${x.d ? '완료' : x.n >= s.need ? '완료됨 · 의뢰인에게 돌아가기' : `${s.text} (${x.n}/${s.need})`}</div>`; }
      if (st.stage >= TRIAL.unlock) h += `<div><h3>시련의 제단</h3>${st.best ? `최고 기록 ${st.best}단계` : '마을 북문 밖 제단에서 도전할 수 있습니다'}${DUEL.list.filter((b) => st.duel?.[b.id]?.r).map((b) => `<br>${icon(b.icon)} ${b.name} ${st.duel[b.id].r}단계 승리`).join('')}</div>`;
      if (st.stage > 0) h += this.G.explore.log(); if (!Object.keys(st.side).length) h += '<div>마을 사람들과 이야기하면 의뢰를 받을 수 있습니다.</div>'; $('#tabQuest').innerHTML = h; return;
    }
    this.drawBag(p);
  },
  drawBag(p) {
    const sel = this.sel, shop = this.shop, coin = icon('coin'), eqs = Object.values(p.eq), dis = (v) => (v ? 'disabled' : '');
    const tile = (it, eq) => `<button class="it r${it.r} ${sel === it ? 'sel' : ''}" data-do="pick:${it.id}" aria-label="${nm(it)}${plus(it)}" aria-pressed="${sel === it}">${itemIcon(it, p.cls)}${!eq && score(it) > score(p.eq[it.k]) ? `<s>${icon('up')}</s>` : ''}${it.lock ? `<u>${icon('lock')}</u>` : ''}${it.u ? `<b>+${it.u}</b>` : ''}</button>`;
    drawHero($('#hero'), this.G);
    $('#slots').innerHTML = Object.entries(SLOTS).map(([k, x]) => `<div>${p.eq[k] ? tile(p.eq[k], true) : '<div class="it none">비어 있음</div>'}<small>${x.name}</small></div>`).join('');
    $('#sum').innerHTML = `<h4>${p.C.name} · 레벨 ${p.lv}</h4>` + [['공격력', Math.round(p.atk)], ['체력', p.maxHp], ['마나', p.maxMp], ['치명타', Math.round(p.crit * 100) + '%'], ['흡혈', +(p.ls * 100).toFixed(1) + '%'], ['이동 속도', Math.round(p.spd * 100) + '%']].map(([a, b]) => `<div>${a}<b>${b}</b></div>`).join('');
    $('#grid').innerHTML = p.bag.map((it) => tile(it)).join('') + '<div class="it void"></div>'.repeat(Math.max(0, BAG_SIZE - p.bag.length));
    $('#tools').innerHTML = `<button data-do="sort">${icon('sort')}정렬</button><span>보관 ${p.bag.length} / ${BAG_SIZE}</span><span class="key">${icon('up')}착용 장비보다 좋음</span>`;
    $('#shop').innerHTML = shop ? `<button data-do="potion" ${dis(p.gold < POTION_PRICE || p.potions >= PLAYER.maxPotions)}>${icon('potion')}물약 사기 (${p.potions}/${PLAYER.maxPotions}) ${coin}${POTION_PRICE}</button><button data-do="junk">안 쓰는 일반 장비 모두 팔기</button>` + FUSE.map((g, r) => { const n = fuseCount(p, r); return `<button data-do="fuse:${r}" ${dis(n < 3 || p.gold < g)}><span>${RARITY[r].name} 3개 → <span style="color:${RARITY[r + 1].color}">${RARITY[r + 1].name}</span></span><small>${n}개 있음 ${coin}${g}</small></button>`; }).join('') : '';
    const d = $('#detail'), col = (it) => RARITY[it.r].color; $('#tabBag').classList.toggle('shop', shop);
    if (this.fz !== null) { const l = fuseSet(p, this.fz); d.innerHTML = `<div class="info"><h3>합성 재료</h3><div class="mats">${l.map((x) => `<div style="color:${col(x)}">${itemIcon(x, p.cls)}${nm(x)}${plus(x)}</div>`).join('')}</div><p>세 장비가 사라지고 ${RARITY[this.fz + 1].name} 장비 1개가 됩니다. 잠갔거나 지금 것보다 좋은 장비는 쓰지 않습니다.</p></div><div class="act"><button class="main" data-do="fuseok">합성하기 ${coin}${FUSE[this.fz]}</button></div>`; return; }
    if (!sel) { d.innerHTML = `<div class="info"><p class="tip">${p.bag.length || eqs.some(Boolean) ? '장비를 누르면 지금 착용한 것과 비교해 보여 줍니다.' : '적을 쓰러뜨리거나 상자를 열면 장비를 얻습니다.'}</p></div>`; return; }
    const cur = p.eq[sel.k], on = cur === sel, a = stats(sel), b = !on && cur ? stats(cur) : {}, keys = Object.keys(STAT).filter((k) => a[k] || b[k]);
    const rows = keys.map((k) => { const x = a[k] || 0, y = b[k] || 0, df = Math.round((x - y) * 10) / 10, m = Math.max(x, y) * 1.15; return `<div class="cmp"><div>${STAT[k]}${on ? '' : `<small>${val(k, y)} →</small>`}<b>${val(k, x)}</b>${on || !df ? '' : `<b class="${df > 0 ? 'up' : 'dn'}">${df > 0 ? '▲' : '▼'} ${val(k, Math.abs(df))}</b>`}</div><i><i style="width:${(on ? x : Math.min(x, y)) / m * 100}%"></i>${on ? '' : `<i class="${df > 0 ? 'up' : 'dn'}" style="width:${Math.abs(df) / m * 100}%"></i>`}</i></div>`; }).join('');
    const sell = shop && !on ? `<button data-do="sell" ${dis(sel.lock)}>${sel.lock ? '잠겨서 못 팔아요' : this.sure === sel.id ? `${RARITY[sel.r].name} 장비, 정말 팔기` : `팔기 ${coin}${price(sel)}`}</button>` : '', up = shop ? (sel.u < MAX_UP ? `<button data-do="up" ${dis(p.gold < upCost(sel))}>강화 +${sel.u + 1} ${coin}${upCost(sel)}</button>` : '<button disabled>최대 강화</button>') : '';
    d.innerHTML = `<div class="info ${keys.length > 3 ? 'many' : ''}"><div class="top"><div class="it r${sel.r}">${itemIcon(sel, p.cls)}</div><div><h3 style="color:${col(sel)}">${nm(sel)}${plus(sel)}</h3><p>${RARITY[sel.r].name} ${SLOTS[sel.k].name}</p></div></div>${sel.r === 3 ? `<p class="fx">${LEGEND_FX[sel.k]}</p>` : ''}${rows}<p>${on ? '지금 착용 중' : cur ? `착용 중: ${nm(cur)}${plus(cur)}` : `착용 중인 ${SLOTS[sel.k].name} 없음`}${shop ? '' : '<br>강화와 판매는 대장장이 브란에게서'}</p></div><div class="act"><button class="main" data-do="${on ? 'off">해제' : 'equip">착용'}</button><button data-do="lock">${icon(sel.lock ? 'unlock' : 'lock')}${sel.lock ? '잠금 풀기' : '잠그기'}</button>${up}${sell}</div>`;
  },
};
