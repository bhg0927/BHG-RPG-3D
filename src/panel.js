// 가방 · 대장간 · 의뢰 화면
import { $, show, toast, bigMap } from './ui.js';
import { SLOTS, RARITY, STAT, pct, stats, score, price, upCost, LEGEND_FX, fuse, BAG_SIZE, MAX_UP, POTION_PRICE } from './items.js';
import { SIDE, STAGES, PLAYER, TALENTS, TALENT_MAX, SKILLS, CLASSES, RUNES, RUNE_SLOTS, RUNE_NEED, skillsOf, runeFits, runeOf, VARS, KEYS, KEY_LV, ENGRAVE, ENGRAVE_COST, TRIAL, DUEL } from './data.js';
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
      if (act === 'swap' || act === 'rune' || act === 'main' || act === 'aux1' || act === 'aux2') { if (G.fighting() || G.trial.on) toast('전투 중에는 스킬을 바꿀 수 없습니다'); else if (act === 'swap') { p.swapBuild(); sfx('quest'); } else if (act === 'rune') { const w = p.toggleRune(arg); if (w) toast(w); else sfx('quest'); } else if (act === 'main') { const n = p.build[p.cls].runes; if (p.setMain(arg)) { sfx('quest'); const off = n.filter((r) => !p.build[p.cls].runes.includes(r)); if (off.length) toast(`${off.map((r) => runeOf(r).name).join(', ')} 룬은 맞지 않아 뺐습니다`); } } else if ( p.setAux(act === 'aux1' ? 0 : 1, arg)) sfx('quest'); }
      if (act === 'key') { if (G.fighting() || G.trial.on) toast('전투 중에는 핵심 특성을 바꿀 수 없습니다'); else if (p.setKey(arg)) sfx('quest'); }
      if (act === 'etch' && it?.r === 3 && it.k === 'weapon' && it.q !== p.main && p.gold >= ENGRAVE_COST) { p.gold -= ENGRAVE_COST; it.q = p.main; sfx('level'); toast(`${SKILLS[p.main].name} 각인을 새겼습니다`); }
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
    const p = this.G.player, st = this.G.st; $('#gold em').textContent = p.gold.toLocaleString('ko-KR'); for (const b of document.querySelectorAll('#bag [data-tab]')) b.classList.toggle('on', b.dataset.tab === this.tab); $('[data-tab=bag]').innerHTML = `${icon(this.shop ? 'anvil' : 'bag')}<em>${this.shop ? '대장간' : '가방'}</em>`; show('#tabBag', this.tab === 'bag'); show('#tabQuest', this.tab !== 'bag'); show('[data-tab=talent] u', p.points + p.keyFree > 0); $('[data-tab=talent] u').textContent = p.points + p.keyFree;
    $('#tabQuest').classList.toggle('mapTab', this.tab === 'map');
    if (this.tab === 'map') { const G = this.G; $('#tabQuest').innerHTML = `<div><h3></h3><canvas id="big" width="560" height="560"></canvas></div><div id="wps"><h3>빠른 이동</h3>${G.waypoints().map((w) => `<button data-do="go:${w.id}" ${w.why ? 'disabled' : ''}>${w.name}${w.why ? `<small>${w.why}</small>` : ''}</button>`).join('')}<p class="note">새벽 마을은 전투 중이 아니면 언제든 갈 수 있고, 다른 곳은 모닥불 옆에서만 출발할 수 있습니다.</p></div>`; $('#tabQuest h3').textContent = bigMap($('#big'), p.pos, input.yaw, G.enemies.filter((e) => e.boss), G.npcs, G.goal(), G.dun, G.marks(), G.found(), G.explore) + ` · ${G.explore.known}% 탐험`; return; }
    if (this.tab === 'skill') {
      const sec = (x) => `${+x.toFixed(2)}초`, aux = [p.sk.spin.id, p.sk.wave.id], no = this.G.trial.on ? '시련 중에는 바꿀 수 없습니다' : this.G.fighting() ? '전투 중에는 바꿀 수 없습니다' : '', off = no ? 'disabled' : '';
      const b0 = p.build[p.cls], top = $('#tabQuest').scrollTop, worn = p.worn, reg = PLAYER.mpRegen * p.C.mp * (1 + p.bonus('regen'));
      const vary = Object.entries(VARS).filter(([, q]) => q.skill === p.main).map(([id, q]) => { const has = p.owns(id), on = b0.runes.includes(id); return `<div class="tal rn ${has ? '' : 'none'}"><i>${icon(q.icon)}</i><p><b>${q.name}</b>${q.text()}<small>초당 마나 ${q.mp}${has ? '' : ` · 숙련 ${p.mast[p.main] || 0}/${q.need}`}</small></p><button data-do="rune:${id}" class="${on ? 'on' : ''}" aria-pressed="${on}" aria-label="${q.name} 변형 룬 ${on ? '빼기' : '끼우기'}" ${off || !has ? 'disabled' : ''}>${on ? '빼기' : has ? '끼우기' : '없음'}</button></div>`; }).join('');
      const rune = Object.entries(RUNES).map(([id, r]) => { const n = p.runes[id] || 0, lv = p.runeLv(id), fit = runeFits(id, p.main), on = b0.runes.includes(id); return `<div class="tal rn ${lv ? '' : 'none'}"><i>${icon(r.icon)}</i><p><b>${r.name}${lv ? ` ${lv}단계` : ''}</b>${r.text(r.v[Math.max(0, lv - 1)])}<small>초당 마나 ${r.mp}${lv ? (lv < 3 ? ` · 다음 단계 ${n}/${RUNE_NEED[lv]}` : ' · 최고 단계') : ''}${fit ? '' : ` · ${r.fit === 'proj' ? '투사체' : '범위'} 스킬 전용`}</small></p><button data-do="rune:${id}" class="${on ? 'on' : ''}" aria-pressed="${on}" aria-label="${r.name} 룬 ${on ? '빼기' : '끼우기'}" ${off || (!on && (!lv || !fit)) ? 'disabled' : ''}>${on ? '빼기' : lv ? '끼우기' : '없음'}</button></div>`; }).join('');
      const slots = RUNE_SLOTS.map((l, i) => { const r = b0.runes[i]; return `<p><small>룬 ${i + 1}</small>${p.lv < l ? `레벨 ${l}에 열림` : r ? `<i>${icon(runeOf(r).icon)}</i>${runeOf(r).name}` : '비어 있음'}</p>`; }).join('');
      $('#tabQuest').innerHTML = `<div class="sets">${[0, 1].map((i) => `<button ${b0.n === i ? 'class="on" aria-pressed="true"' : `data-do="swap" aria-pressed="false" ${off}`}>빌드 ${i + 1}</button>`).join('')}<span>두 가지 구성을 저장해 두고 바꿔 쓸 수 있습니다</span></div><div class="load">${[['공격', p.main], ['1번', aux[0]], ['2번', aux[1]]].map(([n, id]) => `<p><small>${n}</small><i>${icon(SKILLS[id].icon)}</i>${SKILLS[id].name}</p>`).join('')}</div>` + skillsOf(p.cls).map((id) => {
        const s = SKILLS[id], lock = !p.open(id), m = s.main, a = s.aux, b = (d, on, t) => `<button data-do="${d}:${id}" class="${on ? 'on' : ''}" aria-pressed="${on}" ${off || (lock ? 'disabled' : '')}>${t}</button>`;
        return `<div class="tal sk ${lock ? 'none' : ''}"><i>${icon(s.icon)}</i><p><b>${s.name}${lock ? ` · 레벨 ${s.lv}에 열림` : ''}</b>${s.text}<small>${m ? `주력: 공격력 ${Math.round(m.mult * 100)}%${m.hits ? ` × ${m.hits}번` : ''}, ${sec(m.t)}마다` : '직업 기본 공격 · 주력 전용'}${a ? `<br>보조: 공격력 ${Math.round(a.mult * 100)}%${a.hits ? ` × ${a.hits}번` : ''}, 재사용 ${sec(a.cd * (p.cds.ult.max / p.sk.ult.cd))}, 마나 ${a.mp}` : ''}${p.engraved === id ? `<br><b class="etch">✦ 각인: ${ENGRAVE[id]}</b>` : ''}</small></p><span>${b('main', p.main === id, '주력')}${a ? b('aux1', aux[0] === id, '1번') + b('aux2', aux[1] === id, '2번') : ''}</span></div>`;
      }).join('') + `<h3 class="rh">주력에 끼우는 룬</h3><div class="load">${slots}</div><p class="note">${worn.length ? `공격하는 동안 초당 마나 ${p.runeCost}을 쓰고 ${reg.toFixed(1)}이 찹니다. 바닥나면 룬만 잠시 꺼집니다.` : '룬은 정예 몬스터, 보스, 상자, 시련의 제단에서 얻습니다. 같은 룬을 모으면 단계가 저절로 오릅니다.'}</p><h3 class="rh">${SKILLS[p.main].name} 전용 변형 룬 <small>이 스킬을 주력으로 적을 쓰러뜨리면 얻습니다. 하나만 낄 수 있습니다</small></h3><div class="runes">${vary}</div><h3 class="rh">공용 룬</h3><div class="runes">${rune}</div><p class="note">${no || '주력은 공격 버튼을 누르고 있으면 계속 나갑니다. 마나와 대기 시간이 없는 대신 보조로 쓸 때보다 작습니다.'}</p>`; $('#tabQuest').scrollTop = top; return;
    }
    if (this.tab === 'talent') { const u = p.sk.ult, pc = (x) => Math.round(x * 100) + '%'; $('#tabQuest').innerHTML = `<div class="tal"><i>${icon(u.icon)}</i><p><b>궁극기 · ${u.name}</b>${p.lv < PLAYER.ultLevel ? `레벨 ${PLAYER.ultLevel}에 해금됩니다` : `3번 칸으로 사용 · 마나 ${u.mp} · 재사용 ${Math.round(p.cds.ult.max)}초`}</p></div>` + KEY_LV.map((l, i) => `<h3 class="rh">핵심 특성 · 레벨 ${l} <small>${p.lv < l ? `레벨 ${l}에 하나를 고를 수 있습니다` : '셋 중 하나만 켜집니다. 무료로 바꿀 수 있고 빌드 1·2에 따로 저장됩니다'}</small></h3>` + Object.entries(KEYS).filter(([, k]) => k.lv === l).map(([id, k]) => { const on = p.build[p.cls].keys[i] === id; return `<div class="tal rn ${p.lv < l ? 'none' : ''}"><i>${icon(k.icon)}</i><p><b>${k.name}</b>${k.text}</p><button data-do="key:${id}" class="${on ? 'on' : ''}" aria-pressed="${on}" ${p.lv < l || this.G.fighting() || this.G.trial.on ? 'disabled' : ''}>${on ? '선택됨' : '선택'}</button></div>`; }).join('')).join('') + '<h3 class="rh">기본 특성</h3>' + Object.entries(TALENTS).map(([k, t]) => `<div class="tal"><i>${icon(t.icon)}</i><p><b>${t.name} ${p.tal[k]}/${TALENT_MAX}</b>${t.text} +${pc(p.bonus(k))}${p.tal[k] < TALENT_MAX ? ` → +${pc((p.tal[k] + 1) * t.v)}` : ''}</p><button data-do="learn:${k}" aria-label="${t.name} 올리기" ${p.points && p.tal[k] < TALENT_MAX ? '' : 'disabled'}>＋</button></div>`).join('') + `<p class="note">남은 포인트 ${p.points} · 레벨이 오를 때마다 1점을 얻습니다 <button data-do="reset">초기화 (무료)</button></p>`; return; }
    if (this.tab === 'quest') {
      const q = STAGES[st.stage]; let h = `<div><h3>${q.title}</h3>${q.text}</div>`; for (const s of SIDE) { const x = st.side[s.id]; if (x) h += `<div class="${x.d ? 'fin' : ''}"><h3>${s.title}</h3>${x.d ? '완료' : x.n >= s.need ? '완료됨 · 의뢰인에게 돌아가기' : `${s.text} (${x.n}/${s.need})`}</div>`; }
      if (st.stage >= TRIAL.unlock) h += `<div><h3>시련의 제단</h3>${st.best ? `최고 기록 ${st.best}단계` : '마을 북문 밖 제단에서 도전할 수 있습니다'}${DUEL.list.filter((b) => st.duel?.[b.id]?.r).map((b) => `<br>${icon(b.icon)} ${b.name} ${st.duel[b.id].r}단계 승리`).join('')}</div>`;
      if (st.stage > 0) h += this.G.explore.log(); if (!Object.keys(st.side).length) h += '<div>마을 사람들과 이야기하면 의뢰를 받을 수 있습니다.</div>'; $('#tabQuest').innerHTML = h; return;
    }
    this.drawBag(p);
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
    d.innerHTML = `<div class="info ${keys.length > 3 ? 'many' : ''}"><div class="top"><div class="it r${sel.r}">${itemIcon(sel, p.cls)}</div><div><h3 style="color:${col(sel)}">${nm(sel)}${plus(sel)}</h3><p>${RARITY[sel.r].name} ${SLOTS[sel.k].name}</p></div></div>${sel.r === 3 ? `<p class="fx">${LEGEND_FX[sel.k]}</p>` + (sel.q ? `<p style="color:${col(sel)}">✦ ${SKILLS[sel.q].name} 각인: ${ENGRAVE[sel.q]}${sel.q === p.main ? '' : `<br><small>주력이 ${SKILLS[sel.q].name}${p.cls === SKILLS[sel.q].cls ? '' : ` (${CLASSES[SKILLS[sel.q].cls].name})`}일 때 켜집니다</small>`}</p>` : sel.k === 'weapon' ? '<p><small>각인이 없습니다. 대장간에서 새길 수 있습니다</small></p>' : '') : ''}${keys.map((k) => cmp(k, b[k] || 0, a[k] || 0, on)).join('')}<p>${on ? '지금 착용 중' : cur ? `착용 중: ${nm(cur)}${plus(cur)}` : `착용 중인 ${SLOTS[sel.k].name} 없음`}<br>강화와 판매는 대장장이 브란에게서</p></div><div class="act"><button class="main" data-do="${on ? 'off">해제' : 'equip">착용'}</button><button data-do="lock">${icon(sel.lock ? 'unlock' : 'lock')}${sel.lock ? '잠금 풀기' : '잠그기'}</button></div>`;
  },
};
