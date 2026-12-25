// 가방 · 대장간 · 의뢰 화면
import { $, show, toast } from './ui.js';
import { bigMap } from './map.js';
import { SLOTS, RARITY, STAT, pct, stats, score, price, upCost, LEGEND_FX, fuse, BAG_SIZE, MAX_UP, POTION_PRICE } from './items.js';
import { SIDE, STAGES, PLAYER, TALENTS, TALENT_MAX, SKILLS, ULTS, TRIGS, PRESETS, BUILDS, ultsOf, CLASSES, RUNES, RUNE_SLOTS, RUNE_NEED, skillsOf, runeFits, runeClash, runeOf, FEEL, VARS, KEYS, KEY_LV, ENGRAVE, ENGRAVE_COST, TRIAL, DUEL } from './data.js';
import { input } from './input.js';
import { sfx } from './audio.js';
import { icon } from './icons.js';
import { itemIcon, itemName } from './itemart.js';
import { art } from './skillart.js';
import { drawHero } from './portrait.js';
import { drawSmith, firstGrade, junk } from './smith.js';
// 무기 이름은 현재 직업의 무기로 바꿔 보여 준다
const nm = (it) => itemName(it, panel.G.player.cls);
const val = (k, v) => (pct[k] ? v + '%' : v), plus = (it) => (it.u ? ` +${it.u}` : '');
export const panel = { mode: 'up', fz: 0, fx: false, sure: null, G: null, tab: 'bag', sub: 'main', slot: 0, look: null, keep: false, shop: false, sel: null,
  init(G) {
    this.G = G; $('#closeBag').onclick = () => G.closeBag(); for (const b of document.querySelectorAll('#bag [data-tab]')) b.onclick = () => { this.tab = b.dataset.tab; this.draw(); $('#tabQuest').scrollTop = 0; };
    $('#bag').addEventListener('click', (e) => {
      const b = e.target.closest('[data-do]'); if (!b || b.disabled) return; const p = G.player, it = this.sel, [act, arg] = b.dataset.do.split(':'); sfx('ui'); if (act !== 'sell') this.sure = null; if (act !== 'lock' && act !== 'sort') this.fx = false;
      if (act === 'go') { G.fastTravel(arg); return; }
      if (act === 'sub' || act === 'slot') { this.sub = act === 'slot' ? 'rune' : arg; if (act === 'slot') this.slot = Number(arg); this.look = null; this.draw(); return; }
      if (act === 'look') { const again = this.look === arg, go = $('#tabQuest .go'); if (again && !go.disabled && go.getAttribute('aria-pressed') === 'false' && this.sub !== 'plan') { go.click(); return; } this.look = arg; this.keep = true; this.draw(); return; }
      if (act === 'lock') { if (it.lock) delete it.lock; else it.lock = 1; }
      if (act === 'sort') { const v = p.bag; v.sort((a, b) => b.r - a.r || a.k.localeCompare(b.k) || score(b) - score(a)); }
      if (act === 'mode') { this.mode = arg; if (arg === 'fuse') this.fz = firstGrade(p); if (arg === 'fuse' || (arg === 'trade' && it && !p.bag.includes(it))) this.sel = null; }
      if (act === 'fuse') { this.sel = null; this.fz = Number(arg); }
      if (act === 'fuseok') { const r = fuse(p, this.fz); if (r) { this.sel = r; this.fx = true; sfx('level'); } }
      if (act === 'pick') this.sel = p.bag.find((x) => x.id == arg) || Object.values(p.eq).find((x) => x?.id == arg); if (act === 'pick' && this.shop && this.mode === 'fuse') { this.fz = Math.min(2, this.sel?.r ?? 0); this.sel = null; }
      if (['swap', 'rune', 'main', 'aux', 'trig', 'ult', 'preset'].includes(act)) {
        const L = p.build[p.cls].runes; if (G.fighting() || G.trial.on) toast('전투 중에는 스킬을 바꿀 수 없습니다'); else if (act === 'rune') { const had = p.worn.includes(arg), w = p.putRune(arg, this.slot); this.look = arg; if (w) toast(w); else { sfx('quest'); if (had) this.slot = Math.min(p.worn.length, p.slots - 1); } }
        else if (act === 'preset') { const q = PRESETS[p.cls][arg], miss = q && p.applyPreset(q); if (miss) { sfx('level'); toast(miss.length ? `${q.name} 적용. 아직 없는 룬: ${miss.join(', ')}` : `${q.name} 빌드를 적용했습니다`); } }
        else if ({ swap: () => p.swapBuild(Number(arg)), main: () => p.setMain(arg), aux: () => p.setSub(arg), trig: () => p.setTrig(arg), ult: () => p.setUlt(arg) }[act]()) { sfx('quest'); const off = act === 'main' ? L.filter((r) => !p.build[p.cls].runes.includes(r)) : []; if (off.length) toast(`${off.map((r) => runeOf(r).name).join(', ')} 룬은 맞지 않아 뺐습니다`); }
        this.keep = act !== 'swap' && act !== 'preset'; if (!this.keep) { this.sub = 'main'; this.look = null; }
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
  open(tab, shop) { this.tab = tab; this.sub = 'main'; this.look = null; this.shop = shop; this.mode = 'up'; this.fz = 0; this.fx = false; this.sel = null; this.sure = null; this.draw(); $('#tabQuest').scrollTop = 0; },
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
  // 스킬 화면: 왼쪽은 빌드 판(주력·룬·연동·궁극기), 오른쪽은 누른 칸에 넣을 수 있는 것. sub = 누른 칸, slot = 룬 칸 번호, look = 설명을 보는 것
  skill(box, p) {
    const b0 = p.build[p.cls], stop = this.G.trial.on ? '시련 중에는 바꿀 수 없습니다' : this.G.fighting() ? '전투 중에는 바꿀 수 없습니다' : '', off = stop ? 'disabled' : '', T = TRIGS[b0.trig], cut = p.cds.ult.max / p.sk.ult.cd, sec = (x) => `${+x.toFixed(2)}초`, pc = (x) => Math.round(x * 100) + '%', now = this.sub;
    const plan = now === 'plan' ? PRESETS[p.cls][this.look] || PRESETS[p.cls][0] : null, B = plan || { ...b0, runes: p.worn }, cost = p.runeCost, reg = PLAYER.mpRegen * p.C.mp * (1 + p.bonus('regen'));
    const ready = (id) => p.owns(id) && runeFits(id, p.main), all = [...Object.keys(VARS).filter((id) => VARS[id].skill === p.main), ...Object.keys(RUNES).sort((a, b) => ready(b) - ready(a) || p.owns(b) - p.owns(a))], more = all.some((id) => ready(id) && !p.worn.includes(id) && !p.worn.some((r) => runeClash(r, id)));
    const at = (x, y) => `style="left:${x}%;top:${y}%"`, spots = [[20.7, 25.5], [34.3, 15], [50, 11.4], [65.7, 15], [79.3, 25.5]], cur = (k) => (now === k ? 'cur' : ''), miss = (ok) => (plan && !ok ? 'miss' : ''), tag = plan ? 'div' : 'button';
    const board = `<div class="board ${plan ? 'see' : ''}"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${spots.map(([x, y], i) => `<path d="M50 48L${x} ${y}" class="${p.slots > i ? '' : 'shut'}"/>`).join('')}<path d="M50 48L23 78M50 48L77 78"/></svg>`
      + spots.map(([x, y], i) => { const r = B.runes[i], lock = p.slots <= i; return r && (plan || !lock) ? `<${tag} class="rs ${now === 'rune' && this.slot === i ? 'cur' : ''} ${miss(p.owns(r) && !lock)}" data-do="slot:${i}" ${at(x, y)} aria-label="룬 ${i + 1}, ${runeOf(r).name}">${art(r)}<b>${runeOf(r).name}</b></${tag}>` : `<${tag} class="rs ${lock ? 'lock' : 'free'} ${now === 'rune' && this.slot === i ? 'cur' : ''}" ${lock ? 'disabled' : `data-do="slot:${i}"`} ${at(x, y)} aria-label="룬 ${i + 1}, ${lock ? `레벨 ${RUNE_SLOTS[i]}에 열림` : '비어 있음'}"><i class="${more ? 'has' : ''}">${lock ? RUNE_SLOTS[i] : '+'}</i><b>${lock ? `레벨 ${RUNE_SLOTS[i]}` : '빈 룬 칸'}</b></${tag}>`; }).join('')
      + `<${tag} class="mn ${cur('main')} ${miss(p.open(B.main))}" data-do="sub:main" ${at(50, 48)} aria-label="주력 스킬, ${SKILLS[B.main].name}">${art(B.main)}</${tag}><p class="mt" ${at(50, 66.5)}><b>${SKILLS[B.main].name}</b></p>`
      + `<${tag} class="sb ${cur('aux')} ${miss(p.open(B.sub))}" data-do="sub:aux" ${at(23, 78)} aria-label="연동 스킬, ${SKILLS[B.sub].name}">${art(B.sub)}</${tag}><p ${at(23, 94)}><small>연동 · ${TRIGS[B.trig].name}</small><b>${SKILLS[B.sub].name}</b></p><${tag} class="sb ul ${cur('ult')} ${miss(p.ultOpen(B.ult))}" data-do="sub:ult" ${at(77, 78)} aria-label="궁극기, ${ULTS[B.ult].name}">${art(B.ult)}</${tag}><p ${at(77, 94)}><small>궁극기${document.body.classList.contains('t') ? '' : ' · E'}</small><b>${ULTS[B.ult].name}</b></p></div>`;
    const cell = (id, name, on, o = {}) => `<button data-do="look:${id}" class="${on ? 'on' : ''} ${o.used ? 'used' : ''} ${o.no ? 'no' : ''}" aria-pressed="${on}" aria-label="${name}${o.used ? ', 사용 중' : ''}${o.no ? ', ' + o.no : ''}" title="${name}">${art(id)}${o.lv ? `<u>${'ⅠⅡⅢ'[o.lv - 1]}</u>` : ''}${o.lock ? `<s>${icon('lock')}</s>` : ''}${o.bare ? '' : `<b>${o.lock ? `레벨 ${o.lock}` : name}</b>`}</button>`;
    const go = (act, id, t, on, dis) => `<button class="go" data-do="${act}:${id}" ${off || dis ? 'disabled' : ''} aria-pressed="${on}">${t}</button>`, num = (...L) => `<div class="num">${L.filter(Boolean).map((x) => `<span>${x}</span>`).join('')}</div>`, card = (h, text, rest, btn) => `<div class="card"><h4>${h}</h4><p>${text}</p>${rest}${btn}</div>`;
    let h, grid, info;
    if (plan) {
      const L = PRESETS[p.cls], n = Math.max(0, L.indexOf(plan)), lv = SKILLS[plan.main].lv || 1, can = p.lv >= lv, lack = [...plan.runes.filter((r) => !p.owns(r)).map((r) => runeOf(r).name), ...(p.ultOpen(plan.ult) ? [] : [ULTS[plan.ult].name])]; h = '추천 빌드';
      grid = `<div class="rows">${L.map((q, i) => `<button data-do="look:${i}" class="${i === n ? 'on' : ''}" aria-pressed="${i === n}">${art(q.main)}<span><b>${q.name}</b>${q.text}</span></button>`).join('')}</div>`;
      info = card(plan.name, `핵심 특성: ${plan.keys.map((k) => KEYS[k].name).join(', ')}`, `<p class="dim">${lack.length ? `아직 없음: ${lack.join(', ')}. 얻은 뒤 다시 누르면 채워집니다` : '필요한 것을 모두 갖췄습니다'}</p>`, go('preset', n, can ? '이 빌드 쓰기' : `레벨 ${lv}에 열림`, false, !can));
    } else if (now === 'rune') {
      const id = (all.includes(this.look) && this.look) || p.worn[this.slot] || all.find((r) => ready(r) && !p.worn.includes(r) && !p.worn.some((q) => runeClash(q, r))) || all[0], R = runeOf(id), rid = p.worn.find((r) => runeClash(r, id)) || p.worn[this.slot], V = VARS[id], on = p.worn.includes(id), has = p.owns(id), fit = runeFits(id, p.main), lv = V ? 0 : p.runeLv(id); h = `룬 고르기 <small>${this.slot + 1}번째 칸</small>`;
      grid = `<div class="grid runes">${all.map((r) => cell(r, runeOf(r).name, r === id, { bare: 1, used: p.worn.includes(r), no: !p.owns(r) ? '아직 없음' : !runeFits(r, p.main) ? '맞지 않음' : '', lv: VARS[r] ? 0 : p.runeLv(r) })).join('')}</div>`;
      const how = V ? (has ? '' : `<b>${SKILLS[p.main].name}</b>를 주력으로 적을 쓰러뜨리면 얻음 <b>${p.mast[p.main] || 0}/${R.need}</b>`) : !has ? '정예 몬스터, 보스, 상자, 시련의 제단에서 얻음' : lv < 3 ? `다음 단계 <b>${p.runes[id]}/${RUNE_NEED[lv]}</b>` : '최고 단계';
      info = card(`${R.name}${lv ? ` ${lv}단계` : ''} <small>${V ? `${SKILLS[p.main].name} 전용` : R.fit ? `${R.fit === 'proj' ? '투사체' : '범위'} 스킬 전용` : ''}</small>`, R.text(V ? 0 : R.v[Math.max(0, lv - 1)]), num(`초당 마나 <b>${R.mp}</b>`, how) + (p.worn.length ? `<p class="dim">끼운 룬이 쓰는 마나 초당 ${+cost.toFixed(1)}, 차는 마나 ${reg.toFixed(1)}. 바닥나면 룬만 잠시 꺼집니다</p>` : ''), go('rune', id, on ? '빼기' : !has ? '아직 없음' : !fit ? '이 스킬에는 맞지 않음' : rid ? `${runeOf(rid).name} 대신 끼우기` : '끼우기', on, !on && (!has || !fit)));
    } else if (now === 'aux') {
      const L = skillsOf(p.cls).filter((k) => SKILLS[k].aux), id = L.includes(this.look) ? this.look : b0.sub, S = SKILLS[id], a = S.aux, on = b0.sub === id, lock = !p.open(id); h = '연동 스킬 고르기 <small>저절로 나감, 마나 없음</small>';
      grid = `<div class="grid five">${L.map((k) => cell(k, SKILLS[k].name, k === id, { used: b0.sub === k, no: p.open(k) ? '' : '잠김', lock: p.open(k) ? 0 : SKILLS[k].lv })).join('')}</div><h3>언제 나갈까요</h3><div class="trigs">${Object.entries(TRIGS).map(([k, q]) => `<button data-do="trig:${k}" class="${b0.trig === k ? 'on' : ''}" aria-pressed="${b0.trig === k}" ${off} title="${q.text}">${art(k)}${q.name}</button>`).join('')}</div>`;
      info = card(S.name, `<b>${T.name}:</b> ${T.text}`, num(`공격력 <b>${pc(a.mult * T.pow)}${a.hits ? ` × ${a.hits}번` : ''}</b>`, `대기 <b>${sec(+(a.cd * T.k * cut).toFixed(1))}</b>`), go('aux', id, on ? '사용 중' : lock ? `레벨 ${S.lv}에 열림` : p.main === id ? '주력으로 쓰는 중' : '연동으로 쓰기', on, on || lock || p.main === id));
    } else if (now === 'ult') {
      const L = ultsOf(p.cls), id = L.includes(this.look) ? this.look : b0.ult, U = ULTS[id], on = b0.ult === id, open = p.ultOpen(id); h = '궁극기 고르기'; grid = `<div class="grid three">${L.map((k) => cell(k, ULTS[k].name, k === id, { used: b0.ult === k, no: p.ultOpen(k) ? '' : '잠김', lock: p.ultOpen(k) ? 0 : ULTS[k].lv })).join('')}</div>`;
      info = card(U.name, U.text, num(`마나 <b>${U.mp}</b>`, `대기 <b>${Math.round(U.cd * cut)}초</b>`), go('ult', id, !open ? `레벨 ${U.lv}에 열림` : on ? '사용 중' : '궁극기로 쓰기', on, on || !open));
    } else {
      const L = skillsOf(p.cls), id = L.includes(this.look) ? this.look : p.main, S = SKILLS[id], m = S.main, on = p.main === id, lock = !p.open(id); h = '주력 스킬 고르기'; grid = `<div class="grid three">${L.map((k) => cell(k, SKILLS[k].name, k === id, { used: p.main === k, no: p.open(k) ? '' : '잠김', lock: p.open(k) ? 0 : SKILLS[k].lv })).join('')}</div>`;
      info = card(S.name, S.text, `<div class="bars">${['무리', '한 명', '거리'].map((t, i) => `<span>${t}<i role="img" aria-label="5점 중 ${FEEL[id][i]}점">${[1, 2, 3, 4, 5].map((n) => `<i class="${n <= FEEL[id][i] ? 'on' : ''}"></i>`).join('')}</i></span>`).join('')}</div>` + num(m ? `공격력 <b>${pc(m.mult)}${m.hits ? ` × ${m.hits}번` : ''}</b>` : '직업 기본 공격', m && `<b>${sec(m.t)}</b>마다`, `숙련 <b>${p.mast[id] || 0}</b>`) + (p.engraved === id ? `<p class="etch">✦ 각인: ${ENGRAVE[id]}</p>` : ''), go('main', id, on ? '사용 중' : lock ? `레벨 ${S.lv}에 열림` : '주력으로 쓰기', on, on || lock));
    }
    const top = $('#tabQuest .pick')?.scrollTop || 0;
    box.innerHTML = `<div class="saves"><span>저장한 빌드</span>${Array.from({ length: BUILDS }, (_, i) => { const m = (b0.sets[i] || b0).main, on = b0.n === i; return `<button ${on ? 'class="on" aria-pressed="true"' : `data-do="swap:${i}" aria-pressed="false" ${off}`} aria-label="빌드 ${i + 1}, 주력 ${SKILLS[m].name}">${art(m)}${i + 1}</button>`; }).join('')}${stop ? `<em>${stop}</em>` : ''}<button class="rec ${plan ? 'on' : ''}" data-do="sub:${plan ? 'main' : 'plan'}">${plan ? '내 빌드' : '추천 빌드'}</button></div><div class="both">${board}<div class="pick"><h3>${h}</h3>${grid}${info}</div></div>`; if (this.keep) { $('#tabQuest .pick').scrollTop = top; $('#tabQuest .go').scrollIntoView({ block: 'nearest' }); } this.keep = false;
  },
  talent(box, p) {
    const u = p.sk.ult, pc = (x) => Math.round(x * 100) + '%', open = p.lv >= PLAYER.ultLevel;
    const keys = KEY_LV.map((l, i) => `<h3 class="rh">핵심 특성 · 레벨 ${l} <small>${p.lv < l ? `레벨 ${l}에 하나를 고를 수 있습니다` : '셋 중 하나만 켜집니다. 무료로 바꿀 수 있고 빌드마다 따로 저장됩니다'}</small></h3><div class="cards">` + Object.entries(KEYS).filter(([, k]) => k.lv === l).map(([id, k]) => { const on = p.build[p.cls].keys[i] === id; return `<div class="tal rn ${p.lv < l ? 'none' : ''}"><i>${art(id)}</i><p><b>${k.name}</b>${k.text}</p><button data-do="key:${id}" class="${on ? 'on' : ''}" aria-pressed="${on}" ${p.lv < l || this.G.fighting() || this.G.trial.on ? 'disabled' : ''}>${on ? '선택됨' : '선택'}</button></div>`; }).join('') + '</div>').join('');
    box.innerHTML = `<div class="top"><p>남은 포인트 <b class="${p.points ? 'has' : ''}">${p.points}</b><small>레벨이 오를 때마다 1점</small></p><button data-do="reset">초기화 (무료)</button></div><div class="cards">` + Object.entries(TALENTS).map(([k, t]) => { const n = p.tal[k], max = n >= TALENT_MAX; return `<div class="tal"><i>${art('t_' + k)}</i><p><b>${t.name}</b>${t.text} <em>+${pc(p.bonus(k))}</em>${max ? '' : ` → +${pc((n + 1) * t.v)}`}<span class="pips" role="img" aria-label="${n}단계, 최대 ${TALENT_MAX}단계">${Array.from({ length: TALENT_MAX }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span></p><button data-do="learn:${k}" aria-label="${t.name} 올리기" ${p.points && !max ? '' : 'disabled'}>${max ? '최대' : '＋'}</button></div>`; }).join('') + `</div><div class="tal ult ${open ? '' : 'off'}"><i>${open ? art(u.id) : icon('lock')}</i><p><b>궁극기 · ${u.name}</b>${open ? `E로 사용 · 스킬 화면에서 변경 · 마나 ${u.mp} · 재사용 ${Math.round(p.cds.ult.max)}초` : `레벨 ${PLAYER.ultLevel}에 해금됩니다`}</p></div>` + keys;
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
