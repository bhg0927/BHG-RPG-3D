// 봇이 실제 입력으로 게임을 진행한다. (Playwright 필요)
// 난이도 지정: 환경 변수 RPG_DIFF=0(쉬움)·1·2(어려움). field 는 항상 보통
// 사용: node tools/smoke-test.mjs [field|crypt|snow|beast|trial|fire] [회피 성공률 0~1] [warrior|ranger|mage] [스크린샷 폴더]
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const [, , mode = 'field', skill = '0.75', cls = 'warrior', out] = process.argv, KEY = 'bhg-rpg-3d-save', errors = [];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
p.on('pageerror', (e) => errors.push(e.stack)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const ok = (c, m) => { console.log(c ? '통과' : '실패', m); if (!c) process.exitCode = 1; };
const shot = async (n) => { if (!out) return; await p.evaluate(() => __rpg.frame(1 / 60)); await p.screenshot({ path: `${out}/${n}.png` }); };
await p.addInitScript(`window.SK = ${Number(skill)}`);
const open = async () => { await p.goto(pathToFileURL(resolve('index.html')).href); await p.waitForFunction(() => window.__rpg?.mode === 'title', null, { timeout: 90000 }); await p.evaluate(() => { __rpg.manual = true; }); };
const install = () => p.evaluate(() => {
  const G = __rpg, I = G.player, held = {}, key = (c, d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c })), hold = (c, d) => { if (!!held[c] !== d) { held[c] = d; key(c, d); } }, tap = (c) => { key(c, true); key(c, false); };
  const L = (window.log = { time: 0, deaths: 0 }); let react = 0, det = 0, side = 1.4, px = 0, pz = 0, resting = false, pathT = 0; const D = (a) => Math.hypot(a.x - I.pos.x, a.z - I.pos.z);
  const val = (it) => (it ? (it.s.atk || 0) * 6 + (it.s.hp || 0) + (it.s.mp || 0) * 0.6 + (it.s.crit || 0) * 4 : 0);
  // 화면 전환(fade) 중에는 실제 시간이 필요하므로 멈추고 돌아간다
  window.bot = (sec, until) => {
    let t = 0;
    for (; t < sec && !until(); t += 1 / 60) {
      if (G.mode === 'fade') break; if (G.mode === 'story') { document.querySelector('#story').click(); continue; } if (G.mode === 'talk') { document.querySelector('#dialog').click(); continue; } if (G.mode === 'pause') document.querySelector('#resume').click(); if (G.mode === 'bag') document.querySelector('#closeBag').click();
      if (G.mode === 'dead') { L.deaths++; hold('KeyW', false); hold('KeyJ', false); document.querySelector('#revive').click(); }
      L.time += 1 / 60; for (const it of [...I.bag]) if (val(it) > val(I.eq[it.k])) I.equip(it);
      const talk = ([0, 4, 7, 12, 13, 18].includes(G.st.stage) && !G.under && !G.cold && !G.hot) || (G.st.stage === 15 && G.hot) || (G.st.stage === 9 && G.cold), foes = G.targets().filter((e) => !G.under || e.temp || e.boss); let foe = null, d = 1e9; for (const e of foes) { const k = D(e.pos); if (k < d) { d = k; foe = e; } }
      const B = G.boss, drop = G.drops.find((q) => q.item && D(q.mesh.position) < 14 && I.bag.length < 24), goal = G.goal() || (G.trial.on ? { x: 0, z: 400 } : null);
      if (!G.under && !G.trial.on && !B.active && !talk && (I.hp < I.maxHp * 0.45 && d > 9)) resting = true; if (I.hp > I.maxHp * 0.95 || G.under || G.trial.on) resting = false;
      const near = d < (G.under || G.trial.on ? 40 : 13) && !talk; let T = resting ? (G.hot ? { x: 0, z: -357 } : G.cold ? { x: -400, z: 43 } : { x: 1.2, z: 46.6 }) : near ? foe.pos : drop ? drop.mesh.position : goal || foe.pos; const end = D(T), far = I.cls !== 'warrior'; if (G.under && !near && !drop) T = G.dun.step(I.pos, T);
      let a = Math.atan2(T.x - I.pos.x, T.z - I.pos.z); if (Math.hypot(I.pos.x - px, I.pos.z - pz) < 0.02 && end > 3.5 && I.state === 'move') { det = 0.6 + Math.random() * 1.8; side = Math.random() < 0.5 ? 1.4 : -1.4; } px = I.pos.x; pz = I.pos.z; if (det > 0) { det -= 1 / 60; a += side; }
      let danger = near && d < 4.2 && foe.state === 'windup' && foe.t > foe.def.windup - 0.3; for (const s of G.shots) if (!s.friendly && D(s.mesh.position) < 2.6) danger = true;
      if (B.active) { const q = B.state, z = B.t; if (q === 'slam' && z > 0.5 && z < 1) danger = D(B.pos) < 7; if (q === 'rain') danger = Math.random() < 0.06; if (q === 'dive') danger = !B.air ? false : z > 1.2 && z < 1.6; if (q === 'breath') danger = z > 0.6 && z < 2; if (q === 'charge' && z > 0.6 && z < 1) danger = true; if (q === 'whirl' && z > 0.6 && z < 3) danger = D(B.pos) < 4.5; if (q === 'quake' && z > 0.6 && z < 1.9) danger = D(B.pos) < 11; }
      if (danger && I.cds.dodge.left <= 0 && react <= 0) { react = 1; if (Math.random() < SK) { G.input.yaw = a + 1.9; hold('KeyW', true); G.frameless(1 / 60); tap('Space'); } } react -= 1 / 60;
      if (I.state !== 'dodge') G.input.yaw = a; const use = !near && !drop && end < 2.4 && (talk || G.label);
      if (use && !resting) { hold('KeyW', false); tap('KeyF'); } else hold('KeyW', far && near ? d > 9 || det > 0 || (d < 5 && !(G.input.yaw = a + 2.6)) || d < 5 : end > (near ? 2.2 : 1));
      if (near && d < (far ? 12 : 3 + foe.r)) { hold('KeyJ', true); if (I.cds.spin.left <= 0 && I.mp > 20 && (I.cls !== 'mage' || d < 4.5)) tap('Digit1'); } else hold('KeyJ', false); if (near && (far || d > 3) && d < 11 && I.cds.wave.left <= 0 && I.mp > 32) tap('Digit2'); if (near && d < 9 && I.lv >= 5 && I.cds.ult.left <= 0 && I.mp > I.sk.ult.mp + 5) tap('Digit3'); if (I.points) I.learn(['atk', 'hp', 'crit', 'cdr', 'regen', 'ult'].find((k) => I.tal[k] < 5)); if (I.hp < I.maxHp * 0.4 && I.potions && I.cds.potion.left <= 0) tap('KeyR');
      G.frameless(1 / 60);
    }
    hold('KeyW', false); hold('KeyJ', false); return t;
  };
});
const run = async (sec, until) => { let t = 0; for (let i = 0; i < 400 && t < sec; i++) { const r = await p.evaluate(`(() => { const G = __rpg, u = () => (${until}); const t = bot(${Math.min(30, sec - t)}, u); return [t, !!u(), G.mode]; })()`); t += r[0]; if (r[1]) return true; if (r[2] === 'fade') await p.waitForTimeout(400); } return false; };
const st = () => p.evaluate(() => { const G = __rpg, I = G.player; return `[${log.time.toFixed(0)}초 · 레벨 ${I.lv} · 사망 ${log.deaths} · 체력 ${Math.round(I.hp)}/${I.maxHp} · 공격력 ${Math.round(I.atk)} · 골드 ${I.gold} · 장비 ${I.bag.length} · 위치 ${I.pos.x.toFixed(0)},${I.pos.z.toFixed(0)}]`; });
const step = async (name, sec, until, pic) => { const r = await run(sec, until); ok(r, `${name} ${await st()}`); if (pic) await shot(pic); return r; };
const load = async (s) => { if (process.env.RPG_DIFF) s.diff = Number(process.env.RPG_DIFF); await p.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, s]); await open(); await p.click('#cont'); await install(); };

await open();
if (mode === 'field') {
  await p.click('#new'); await p.click(`[data-c=${cls}]`); await p.click('#clsOk'); await p.click('#skip'); ok(await p.evaluate(() => __rpg.mode + __rpg.player.cls) === 'play' + cls, '직업 선택 ' + cls); await install();
  // 조작 안내: 이동 → 시점 → 공격 → 회피를 하면 단계가 넘어간다
  ok(await p.evaluate(() => { const G = __rpg, key = (c, d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c })), run = (n) => { for (let i = 0; i < n; i++) G.frameless(1 / 60); }; const a = []; run(5); a.push(G.st.tut); key('KeyW', 1); run(60); key('KeyW', 0); run(2); a.push(G.st.tut); G.input.yaw += 1.4; run(3); a.push(G.st.tut); key('KeyJ', 1); run(5); key('KeyJ', 0); run(60); a.push(G.st.tut); key('Space', 1); run(5); key('Space', 0); run(40); a.push(G.st.tut); return a.join(''); }) === '01234', '조작 안내 단계');
  ok(await p.evaluate(() => { const G = __rpg, I = G.player, out = []; for (const d of [0, 1, 2]) { G.st.diff = d; I.hp = I.maxHp = 100000; I.inv = 0; I.state = 'move'; I.hurt(10000, { x: 0, z: 0 }); out.push(100000 - I.hp); } G.st.diff = 1; I.inv = 0; I.mp = 0; I.dodge(); I.hurt(10, { x: 0, z: 0 }); const p = G.slowT > 0 && I.focus > 0 && I.mp > 0; I.calc(); I.hp = I.maxHp; I.mp = I.maxMp; for (let i = 0; i < 150; i++) G.frameless(1 / 60); return p && out[0] < 7000 && out[1] > 8500 && out[1] < 11500 && out[2] > 13000 && G.slowT <= 0; }), '난이도별 피해와 완벽 회피');
  await step('촌장 대화', 20, 'G.st.stage > 0'); await step('해골 5마리 처치', 120, 'G.st.stage > 1', 'field'); await step('레벨 4 달성', 300, 'G.st.stage > 2'); await step('첫 보스 조우', 120, 'G.boss.active'); await step('첫 보스 처치', 400, 'G.st.stage >= 4'); await step('촌장에게 알리기', 200, 'G.st.stage >= 5');
  const a = await p.evaluate(() => { __rpg.save(); const I = __rpg.player; return [I.lv, I.gold, I.bag.length, I.eq.weapon.n, __rpg.st.stage].join(); }); await open(); await p.click('#cont'); ok(a === await p.evaluate(() => { const I = __rpg.player; return [I.lv, I.gold, I.bag.length, I.eq.weapon.n, __rpg.st.stage].join(); }), '저장과 이어하기: ' + a);
  // 보스가 졸개를 소환한 뒤 죽어도 다시 싸울 수 있어야 한다
  ok(await p.evaluate(() => { const G = __rpg, I = G.player, B = G.morben, go = () => I.pos.set(0, 0, -60), run = (n) => { for (let i = 0; i < n; i++) { I.inv = 99; G.frameless(1 / 60); } }; B.reset(); go(); run(20); B.hp = B.maxHp * 0.6; run(900); const m = G.enemies.filter((e) => e.temp); m.forEach((e) => { e.hurt(9999, I.pos); e.t = 9; }); I.pos.set(0, 0, 0); run(5); const kept = m.length > 0 && G.enemies.includes(B) && !B.active; go(); run(20); return kept && B.active; }), '보스 재도전');
} else if (mode === 'beast') { // 새 몬스터: 무리마다 옮겨 다니며 처치하고 비룡 의뢰를 끝낸다
  await load({ v: 2, cls, lv: 7, exp: 0, potions: 5, stage: 5, kills: 5, gold: 0, side: { dragon: { n: 0 } }, bag: [], eq: { weapon: { id: 1, k: 'weapon', t: 2, r: 1, u: 1, n: '강철 장검', s: { atk: 9 } }, armor: null, ring: null } });
  for (const [kind, name, sec] of [['slime', '슬라임', 60], ['bat', '박쥐', 60], ['dragon', '비룡', 200]]) {
    await p.evaluate((k) => { const G = __rpg, e = G.enemies.find((q) => q.kind === k && !q.dead); window.foe = e; G.player.hp = G.player.maxHp; G.player.place({ x: e.home.x - 3, z: e.home.z + 9 }, 0); }, kind);
    await p.evaluate(() => { window.near0 = __rpg.goal; __rpg.goal = () => window.foe.pos; }); await step(name + ' 처치', sec, 'foe.dead', kind); await p.evaluate(() => { __rpg.goal = window.near0; });
  }
  ok(await p.evaluate(() => __rpg.st.side.dragon.n === 1), '비룡 의뢰 진행'); ok(await p.evaluate(() => { const G = __rpg, e = window.foe; G.player.place({ x: 0, z: 45 }, 0); for (let i = 0; i < 60 * 30; i++) G.frameless(1 / 60); const early = e.dead; for (let i = 0; i < 60 * 100; i++) G.frameless(1 / 60); return early && !e.dead; }), '비룡은 2분 뒤 다시 나타남');
} else if (mode === 'fire') { // 결말까지 본 저장에서 이어지는 잿불 협곡
  await load({ v: 2, cls, lv: 13, exp: 0, potions: 5, stage: 13, kills: 5, gold: 0, seals: [0, 1, 2], tal: { atk: 5, hp: 5, crit: 2 }, bag: [], eq: { weapon: { id: 1, k: 'weapon', t: 5, r: 2, u: 2, n: '별을 삼킨 장검', s: { atk: 35, crit: 4 } }, armor: { id: 2, k: 'armor', t: 4, r: 1, u: 1, n: '룬 갑옷', s: { hp: 92 } }, ring: null } });
  await step('촌장 대화', 30, 'G.st.stage >= 14'); await step('잿불 협곡 도착', 60, 'G.hot'); await step('하루와 대화', 40, 'G.st.stage >= 16');
  await p.waitForTimeout(500); await p.evaluate(() => { if (__rpg.mode === 'pause') document.querySelector('#resume').click(); });
  ok(await p.evaluate(() => { const G = __rpg, I = G.player, h = I.hp, run = () => { for (let i = 0; i < 40; i++) G.frameless(1 / 60); }; I.place({ x: 30, z: -373 }, 0); run(); const burn = I.hp < h * 0.95; I.place({ x: 0, z: -400 }, 0); I.pos.set(0, 0, -456); run(); const lock = !G.boss.active; I.hp = I.maxHp; I.place({ x: 0, z: -360 }, 0); return burn && lock; }), '용암 피해, 심장을 부수기 전에는 용이 깨어나지 않음');
  await step('용암 심장 3개 파괴', 600, 'G.st.stage >= 17', 'fire'); await step('이그니스 조우', 200, 'G.boss.active'); await step('이그니스 처치', 500, 'G.st.stage >= 18', 'ignis'); await step('두 번째 결말', 200, 'G.st.stage >= 19');
  ok(await p.evaluate(() => { const I = __rpg.player; return [...I.bag, ...Object.values(I.eq)].filter((x) => x?.r === 3).length >= 1; }), '전설 장비 획득');
} else if (mode === 'trial') { // 특성·궁극기·설정 화면과 시련의 제단
  await load({ v: 2, cls, lv: 7, exp: 0, potions: 3, stage: 5, kills: 5, gold: 0, tal: { atk: 99, hp: 'x' }, bag: [], eq: { weapon: { id: 1, k: 'weapon', t: 3, r: 1, u: 1, n: '기사단 장검', s: { atk: 12 } }, armor: { id: 2, k: 'armor', t: 2, r: 0, u: 0, n: '강철 갑옷', s: { hp: 28 } }, ring: null } });
  ok(await p.evaluate(() => { const I = __rpg.player; return I.tal.atk === 5 && I.tal.hp === 0 && I.points === 1; }), '잘못된 특성 저장값 보정');
  ok(await p.evaluate(() => { const G = __rpg, I = G.player, $ = (q) => document.querySelector(q), h = I.maxHp, a = I.atk; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyT' })); const m = G.mode === 'bag'; $('[data-do="learn:hp"]').click(); const up = I.maxHp > h && I.points === 0 && $('[data-do="learn:hp"]').disabled; $('[data-do=reset]').click(); const rs = I.points === 6 && I.atk < a && I.maxHp === h; $('#closeBag').click(); return m && up && rs; }), '특성 올리기와 초기화');
  for (const k of ['i', 'q', 't']) { await p.waitForTimeout(400); /* 마우스 잠금 해제 신호가 도착할 시간 */ await p.evaluate(() => { if (__rpg.mode === 'pause') document.querySelector('#resume').click(); }); await p.waitForTimeout(400); await p.keyboard.press(k); const m = await p.evaluate(() => __rpg.mode); await p.keyboard.press(k); ok(m === 'bag' && await p.evaluate(() => __rpg.mode !== 'bag'), `${k} 키로 창 열고 닫기`); await p.evaluate(() => { if (__rpg.mode === 'pause') document.querySelector('#resume').click(); }); }
  await p.evaluate(() => __rpg.pause()); await p.click('#quality'); await p.click('#quality'); await p.fill('#o-sfx input', '40'); const lowOk = await p.evaluate(() => !__rpg.world.sun.castShadow); await shot('pause'); await open(); ok(lowOk && await p.evaluate(() => !__rpg.world.sun.castShadow && document.querySelector('#o-sfx input').value === '40'), '설정 저장(낮은 화질·음량)'); await p.click('#cont'); await install();
  for (const c of ['warrior', 'ranger', 'mage']) ok(await p.evaluate((c) => { const G = __rpg, I = G.player, e = G.enemies.find((q) => q.kind === 'dragon'); I.setClass(c); for (const q of G.enemies) if (q !== e && q.pos.z < -20) q.pos.z = 60; e.spawn(); I.place({ x: e.pos.x - 4, z: e.pos.z + 5 }, 0); I.mp = 999; I.cds.ult.left = 0; const h = e.hp; I.set('move'); dispatchEvent(new KeyboardEvent('keydown', { code: 'Digit3' })); for (let i = 0; i < 200; i++) { I.inv = 9; G.frameless(1 / 60); } dispatchEvent(new KeyboardEvent('keyup', { code: 'Digit3' })); const n = Math.round((h - e.hp) / I.atk * 10) / 10; e.spawn(); return n > 1.5 && c + ' ' + n; }, c).then((r) => { console.log('   궁극기 피해(공격력 배수):', r); return r; }), '궁극기 ' + c);
  await p.evaluate((c) => { const G = __rpg, I = G.player; I.setClass(c); I.setTalents({}); I.mp = I.maxMp; I.hp = I.maxHp; I.cds.ult.left = 0; I.place({ x: -5, z: 28 }, 0); G.frameless(1 / 60); dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' })); G.frameless(1 / 60); dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyF' })); }, cls); await step('시련 입장', 20, 'G.trial.on');
  for (const w of [1, 3, 5]) await step(`시련 ${w}단계 돌파`, 200, `(G.st.best || 0) >= ${w} || G.mode === 'dead'`, 'trial' + w); await run(400, "G.mode === 'dead'"); await p.waitForTimeout(1500); await shot('trial-dead');
  console.log('   기록:', await p.evaluate(() => `${__rpg.st.best || 0}단계 돌파, ${__rpg.trial.wave}단계에서 종료`), await st()); ok(await p.evaluate(() => (__rpg.st.best || 0) >= 3), '3단계 이상 돌파');
  ok(await p.evaluate(() => { const G = __rpg, I = G.player; if (G.mode !== 'dead') { I.inv = 0; I.hurt(99999, I.pos); } const x = I.exp; document.querySelector('#revive').click(); return G.mode === 'play' && !G.trial.on && I.pos.z < 60 && I.exp === x && !G.enemies.some((e) => e.temp); }), '시련 종료 후 마을 복귀, 경험치 유지'); const best = await p.evaluate(() => __rpg.st.best); await open(); await p.click('#cont'); ok(best === await p.evaluate(() => __rpg.st.best), '최고 기록 저장');
} else if (mode === 'snow') {
  await load({ v: 2, cls, lv: 9, exp: 0, potions: 4, stage: 8, kills: 5, gold: 100, bag: [], eq: { weapon: { id: 1, k: 'weapon', t: 3, r: 1, u: 2, n: '기사단 장검', s: { atk: 13, crit: 4 } }, armor: { id: 2, k: 'armor', t: 3, r: 1, u: 0, n: '기사단 갑옷', s: { hp: 60, mp: 14 } }, ring: null } });
  await step('서리 고개 도착', 60, 'G.cold'); await step('세라와 대화', 40, 'G.st.stage >= 10'); ok(await p.evaluate(() => { const G = __rpg, I = G.player; I.pos.set(-400, 0, -52); for (let i = 0; i < 30; i++) { I.inv = 9; G.frameless(1 / 60); } const r = !G.boss.active; I.place({ x: -400, z: 40 }, 0); I.inv = 0; return r; }), '봉인 전에는 여왕과 싸울 수 없음');
  await step('봉인 3개 파괴', 500, 'G.st.stage >= 11', 'snow'); await step('여왕 조우', 200, 'G.boss.active'); await step('여왕 처치', 500, 'G.st.stage >= 12', 'queen'); await step('결말', 200, 'G.st.stage >= 13');
  ok(await p.evaluate(() => { const G = __rpg, I = G.player; for (const c of ['ranger', 'mage', 'warrior']) { I.setClass(c); for (const k of ['spin', 'wave']) { I.mp = 99; I.cds[k].left = 0; I.skill(k); for (let i = 0; i < 80; i++) G.frameless(1 / 60); } } return I.cls === 'warrior' && I.eq.weapon && I.hp > 0; }), '직업 변경');
} else {
  // 1차 버전 저장 파일을 그대로 불러와 이어지는지도 함께 확인한다
  await load({ v: 1, ...(cls === 'warrior' ? {} : { cls }), lv: 6, exp: 20, potions: 3, stage: 4, kills: 5 });
  await p.evaluate(() => { const I = __rpg.player; I.gold = 500; I.bag.push({ id: 1, k: 'weapon', t: 2, r: 1, u: 0, n: '강철 장검', s: { atk: 8, crit: 4 } }, { id: 2, k: 'armor', t: 2, r: 0, u: 0, n: '강철 갑옷', s: { hp: 28 } }); });
  ok(await p.evaluate(() => { const G = __rpg, I = G.player, $ = (s) => document.querySelector(s); const a0 = I.atk; G.openBag('bag', true); $('#grid .it').click(); $('[data-do=equip]').click(); const a1 = I.atk; $('[data-do=up]').click(); const a2 = I.atk, g = I.gold; $('[data-do=potion]').click(); $('#closeBag').click(); return a1 > a0 && a2 > a1 && I.gold === g - 30 && I.potions === 4 && G.mode === 'play'; }), '장비 착용·강화·물약 구매');
  ok(await p.evaluate(() => { const G = __rpg, I = G.player, N = (id) => G.npcs.find((n) => n.id === id), chat = (id) => { G.talk(N(id)); while (G.mode === 'talk') G.nextLine(); }; I.pos.set(0, 0, 45); chat('healer'); for (const h of G.herbs) { G.frameless(1 / 60); I.pos.x = h.x; I.pos.z = h.z; G.frameless(1 / 60); } const n = G.st.side.herbs.n, g = I.gold; I.pos.set(0, 0, 45); chat('healer'); return n === 5 && G.st.side.herbs.d === 1 && I.gold > g; }), '의뢰 수락·채집·보상');
  await step('촌장 대화', 60, 'G.st.stage >= 5'); await step('납골당 입장', 200, 'G.under'); await step('뼈의 회랑', 200, "G.dun.cleared('hall')", 'crypt'); await step('예배당', 200, "G.dun.cleared('chapel')"); await step('파수병의 방', 200, "G.dun.cleared('barracks')"); await step('샘 도달', 120, 'G.dun.checkpoint'); await step('파수꾼 조우', 100, 'G.boss.active'); await step('파수꾼 처치', 400, 'G.st.stage >= 7', 'guardian'); await step('귀환 후 보고', 300, 'G.st.stage >= 8');
  ok(await p.evaluate(() => { const G = __rpg, I = G.player; G.dun.reset(); I.place({ x: 400, z: -24 }, 0); for (let i = 0; i < 90; i++) G.frameless(1 / 60); I.inv = 0; I.hurt(99999, { x: 0, z: 0 }); const d = G.mode === 'dead'; document.querySelector('#revive').click(); return d && G.under && G.mode === 'play' && G.dun.state.hall.s === 'idle' && !G.enemies.some((e) => e.temp); }), '납골당 사망 후 재도전');
}
ok(!errors.length, '콘솔 오류 없음'); if (errors.length) console.log(errors.slice(0, 5)); await b.close();
