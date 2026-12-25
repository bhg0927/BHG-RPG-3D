// 가방 · 대장간 · 의뢰 화면
import { $, show, toast } from './ui.js';
import { bigMap } from './map.js';
import { SLOTS, RARITY, STAT, pct, stats, score, price, upCost, LEGEND_FX, fuse, BAG_SIZE, MAX_UP, POTION_PRICE } from './items.js';
import { SIDE, STAGES, PLAYER, TALENTS, TALENT_MAX, SKILLS, ULTS, TRIGS, PRESETS, BUILDS, ultsOf, CLASSES, RUNES, RUNE_SLOTS, RUNE_NEED, skillsOf, runeFits, runeOf, VARS, KEYS, KEY_LV, ENGRAVE, ENGRAVE_COST, TRIAL, DUEL } from './data.js';
import { input } from './input.js';
import { sfx } from './audio.js';
import { icon } from './icons.js';
import { itemIcon, itemName } from './itemart.js';
import { drawHero } from './portrait.js';
import { drawSmith, firstGrade, junk } from './smith.js';
// 무기 이름은 현재 직업의 무기로 바꿔 보여 준다
const nm = (it) => itemName(it, panel.G.player.cls);
const val = (k, v) => (pct[k] ? v + '%' : v), plus = (it) => (it.u ? ` +${it.u}` : '');
export const panel = { mode: 'up', fz: 0, fx: false, sure: null, G: null, tab: 'bag', sub: 'skill', shop: false, sel: null,
  init(G) {
    this.G = G; $('#closeBag').onclick = () => G.closeBag(); for (const b of document.querySelectorAll('#bag [data-tab]')) b.onclick = () => { this.tab = b.dataset.tab; this.draw(); $('#tabQuest').scrollTop = 0; };
    $('#bag').addEventListener('click', (e) => {
      const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const p = G.player, it = this.sel, [act, arg] = b.dataset.do.split(':'); sfx('ui'); if (act !== 'sell') this.sure = null; if (act !== 'lock' && act !== 'sort') this.fx = false;
      if (act === 'go') { G.fastTravel(arg); return; }
      if (act === 'sub') { this.sub = arg; this.draw(); $('#tabQuest').scrollTop = 0; return; }
      if (act === 'lock') { if (it.lock) delete it.lock; else it.lock = 1; }
      if (act === 'sort') { const v = p.bag; v.sort((a, b) => b.r - a.r || a.k.localeCompare(b.k) || score(b) - score(a)); }
      if (act === 'mode') { this.mode = arg; if (arg === 'fuse') this.fz = firstGrade(p); if (arg === 'fuse' || (arg === 'trade' && it && !p.bag.includes(it))) this.sel = null; }
      if (act === 'fuse') { this.sel = null; this.fz = Number(arg); }
      if (act === 'fuseok') { const r = fuse(p, this.fz); if (r) { this.sel = r; this.fx = true; sfx('level'); } }
      if (act === 'pick') this.sel = p.bag.find((x) => x.id == arg) || Object.values(p.eq).find((x) => x?.id == arg); if (act === 'pick' && this.shop && this.mode === 'fuse') { this.fz = Math.min(2, this.sel?.r ?? 0); this.sel = null; }
      if (['swap', 'rune', 'main', 'aux', 'trig', 'ult', 'preset'].includes(act)) {
        const L = p.build[p.cls].runes; if (G.fighting() || G.trial.on) toast('전투 중에는 스킬을 바꿀 수 없습니다'); else if (act === 'rune') { const w = p.toggleRune(arg); if (w) toast(w); else sfx('quest'); }
        else if (act === 'preset') { const q = PRESETS[p.cls][arg], miss = q && p.applyPreset(q); if (miss) { sfx('level'); toast(miss.length ? `${q.name} 적용. 아직 없는 룬: ${miss.join(', ')}` : `${q.name} 빌드를 적용했습니다`); } }
        else if ({ swap: () => p.swapBuild(Number(arg)), main: () => p.setMain(arg), aux: () => p.setSub(arg), trig: () => p.setTrig(arg), ult: () => p.setUlt(arg) }[act]()) { sfx('quest'); const off = act === 'main' ? L.filter((r) => !p.build[p.cls].runes.includes(r)) : []; if (off.length) toast(`${off.map((r) => runeOf(r).name).join(', ')} 룬은 맞지 않아 뺐습니다`); }
      }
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
  open(tab, shop) { this.tab = tab; this.sub = 'skill'; this.shop = shop; this.mode = 'up'; this.fz = 0; this.fx = false; this.sel = null; this.sure = null; this.draw(); $('#tabQuest').scrollTop = 0; },
  draw() {
    const p = this.G.player, st = this.G.st; $('#gold em').textContent = p.gold.toLocaleString('ko-KR'); for (const b of document.querySelectorAll('#bag [data-tab]')) b.classList.toggle('on', b.dataset.tab === this.tab); $('[data-tab=bag]').innerHTML = `${icon(this.shop ? 'anvil' : 'bag')}<em>${this.shop ? '대장간' : '가방'}</em>`; show('#tabBag', this.tab === 'bag'); show('#tabQuest', this.tab !== 'bag'); show('[data-tab=talent] u', p.points + p.keyFree > 0); $('[data-tab=talent] u').textContent = p.points + p.keyFree;
    const box = $('#tabQuest'); box.className = this.tab + 'Tab' + (this.tab === 'bag' ? ' hide' : ''); if (this.tab !== 'bag') { this[this.tab](box, p, st); return; }
    this.drawBag(p);
  },
  map(box) {
    const G = this.G, pic = { village: 'home', bridge: 'bridge', crypt: 'skull', forest: 'tree', oldtown: 'home', ruins: 'tower', snow: 'ice', ridge: 'ice', court: 'crown', fire: 'flame', shore: 'flame', crater: 'dragon', star: 'star' };
    box.innerHTML = `<div id="chart"><h3></h3><canvas id="big"></canvas><p class="legend"><span class="me">나</span><span class="go">목표</span><span class="foe">적</span><span class="npc">사람</span></p></div><div id="wps"><h3>빠른 이동</h3>${G.waypoints().map((w) => `<button data-do="go:${w.id}" ${w.why ? 'disabled' : ''}>${icon(pic[w.id])}<span>${w.name}<small>${w.why || '이동하기'}</small></span></button>`).join('')}<p class="note">마을은 전투 중이 아니면 언제든, 다른 곳은 모닥불 옆에서만 떠날 수 있습니다.</p></div>`;
    $('#chart h3').textContent = bigMap($('#big'), G, input.yaw) + (G.under || G.star || G.trial.on ? '' : ` · ${G.explore.known}% 탐험`);
  },
  skill(box, p) {
    const sec = (x) => `${+x.toFixed(2)}초`, no = this.G.trial.on ? '시련 중에는 바꿀 수 없습니다' : this.G.fighting() ? '전투 중에는 바꿀 수 없습니다' : '', off = no ? 'disabled' : '';
    const b0 = p.build[p.cls], top = box.scrollTop, worn = p.worn, reg = PLAYER.mpRegen * p.C.mp * (1 + p.bonus('regen'));
    const vary = Object.entries(VARS).filter(([, q]) => q.skill === p.main).map(([id, q]) => { const has = p.owns(id), on = b0.runes.includes(id); return `<div class="tal rn ${has ? '' : 'none'}"><i>${icon(q.icon)}</i><p><b>${q.name}</b>${q.text()}<small>초당 마나 ${q.mp}${has ? '' : ` · 숙련 ${p.mast[p.main] || 0}/${q.need}`}</small></p><button data-do="rune:${id}" class="${on ? 'on' : ''}" aria-pressed="${on}" aria-label="${q.name} 변형 룬 ${on ? '빼기' : '끼우기'}" ${off || !has ? 'disabled' : ''}>${on ? '빼기' : has ? '끼우기' : '없음'}</button></div>`; }).join('');
    const rune = Object.entries(RUNES).sort(([a], [b]) => !!p.runes[b] - !!p.runes[a]).map(([id, r]) => { const n = p.runes[id] || 0, lv = p.runeLv(id), fit = runeFits(id, p.main), on = b0.runes.includes(id); return `<div class="tal rn ${lv ? '' : 'none'}"><i>${icon(r.icon)}</i><p><b>${r.name}${lv ? ` ${lv}단계` : ''}</b>${r.text(r.v[Math.max(0, lv - 1)])}<small>초당 마나 ${r.mp}${lv ? (lv < 3 ? ` · 다음 단계 ${n}/${RUNE_NEED[lv]}` : ' · 최고 단계') : ''}${fit ? '' : ` · ${r.fit === 'proj' ? '투사체' : '범위'} 스킬 전용`}</small></p><button data-do="rune:${id}" class="${on ? 'on' : ''}" aria-pressed="${on}" aria-label="${r.name} 룬 ${on ? '빼기' : '끼우기'}" ${off || (!on && (!lv || !fit)) ? 'disabled' : ''}>${on ? '빼기' : lv ? '끼우기' : '없음'}</button></div>`; }).join('');
    const slots = RUNE_SLOTS.map((l, i) => { const r = b0.runes[i]; return `<p><small>룬 ${i + 1}</small>${p.lv < l ? `레벨 ${l}에 열림` : r ? `<i>${icon(runeOf(r).icon)}</i>${runeOf(r).name}` : '비어 있음'}</p>`; }).join('');
    const more = p.lv >= RUNE_SLOTS[0] && worn.length < p.slots && [...Object.keys(p.runes).filter((id) => p.runeLv(id) && runeFits(id, p.main)), ...Object.entries(VARS).filter(([id, q]) => q.skill === p.main && p.owns(id) && !b0.runes.some((r) => VARS[r])).map(([id]) => id)].some((id) => !b0.runes.includes(id));
    const tabs = [['skill', '스킬'], ['rune', '룬'], ['plan', '추천 빌드']].map(([k, t]) => `<button data-do="sub:${k}" class="${this.sub === k ? 'on' : ''}" aria-pressed="${this.sub === k}" ${k === 'rune' && more ? 'aria-label="룬, 끼울 수 있는 룬이 있음"' : ''}>${t}${k === 'rune' && more ? '<u></u>' : ''}</button>`).join('');
    const head = `<div class="sets"><div class="seg">${tabs}</div>${Array.from({ length: BUILDS }, (_, i) => { const m = SKILLS[(b0.sets[i] || b0).main]; return `<button ${b0.n === i ? 'class="on" aria-pressed="true"' : `data-do="swap:${i}" aria-pressed="false" ${off}`} aria-label="빌드 ${i + 1}, 주력 ${m.name}">${icon(m.icon)}${i + 1}</button>`; }).join('')}<span class="${no ? 'no' : ''}">${no || `빌드 ${BUILDS}개를 저장해 두고 무료로 바꿔 쓸 수 있습니다`}</span></div>`;
    if (this.sub === 'rune') {
      box.innerHTML = head + `<h3 class="rh">주력 ${SKILLS[p.main].name}에 끼운 룬</h3><div class="load">${slots}</div><p class="note">${worn.length ? `공격하는 동안 초당 마나 ${p.runeCost}을 쓰고 ${reg.toFixed(1)}이 찹니다. 바닥나면 룬만 잠시 꺼집니다.` : '룬은 정예 몬스터, 보스, 상자, 시련의 제단에서 얻습니다. 같은 룬을 모으면 단계가 저절로 오릅니다.'}</p><h3 class="rh">${SKILLS[p.main].name} 전용 변형 룬 <small>이 스킬을 주력으로 적을 쓰러뜨리면 얻습니다. 하나만 낄 수 있습니다</small></h3><div class="runes">${vary}</div><h3 class="rh">공용 룬</h3><div class="runes">${rune}</div>`; box.scrollTop = top; return;
    }
    if (this.sub === 'plan') {
      const it = (ic, n, has = true) => `<span class="${has ? '' : 'no'}">${icon(ic)}${n}</span>`;
      box.innerHTML = head + `<p class="note" style="margin:0 0 10px">누르면 지금 고른 빌드 칸을 바꿉니다. 아직 없는 룬과 궁극기는 흐리게 보이며, 얻은 뒤 다시 누르면 채워집니다.</p><div class="plans">` + PRESETS[p.cls].map((q, i) => { const lv = SKILLS[q.main].lv || 1, can = p.lv >= lv, S = SKILLS[q.sub], U = ULTS[q.ult]; return `<div class="plan"><h4>${q.name}</h4><p>${q.text}</p><div class="mix">${it(SKILLS[q.main].icon, `주력 ${SKILLS[q.main].name}`, can)}${it(S.icon, `연동 ${S.name} (${TRIGS[q.trig].name})`, p.open(q.sub))}${it(U.icon, U.name, p.ultOpen(q.ult))}</div><div class="mix">${q.runes.map((r, j) => it(runeOf(r).icon, runeOf(r).name, p.owns(r) && j < p.slots)).join('')}</div><div class="mix">${q.keys.map((k) => it(KEYS[k].icon, KEYS[k].name, p.lv >= KEYS[k].lv)).join('')}</div><button data-do="preset:${i}" ${off || (can ? '' : 'disabled')}>${can ? '이 빌드 쓰기' : `레벨 ${lv}에 열림`}</button></div>`; }).join('') + '</div>'; box.scrollTop = top; return;
    }
    const cut = p.cds.ult.max / p.sk.ult.cd, T = TRIGS[b0.trig], pick = (d, id, q, on, lock, more) => `<button data-do="${d}:${id}" class="${on ? 'on' : ''}" aria-pressed="${on}" ${off || (lock ? 'disabled' : '')}>${icon(lock ? 'lock' : q.icon)}<span><b>${q.name}${lock ? ` · 레벨 ${q.lv}` : ''}</b>${q.text}${more}</span></button>`;
    box.innerHTML = head + `<div class="load">${[['주력 · 공격 버튼', SKILLS[p.main]], [`연동 · 조건: ${T.name}`, p.sk.sub], ['궁극기 · E', p.sk.ult]].map(([n, q]) => `<p><small>${n}</small><i>${icon(q.icon)}</i>${q.name}</p>`).join('')}</div><div class="list">` + skillsOf(p.cls).map((id) => {
      const s = SKILLS[id], lock = !p.open(id), m = s.main, a = s.aux, isSub = p.sk.sub.id === id, isMain = p.main === id, b = (d, on, t, x) => `<button data-do="${d}:${id}" class="${on ? 'on' : ''}" aria-pressed="${on}" ${off || (lock || x ? 'disabled' : '')}>${t}</button>`;
      return `<div class="tal sk ${lock ? 'none' : ''}"><i>${icon(s.icon)}</i><p><b>${s.name}${lock ? ` · 레벨 ${s.lv}에 열림` : ''}</b>${s.text}<small>${m ? `주력: 공격력 ${Math.round(m.mult * 100)}%${m.hits ? ` × ${m.hits}번` : ''}, ${sec(m.t)}마다` : '직업 기본 공격 · 주력 전용'}${a ? `<br>연동: 공격력 ${Math.round(a.mult * T.pow * 100)}%${a.hits ? ` × ${a.hits}번` : ''}, 대기 ${sec(+(a.cd * T.k * cut).toFixed(1))}` : ''}${p.engraved === id ? `<br><b class="etch">✦ 각인: ${ENGRAVE[id]}</b>` : ''}</small></p><span>${b('main', isMain, '주력')}${a ? b('aux', isSub, '연동', isMain) : ''}</span></div>`;
    }).join('') + `</div><h3 class="rh">연동 스킬이 나가는 조건 <small>연동 스킬은 버튼도 마나도 필요 없습니다. 조건이 맞고 적이 닿는 거리에 있으면 저절로 나갑니다</small></h3><div class="picks">${Object.entries(TRIGS).map(([id, q]) => pick('trig', id, q, b0.trig === id, false, '')).join('')}</div>`
      + `<h3 class="rh">궁극기 <small>하나를 골라 E 또는 금색 버튼으로 씁니다. 빌드마다 따로 저장됩니다</small></h3><div class="picks">${ultsOf(p.cls).map((id) => pick('ult', id, ULTS[id], b0.ult === id, !p.ultOpen(id), `<br>마나 ${ULTS[id].mp} · 대기 ${Math.round(ULTS[id].cd * cut)}초`)).join('')}</div><p class="note">바꾼 빌드는 마을 허수아비에게 시험해 보세요. 초당 피해가 나옵니다.</p>`; box.scrollTop = top;
  },
  talent(box, p) {
    const u = p.sk.ult, pc = (x) => Math.round(x * 100) + '%', open = p.lv >= PLAYER.ultLevel;
    const keys = KEY_LV.map((l, i) => `<h3 class="rh">핵심 특성 · 레벨 ${l} <small>${p.lv < l ? `레벨 ${l}에 하나를 고를 수 있습니다` : '셋 중 하나만 켜집니다. 무료로 바꿀 수 있고 빌드마다 따로 저장됩니다'}</small></h3><div class="cards">` + Object.entries(KEYS).filter(([, k]) => k.lv === l).map(([id, k]) => { const on = p.build[p.cls].keys[i] === id; return `<div class="tal rn ${p.lv < l ? 'none' : ''}"><i>${icon(k.icon)}</i><p><b>${k.name}</b>${k.text}</p><button data-do="key:${id}" class="${on ? 'on' : ''}" aria-pressed="${on}" ${p.lv < l || this.G.fighting() || this.G.trial.on ? 'disabled' : ''}>${on ? '선택됨' : '선택'}</button></div>`; }).join('') + '</div>').join('');
    box.innerHTML = `<div class="top"><p>남은 포인트 <b class="${p.points ? 'has' : ''}">${p.points}</b><small>레벨이 오를 때마다 1점</small></p><button data-do="reset">초기화 (무료)</button></div><div class="cards">` + Object.entries(TALENTS).map(([k, t]) => { const n = p.tal[k], max = n >= TALENT_MAX; return `<div class="tal"><i>${icon(t.icon)}</i><p><b>${t.name}</b>${t.text} <em>+${pc(p.bonus(k))}</em>${max ? '' : ` → +${pc((n + 1) * t.v)}`}<span class="pips" role="img" aria-label="${n}단계, 최대 ${TALENT_MAX}단계">${Array.from({ length: TALENT_MAX }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></p><button data-do="learn:${k}" aria-label="${t.name} 올리기" ${p.points && !max ? '' : 'disabled'}>${max ? '최대' : '＋'}</button></div>`; }).join('') + `</div><div class="tal ult ${open ? '' : 'off'}"><i>${icon(open ? u.icon : 'lock')}</i><p><b>궁극기 · ${u.name}</b>${open ? `E로 사용 · 스킬 화면에서 변경 · 마나 ${u.mp} · 재사용 ${Math.round(p.cds.ult.max)}초` : `레벨 ${PLAYER.ultLevel}에 해금됩니다`}</p></div>` + keys;
  },
  quest(box, p, st) {
    const G = this.G, q = STAGES[st.stage], who = (id) => G.npcs.find((n) => n.id === id)?.name || '', bar = (n, m) => `<div class="prog"><i style="width:${Math.min(1, n / m) * 100}%"></i><b>${Math.min(n, m)} / ${m}</b></div>`;
    const m = q.kills ? [st.kills, q.kills] : q.level ? [p.lv, q.level] : q.seals ? [(st.seals || []).length, 3] : q.vents ? [(st.vents || []).length, 3] : q.lamps ? [(st.lamps || []).length, 3] : null;
    const L = SIDE.filter((s) => st.side[s.id]), done = L.filter((s) => st.side[s.id].d), live = L.filter((s) => !st.side[s.id].d).sort((a, b) => (st.side[b.id].n >= b.need) - (st.side[a.id].n >= a.need)), fresh = G.npcs.map((n) => [n, G.sideFor(n.id)]).filter(([n, s]) => s && !st.side[s.id] && (!['scout', 'miner', 'keeper'].includes(n.id) || st.stage > { scout: 9, miner: 15, keeper: 21 }[n.id]));
    let h = `<div class="main">${icon('crown')}<div><small>주 의뢰</small><h3>${q.title}</h3><p>${q.text}</p>${m ? bar(...m) : ''}</div></div>`;
    if (live.length) h += `<h4>부탁</h4><div class="cards">${live.map((s) => { const n = st.side[s.id].n, ok = n >= s.need; return `<div class="job ${ok ? 'ok' : ''}"><h3>${s.title}<small>${who(s.npc)}</small></h3><p>${ok ? `${who(s.npc)}에게 돌아가 보상을 받으세요` : s.text}</p>${bar(n, s.need)}<p class="pay">보상 ${icon('coin')}${s.gold} · 경험치 ${s.exp} · <span style="color:${RARITY[s.rarity].color}">${RARITY[s.rarity].name} ${SLOTS[s.slot].name}</span></p></div>`; }).join('')}</div>`;
    if (fresh.length) h += `<p class="line">${icon('talk')}새 부탁이 있는 사람: ${fresh.map(([n]) => n.name).join(', ')}</p>`;
    if (st.stage >= TRIAL.unlock) h += `<p class="line">${icon('portal')}시련의 제단: ${st.best ? `최고 기록 ${st.best}단계` : '마을 북문 밖에서 도전할 수 있습니다'}${DUEL.list.filter((b) => st.duel?.[b.id]?.r).map((b) => ` · ${b.name} ${st.duel[b.id].r}단계`).join('')}</p>`;
    if (st.stage > 0) h += this.G.explore.log(); if (done.length) h += `<p class="line fin">${icon('quest')}끝낸 부탁 ${done.length}개: ${done.map((s) => s.title).join(', ')}</p>`; box.innerHTML = h;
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
    $('#sum').innerHTML = `<h4>${p.C.name} · 레벨 ${p.lv}</h4>` + [['공격력', Math.round(p.atk)], ['체력', p.maxHp], ['마나', p.maxMp], ['치명타', Math.round(p.crit * 100) + '%'], ['흡혈', +(p.ls * 100).toFixed(1) + '%'], ['막기', Math.round(p.block * 100) + '%'], ['이동 속도', Math.round(p.spd * 100) + '%']].map(([a, b]) => `<div>${a}<b>${b}</b></div>`).join('');
    $('#grid').innerHTML = p.bag.map((it) => tile(it)).join('') + '<div class="it void"></div>'.repeat(Math.max(0, BAG_SIZE - p.bag.length));
    const d = $('#detail');
    if (!sel) { d.innerHTML = `<div class="info"><p class="tip">${p.bag.length || eqs.some(Boolean) ? '장비를 누르면 지금 착용한 것과 비교해 보여 줍니다.' : '적을 쓰러뜨리거나 상자를 열면 장비를 얻습니다.'}</p></div>`; return; }
    const cur = p.eq[sel.k], on = cur === sel, a = stats(sel), b = !on && cur ? stats(cur) : {}, keys = Object.keys(STAT).filter((k) => a[k] || b[k]);
    d.innerHTML = `<div class="info ${keys.length > 3 ? 'many' : ''}"><div class="top"><div class="it r${sel.r}">${itemIcon(sel, p.cls)}</div><div><h3 style="color:${col(sel)}">${nm(sel)}${plus(sel)}</h3><p>${RARITY[sel.r].name} ${SLOTS[sel.k].name}</p></div></div>${sel.r === 3 ? `<p class="fx">${LEGEND_FX[sel.k]}</p>` + (sel.q ? `<p style="color:${col(sel)}">✦ ${SKILLS[sel.q].name} 각인: ${ENGRAVE[sel.q]}${sel.q === p.main ? '' : `<br><small>주력이 ${SKILLS[sel.q].name}${p.cls === SKILLS[sel.q].cls ? '' : ` (${CLASSES[SKILLS[sel.q].cls].name})`}일 때 켜집니다</small>`}</p>` : sel.k === 'weapon' ? '<p><small>각인이 없습니다. 대장간에서 새길 수 있습니다</small></p>' : '') : ''}${keys.map((k) => cmp(k, b[k] || 0, a[k] || 0, on)).join('')}<p>${on ? '지금 착용 중' : cur ? `착용 중: ${nm(cur)}${plus(cur)}` : `착용 중인 ${SLOTS[sel.k].name} 없음`}<br>강화와 판매는 대장장이 브란에게서</p></div><div class="act"><button class="main" data-do="${on ? 'off">해제' : 'equip">착용'}</button><button data-do="lock">${icon(sel.lock ? 'unlock' : 'lock')}${sel.lock ? '잠금 풀기' : '잠그기'}</button></div>`;
  },
};
