// 가방 · 대장간 · 의뢰 화면
import { $, show, toast, bigMap } from './ui.js';
import { SLOTS, RARITY, STAT, pct, stats, score, price, upCost, LEGEND_FX, FUSE, fuse, fuseSet, fuseCount, BAG_SIZE, MAX_UP, POTION_PRICE } from './items.js';
import { SIDE, STAGES, PLAYER, TALENTS, TALENT_MAX, SKILLS, RUNES, RUNE_SLOTS, RUNE_NEED, skillsOf, runeFits, TRIAL, DUEL } from './data.js';
import { input } from './input.js';
import { sfx } from './audio.js';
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
      if (act === 'swap' || act === 'rune' || act === 'main' || act === 'aux1' || act === 'aux2') { if (G.fighting() || G.trial.on) toast('전투 중에는 스킬을 바꿀 수 없습니다'); else if (act === 'swap') { p.swapBuild(); sfx('quest'); } else if (act === 'rune') { const w = p.toggleRune(arg); if (w) toast(w); else sfx('quest'); } else if (act === 'main') { const n = p.build[p.cls].runes; if (p.setMain(arg)) { sfx('quest'); const off = n.filter((r) => !p.build[p.cls].runes.includes(r)); if (off.length) toast(`${off.map((r) => RUNES[r].name).join(', ')} 룬은 맞지 않아 뺐습니다`); } } else if ( p.setAux(act === 'aux1' ? 0 : 1, arg)) sfx('quest'); }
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
    const p = this.G.player, st = this.G.st; $('#gold').textContent = `🪙 ${p.gold}`; for (const b of document.querySelectorAll('#bag [data-tab]')) b.classList.toggle('on', b.dataset.tab === this.tab); $('[data-tab=bag]').textContent = this.shop ? '대장간' : '가방'; show('#tabBag', this.tab === 'bag'); show('#tabQuest', this.tab !== 'bag'); $('[data-tab=talent]').textContent = '특성' + (p.points ? ` (${p.points})` : '');
    $('#tabQuest').classList.toggle('mapTab', this.tab === 'map');
    if (this.tab === 'map') { const G = this.G; $('#tabQuest').innerHTML = `<div><h3></h3><canvas id="big" width="560" height="560"></canvas></div><div id="wps"><h3>빠른 이동</h3>${G.waypoints().map((w) => `<button data-do="go:${w.id}" ${w.why ? 'disabled' : ''}>${w.name}${w.why ? `<small>${w.why}</small>` : ''}</button>`).join('')}<p class="note">새벽 마을은 전투 중이 아니면 언제든 갈 수 있고, 다른 곳은 모닥불 옆에서만 출발할 수 있습니다.</p></div>`; $('#tabQuest h3').textContent = bigMap($('#big'), p.pos, input.yaw, G.enemies.filter((e) => e.boss), G.npcs, G.goal(), G.dun, G.marks(), G.found()); return; }
    if (this.tab === 'skill') {
      const sec = (x) => `${+x.toFixed(2)}초`, aux = [p.sk.spin.id, p.sk.wave.id], no = this.G.trial.on ? '시련 중에는 바꿀 수 없습니다' : this.G.fighting() ? '전투 중에는 바꿀 수 없습니다' : '', off = no ? 'disabled' : '';
      const b0 = p.build[p.cls], top = $('#tabQuest').scrollTop, worn = p.worn, reg = PLAYER.mpRegen * p.C.mp * (1 + p.bonus('regen'));
      const rune = Object.entries(RUNES).map(([id, r]) => { const n = p.runes[id] || 0, lv = p.runeLv(id), fit = runeFits(id, p.main), on = b0.runes.includes(id); return `<div class="tal rn ${lv ? '' : 'none'}"><i>${r.icon}</i><p><b>${r.name}${lv ? ` ${lv}단계` : ''}</b>${r.text(r.v[Math.max(0, lv - 1)])}<small>초당 마나 ${r.mp}${lv ? (lv < 3 ? ` · 다음 단계 ${n}/${RUNE_NEED[lv]}` : ' · 최고 단계') : ''}${fit ? '' : ` · ${r.fit === 'proj' ? '투사체' : '범위'} 스킬 전용`}</small></p><button data-do="rune:${id}" class="${on ? 'on' : ''}" aria-pressed="${on}" aria-label="${r.name} 룬 ${on ? '빼기' : '끼우기'}" ${off || (!on && (!lv || !fit)) ? 'disabled' : ''}>${on ? '빼기' : lv ? '끼우기' : '없음'}</button></div>`; }).join('');
      const slots = RUNE_SLOTS.map((l, i) => { const r = b0.runes[i]; return `<p><small>룬 ${i + 1}</small>${p.lv < l ? `레벨 ${l}에 열림` : r ? `<i>${RUNES[r].icon}</i>${RUNES[r].name}` : '비어 있음'}</p>`; }).join('');
      $('#tabQuest').innerHTML = `<div class="sets">${[0, 1].map((i) => `<button ${b0.n === i ? 'class="on" aria-pressed="true"' : `data-do="swap" aria-pressed="false" ${off}`}>빌드 ${i + 1}</button>`).join('')}<span>두 가지 구성을 저장해 두고 바꿔 쓸 수 있습니다</span></div><div class="load">${[['공격', p.main], ['1번', aux[0]], ['2번', aux[1]]].map(([n, id]) => `<p><small>${n}</small><i>${SKILLS[id].icon}</i>${SKILLS[id].name}</p>`).join('')}</div>` + skillsOf(p.cls).map((id) => {
        const s = SKILLS[id], m = s.main, a = s.aux, b = (d, on, t) => `<button data-do="${d}:${id}" class="${on ? 'on' : ''}" aria-pressed="${on}" ${off}>${t}</button>`;
        return `<div class="tal sk"><i>${s.icon}</i><p><b>${s.name}</b>${s.text}<small>${m ? `주력: 공격력 ${Math.round(m.mult * 100)}%, ${sec(m.t)}마다` : '직업 기본 공격 · 주력 전용'}${a ? `<br>보조: 공격력 ${Math.round(a.mult * 100)}%${a.hits ? ` × ${a.hits}번` : ''}, 재사용 ${sec(a.cd * (p.cds.ult.max / p.sk.ult.cd))}, 마나 ${a.mp}` : ''}</small></p><span>${b('main', p.main === id, '주력')}${a ? b('aux1', aux[0] === id, '1번') + b('aux2', aux[1] === id, '2번') : ''}</span></div>`;
      }).join('') + `<h3 class="rh">주력에 끼우는 룬</h3><div class="load">${slots}</div><p class="note">${worn.length ? `공격하는 동안 초당 마나 ${p.runeCost}을 쓰고 ${reg.toFixed(1)}이 찹니다. 바닥나면 룬만 잠시 꺼집니다.` : '룬은 정예 몬스터, 보스, 상자, 시련의 제단에서 얻습니다. 같은 룬을 모으면 단계가 저절로 오릅니다.'}</p><div class="runes">${rune}</div><p class="note">${no || '주력은 공격 버튼을 누르고 있으면 계속 나갑니다. 마나와 대기 시간이 없는 대신 보조로 쓸 때보다 작습니다.'}</p>`; $('#tabQuest').scrollTop = top; return;
    }
    if (this.tab === 'talent') { const u = p.sk.ult, pc = (x) => Math.round(x * 100) + '%'; $('#tabQuest').innerHTML = `<div class="tal"><i>${u.icon}</i><p><b>궁극기 · ${u.name}</b>${p.lv < PLAYER.ultLevel ? `레벨 ${PLAYER.ultLevel}에 해금됩니다` : `3번 칸으로 사용 · 마나 ${u.mp} · 재사용 ${Math.round(p.cds.ult.max)}초`}</p></div>` + Object.entries(TALENTS).map(([k, t]) => `<div class="tal"><i>${t.icon}</i><p><b>${t.name} ${p.tal[k]}/${TALENT_MAX}</b>${t.text} +${pc(p.bonus(k))}${p.tal[k] < TALENT_MAX ? ` → +${pc((p.tal[k] + 1) * t.v)}` : ''}</p><button data-do="learn:${k}" aria-label="${t.name} 올리기" ${p.points && p.tal[k] < TALENT_MAX ? '' : 'disabled'}>＋</button></div>`).join('') + `<p class="note">남은 포인트 ${p.points} · 레벨이 오를 때마다 1점을 얻습니다 <button data-do="reset">초기화 (무료)</button></p>`; return; }
    if (this.tab === 'quest') {
      const q = STAGES[st.stage]; let h = `<div><h3>${q.title}</h3>${q.text}</div>`; for (const s of SIDE) { const x = st.side[s.id]; if (x) h += `<div class="${x.d ? 'fin' : ''}"><h3>${s.title}</h3>${x.d ? '완료' : x.n >= s.need ? '완료됨 · 의뢰인에게 돌아가기' : `${s.text} (${x.n}/${s.need})`}</div>`; }
      if (st.stage >= TRIAL.unlock) h += `<div><h3>시련의 제단</h3>${st.best ? `최고 기록 ${st.best}단계` : '마을 북문 밖 제단에서 도전할 수 있습니다'}${DUEL.list.filter((b) => st.duel?.[b.id]?.r).map((b) => `<br>${b.icon} ${b.name} ${st.duel[b.id].r}단계 승리`).join('')}</div>`;
      if (!Object.keys(st.side).length) h += '<div>마을 사람들과 이야기하면 의뢰를 받을 수 있습니다.</div>'; $('#tabQuest').innerHTML = h; return;
    }
    const sel = this.sel, col = (it) => RARITY[it.r].color;
    $('#slots').innerHTML = Object.entries(SLOTS).map(([k, s]) => { const it = p.eq[k]; return `<button class="slot ${sel && sel === it ? 'sel' : ''}" ${it ? `data-do="pick:${it.id}" style="border-color:${col(it)}"` : 'disabled'}><i>${k === 'weapon' ? p.C.icon : s.icon}</i><span>${it ? nm(it) + plus(it) : s.name + ' 없음'}</span></button>`; }).join('');
    $('#sum').innerHTML = [['직업', p.C.name], ['공격력', Math.round(p.atk)], ['체력', p.maxHp], ['마나', p.maxMp], ['치명타', Math.round(p.crit * 100) + '%'], ['흡혈', +(p.ls * 100).toFixed(1) + '%'], ['이동 속도', Math.round(p.spd * 100) + '%']].map(([a, b]) => `<div>${a}<span>${b}</span></div>`).join('');
    let g = p.bag.map((it) => `<button class="it ${sel === it ? 'sel' : ''}" data-do="pick:${it.id}" aria-label="${nm(it)}" style="border-color:${col(it)}"><i>${(it.k === 'weapon' ? p.C.icon : SLOTS[it.k].icon)}</i>${score(it) > score(p.eq[it.k]) ? '<s>▲</s>' : ''}<b>${it.u ? '+' + it.u : ''}</b>${it.lock ? '<u>🔒</u>' : ''}</button>`).join(''); for (let i = p.bag.length; i < BAG_SIZE; i++) g += '<div class="it" style="opacity:.35;border:2px solid #4a4055;border-radius:8px;height:54px"></div>'; $('#grid').innerHTML = g;
    $('#shop').innerHTML = this.shop ? `<button data-do="potion" ${p.gold < POTION_PRICE || p.potions >= PLAYER.maxPotions ? 'disabled' : ''}>물약 사기 🪙${POTION_PRICE} (${p.potions}/${PLAYER.maxPotions})</button><button data-do="junk">쓰지 않는 일반 장비 모두 팔기</button>` : ''; $('#shop').innerHTML += '<button data-do="sort">정렬</button>'; if (this.shop) $('#shop').innerHTML += FUSE.map((g, r) => { const n = fuseCount(p, r); return `<button data-do="fuse:${r}" ${n < 3 || p.gold < g ? 'disabled' : ''}>${RARITY[r].name} 3개 → <span style="color:${RARITY[r + 1].color}">${RARITY[r + 1].name}</span> 🪙${g} (${n}개)</button>`; }).join('');
    const d = $('#detail'); if (this.fz !== null) { const l = fuseSet(p, this.fz); d.innerHTML = `<h3>합성 재료</h3>${l.map((x) => `<div style="color:${col(x)}">${nm(x)}${plus(x)}</div>`).join('')}<p>세 장비가 사라지고 ${RARITY[this.fz + 1].name} 장비 1개가 됩니다. 잠갔거나 지금 것보다 좋은 장비(▲)는 쓰지 않습니다.</p><div class="act"><button data-do="fuseok">합성하기 🪙${FUSE[this.fz]}</button></div>`; d.scrollIntoView({ block: 'nearest' }); return; }
    if (!sel) { d.innerHTML = `<p>${p.bag.length ? '장비를 선택하세요. ▲ 표시는 지금 착용한 것보다 좋은 장비입니다.' : '적을 쓰러뜨리거나 상자를 열면 장비를 얻습니다.'}</p>`; return; }
    const on = p.eq[sel.k] === sel, a = stats(sel), b = on || !p.eq[sel.k] ? {} : stats(p.eq[sel.k]); let h = `<h3 style="color:${col(sel)}">${nm(sel)}${plus(sel)}</h3><p>${RARITY[sel.r].name} ${SLOTS[sel.k].name}${on ? ' · 착용 중' : ''}</p>` + (sel.r === 3 ? `<p style="color:${col(sel)}">✦ ${LEGEND_FX[sel.k]}</p>` : '');
    for (const k of Object.keys(STAT)) { if (!a[k] && !b[k]) continue; const df = Math.round(((a[k] || 0) - (b[k] || 0)) * 10) / 10; h += `<div>${STAT[k]} +${val(k, a[k] || 0)}${on || !df ? '' : ` <span class="${df > 0 ? 'up' : 'dn'}">(${df > 0 ? '+' : ''}${val(k, df)})</span>`}</div>`; }
    h += `<div class="act">${on ? '<button data-do="off">해제</button>' : '<button data-do="equip">착용</button>'}<button data-do="lock">${sel.lock ? '🔒 잠금 풀기' : '🔓 잠그기'}</button>`; if (this.shop) { h += sel.u < MAX_UP ? `<button data-do="up" ${p.gold < upCost(sel) ? 'disabled' : ''}>강화 +${sel.u + 1} 🪙${upCost(sel)}</button>` : '<button disabled>최대 강화</button>'; if (!on) h += `<button data-do="sell" ${sel.lock ? 'disabled' : ''}>${sel.lock ? '잠긴 장비는 팔 수 없음' : this.sure === sel.id ? `${RARITY[sel.r].name} 장비입니다. 정말 팔기` : `팔기 🪙${price(sel)}`}</button>`; } else h += '<p>강화와 판매는 대장장이 브란에게서 할 수 있습니다.</p>'; d.innerHTML = h + '</div>';
  },
};
