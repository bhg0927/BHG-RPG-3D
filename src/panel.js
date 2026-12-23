// 가방 · 대장간 · 의뢰 화면
import { $, show, toast } from './ui.js';
import { bigMap } from './map.js';
import { SLOTS, RARITY, STAT, pct, stats, score, price, upCost, LEGEND_FX, fuse, BAG_SIZE, MAX_UP, POTION_PRICE } from './items.js';
import { SIDE, STAGES, PLAYER, TALENTS, TALENT_MAX, TRIAL, DUEL } from './data.js';
import { input } from './input.js';
import { sfx } from './audio.js';
import { icon, itemIcon } from './icons.js';
import { drawHero } from './portrait.js';
import { drawSmith, firstGrade, junk } from './smith.js';
// 무기 이름은 현재 직업의 무기로 바꿔 보여 준다
const nm = (it) => it.n.replace('장검', panel.G.player.C.weapon);
const val = (k, v) => (pct[k] ? v + '%' : v), plus = (it) => (it.u ? ` +${it.u}` : '');
export const panel = { mode: 'up', fz: 0, fx: false, sure: null, G: null, tab: 'bag', shop: false, sel: null,
  init(G) {
    this.G = G; $('#closeBag').onclick = () => G.closeBag(); for (const b of document.querySelectorAll('#bag [data-tab]')) b.onclick = () => { this.tab = b.dataset.tab; this.draw(); };
    $('#bag').addEventListener('click', (e) => {
      const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const p = G.player, it = this.sel, [act, arg] = b.dataset.do.split(':'); sfx('ui'); if (act !== 'sell') this.sure = null; if (act !== 'lock' && act !== 'sort') this.fx = false;
      if (act === 'go') { G.fastTravel(arg); return; }
      if (act === 'lock') { if (it.lock) delete it.lock; else it.lock = 1; }
      if (act === 'sort') { const v = p.bag; v.sort((a, b) => b.r - a.r || a.k.localeCompare(b.k) || score(b) - score(a)); }
      if (act === 'mode') { this.mode = arg; if (arg === 'fuse') this.fz = firstGrade(p); if (arg === 'fuse' || (arg === 'trade' && it && !p.bag.includes(it))) this.sel = null; }
      if (act === 'fuse') { this.sel = null; this.fz = Number(arg); }
      if (act === 'fuseok') { const r = fuse(p, this.fz); if (r) { this.sel = r; this.fx = true; sfx('level'); } }
      if (act === 'pick') this.sel = p.bag.find((x) => x.id == arg) || Object.values(p.eq).find((x) => x?.id == arg); if (act === 'pick' && this.shop && this.mode === 'fuse') { this.fz = Math.min(2, this.sel?.r ?? 0); this.sel = null; }
      if (act === 'learn' && p.learn(arg)) sfx('quest'); if (act === 'reset') { p.setTalents({}); p.calc(); toast('특성을 초기화했습니다'); }
      if (act === 'equip') { p.equip(it); if (this.shop && this.mode === 'fuse') { this.sel = null; this.fz = firstGrade(p); } } if (act === 'off' && !p.unequip(it.k)) toast('가방이 가득 찼습니다');
      if (act === 'sell' && it.r >= 2 && this.sure !== it.id) { this.sure = it.id; this.draw(); return; }
      if (act === 'sell' && !it.lock && p.bag.includes(it)) { p.gold += price(it); p.bag.splice(p.bag.indexOf(it), 1); this.sel = null; }
      if (act === 'junk') { const j = junk(p); p.gold += j.reduce((a, x) => a + price(x), 0); p.bag = p.bag.filter((x) => !j.includes(x)); this.sel = null; toast(j.length ? `${j.length}개를 팔았습니다` : '팔 만한 일반 장비가 없습니다'); }
      if (act === 'up' && p.gold >= upCost(it) && it.u < MAX_UP) { p.gold -= upCost(it); it.u++; p.calc(); this.fx = true; sfx('quest'); }
      if (act === 'potion' && p.gold >= POTION_PRICE && p.potions < PLAYER.maxPotions) { p.gold -= POTION_PRICE; p.potions++; }
      G.save(); this.draw();
    });
  },
  open(tab, shop) { this.tab = tab; this.shop = shop; this.mode = 'up'; this.fz = 0; this.fx = false; this.sel = null; this.sure = null; this.draw(); },
  draw() {
    const p = this.G.player, st = this.G.st; $('#gold em').textContent = p.gold.toLocaleString('ko-KR'); for (const b of document.querySelectorAll('#bag [data-tab]')) b.classList.toggle('on', b.dataset.tab === this.tab); $('[data-tab=bag]').innerHTML = `${icon(this.shop ? 'anvil' : 'bag')}<em>${this.shop ? '대장간' : '가방'}</em>`; show('#tabBag', this.tab === 'bag'); show('#tabQuest', this.tab !== 'bag'); show('[data-tab=talent] u', p.points > 0); $('[data-tab=talent] u').textContent = p.points;
    const box = $('#tabQuest'); box.className = this.tab + 'Tab'; if (this.tab !== 'bag') { this[this.tab](box, p, st); return; }
    this.drawBag(p);
  },
  map(box) {
    const G = this.G, pic = { village: 'home', crypt: 'skull', ruins: 'tower', snow: 'ice', fire: 'flame', star: 'star' };
    box.innerHTML = `<div id="chart"><h3></h3><canvas id="big"></canvas><p class="legend"><span class="me">나</span><span class="go">목표</span><span class="foe">적</span><span class="npc">사람</span></p></div><div id="wps"><h3>빠른 이동</h3>${G.waypoints().map((w) => `<button data-do="go:${w.id}" ${w.why ? 'disabled' : ''}>${icon(pic[w.id])}<span>${w.name}<small>${w.why || '이동하기'}</small></span></button>`).join('')}<p class="note">마을은 전투 중이 아니면 언제든, 다른 곳은 모닥불 옆에서만 떠날 수 있습니다.</p></div>`;
    $('#chart h3').textContent = bigMap($('#big'), G, input.yaw);
  },
  talent(box, p) {
    const u = p.sk.ult, pc = (x) => Math.round(x * 100) + '%', open = p.lv >= PLAYER.ultLevel;
    box.innerHTML = `<div class="top"><p>남은 포인트 <b class="${p.points ? 'has' : ''}">${p.points}</b><small>레벨이 오를 때마다 1점</small></p><button data-do="reset">초기화 (무료)</button></div><div class="cards">` + Object.entries(TALENTS).map(([k, t]) => { const n = p.tal[k], max = n >= TALENT_MAX; return `<div class="tal"><i>${icon(t.icon)}</i><p><b>${t.name}</b>${t.text} <em>+${pc(p.bonus(k))}</em>${max ? '' : ` → +${pc((n + 1) * t.v)}`}<span class="pips" role="img" aria-label="${n}단계, 최대 ${TALENT_MAX}단계">${Array.from({ length: TALENT_MAX }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></p><button data-do="learn:${k}" aria-label="${t.name} 올리기" ${p.points && !max ? '' : 'disabled'}>${max ? '최대' : '＋'}</button></div>`; }).join('') + `</div><div class="tal ult ${open ? '' : 'off'}"><i>${icon(open ? u.icon : 'lock')}</i><p><b>궁극기 · ${u.name}</b>${open ? `3번 칸으로 사용 · 마나 ${u.mp} · 재사용 ${Math.round(p.cds.ult.max)}초` : `레벨 ${PLAYER.ultLevel}에 해금됩니다`}</p></div>`;
  },
  quest(box, p, st) {
    const G = this.G, q = STAGES[st.stage], who = (id) => G.npcs.find((n) => n.id === id)?.name || '', bar = (n, m) => `<div class="prog"><i style="width:${Math.min(1, n / m) * 100}%"></i><b>${Math.min(n, m)} / ${m}</b></div>`;
    const m = q.kills ? [st.kills, q.kills] : q.level ? [p.lv, q.level] : q.seals ? [(st.seals || []).length, 3] : q.vents ? [(st.vents || []).length, 3] : q.lamps ? [(st.lamps || []).length, 3] : null;
    const L = SIDE.filter((s) => st.side[s.id]), done = L.filter((s) => st.side[s.id].d), live = L.filter((s) => !st.side[s.id].d).sort((a, b) => (st.side[b.id].n >= b.need) - (st.side[a.id].n >= a.need)), fresh = G.npcs.map((n) => [n, G.sideFor(n.id)]).filter(([n, s]) => s && !st.side[s.id] && (!['scout', 'miner', 'keeper'].includes(n.id) || st.stage > { scout: 9, miner: 15, keeper: 21 }[n.id]));
    let h = `<div class="main">${icon('crown')}<div><small>주 의뢰</small><h3>${q.title}</h3><p>${q.text}</p>${m ? bar(...m) : ''}</div></div>`;
    if (live.length) h += `<h4>부탁</h4><div class="cards">${live.map((s) => { const n = st.side[s.id].n, ok = n >= s.need; return `<div class="job ${ok ? 'ok' : ''}"><h3>${s.title}<small>${who(s.npc)}</small></h3><p>${ok ? `${who(s.npc)}에게 돌아가 보상을 받으세요` : s.text}</p>${bar(n, s.need)}<p class="pay">보상 ${icon('coin')}${s.gold} · 경험치 ${s.exp} · <span style="color:${RARITY[s.rarity].color}">${RARITY[s.rarity].name} ${SLOTS[s.slot].name}</span></p></div>`; }).join('')}</div>`;
    if (fresh.length) h += `<p class="line">${icon('talk')}새 부탁이 있는 사람: ${fresh.map(([n]) => n.name).join(', ')}</p>`;
    if (st.stage >= TRIAL.unlock) h += `<p class="line">${icon('portal')}시련의 제단: ${st.best ? `최고 기록 ${st.best}단계` : '마을 북문 밖에서 도전할 수 있습니다'}${DUEL.list.filter((b) => st.duel?.[b.id]?.r).map((b) => ` · ${b.name} ${st.duel[b.id].r}단계`).join('')}</p>`;
    if (done.length) h += `<p class="line fin">${icon('quest')}끝낸 부탁 ${done.length}개: ${done.map((s) => s.title).join(', ')}</p>`; box.innerHTML = h;
  },
  drawBag(p) {
    const sel = this.sel, shop = this.shop, eqs = Object.values(p.eq), col = (it) => RARITY[it.r].color;
    const tile = (it, c = '') => `<button class="it r${it.r} ${sel === it ? 'sel' : ''} ${c}" data-do="pick:${it.id}" aria-label="${nm(it)}${plus(it)}${c === 'on' ? ', 착용 중' : ''}" aria-pressed="${sel === it}">${itemIcon(it, p.cls)}${!eqs.includes(it) && score(it) > score(p.eq[it.k]) ? `<s>${icon('up')}</s>` : ''}${it.lock ? `<u>${icon('lock')}</u>` : ''}${it.u ? `<b>+${it.u}</b>` : ''}${c === 'on' ? '<em>착용</em>' : ''}</button>`;
    // 능력치 한 줄: y(지금) → x(바뀐 뒤). flat 이면 비교 없이 값만
    const cmp = (k, y, x, flat) => { const df = Math.round((x - y) * 10) / 10, m = Math.max(x, y) * 1.15 || 1, d = df > 0 ? 'up' : 'dn'; return `<div class="cmp"><div>${STAT[k]}${flat ? '' : `<small>${val(k, y)} →</small>`}<b>${val(k, x)}</b>${flat || !df ? '' : `<b class="${d}">${df > 0 ? '▲' : '▼'} ${val(k, Math.abs(df))}</b>`}</div><i><i style="width:${(flat ? x : Math.min(x, y)) / m * 100}%"></i>${flat ? '' : `<i class="${d}" style="width:${Math.abs(df) / m * 100}%"></i>`}</i></div>`; };
    $('#tabBag').classList.toggle('shop', shop); show('#smith', shop); show('#gear', !shop);
    $('#tools').innerHTML = `<button data-do="sort">${icon('sort')}정렬</button><span>보관 ${p.bag.length} / ${BAG_SIZE}</span><span class="key">${icon('up')}착용 장비보다 좋음</span>`;
    if (shop) { drawSmith(this, p, { nm, plus, tile, cmp }); return; }
    drawHero($('#hero'), this.G);
    $('#slots').innerHTML = Object.entries(SLOTS).map(([k, x]) => `<div>${p.eq[k] ? tile(p.eq[k]) : '<div class="it none">비어 있음</div>'}<small>${x.name}</small></div>`).join('');
    $('#sum').innerHTML = `<h4>${p.C.name} · 레벨 ${p.lv}</h4>` + [['공격력', Math.round(p.atk)], ['체력', p.maxHp], ['마나', p.maxMp], ['치명타', Math.round(p.crit * 100) + '%'], ['흡혈', +(p.ls * 100).toFixed(1) + '%'], ['이동 속도', Math.round(p.spd * 100) + '%']].map(([a, b]) => `<div>${a}<b>${b}</b></div>`).join('');
    $('#grid').innerHTML = p.bag.map((it) => tile(it)).join('') + '<div class="it void"></div>'.repeat(Math.max(0, BAG_SIZE - p.bag.length));
    const d = $('#detail');
    if (!sel) { d.innerHTML = `<div class="info"><p class="tip">${p.bag.length || eqs.some(Boolean) ? '장비를 누르면 지금 착용한 것과 비교해 보여 줍니다.' : '적을 쓰러뜨리거나 상자를 열면 장비를 얻습니다.'}</p></div>`; return; }
    const cur = p.eq[sel.k], on = cur === sel, a = stats(sel), b = !on && cur ? stats(cur) : {}, keys = Object.keys(STAT).filter((k) => a[k] || b[k]);
    d.innerHTML = `<div class="info ${keys.length > 3 ? 'many' : ''}"><div class="top"><div class="it r${sel.r}">${itemIcon(sel, p.cls)}</div><div><h3 style="color:${col(sel)}">${nm(sel)}${plus(sel)}</h3><p>${RARITY[sel.r].name} ${SLOTS[sel.k].name}</p></div></div>${sel.r === 3 ? `<p class="fx">${LEGEND_FX[sel.k]}</p>` : ''}${keys.map((k) => cmp(k, b[k] || 0, a[k] || 0, on)).join('')}<p>${on ? '지금 착용 중' : cur ? `착용 중: ${nm(cur)}${plus(cur)}` : `착용 중인 ${SLOTS[sel.k].name} 없음`}<br>강화와 판매는 대장장이 브란에게서</p></div><div class="act"><button class="main" data-do="${on ? 'off">해제' : 'equip">착용'}</button><button data-do="lock">${icon(sel.lock ? 'unlock' : 'lock')}${sel.lock ? '잠금 풀기' : '잠그기'}</button></div>`;
  },
};
