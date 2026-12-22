// 봇이 실제 입력으로 대화 → 사냥 → 레벨업 → 보스 처치까지 진행한다. 
// 사용: node tools/smoke-test.mjs [스크린샷 폴더|-] [회피 성공률 0~1]  (Playwright 필요)
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const out = process.argv[2] === '-' ? '' : process.argv[2], SK = Number(process.argv[3] ?? 0.75); const errors = [];
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 1100, height: 620 } });
p.on('pageerror', (e) => errors.push(e.stack)); p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
const ok = (c, m) => { console.log(c ? '통과' : '실패', m); if (!c) process.exitCode = 1; };
const shot = (n) => out && p.screenshot({ path: `${out}/${n}.png` });
const open = async () => { await p.addInitScript(`window.SK = ${SK}`); await p.goto(pathToFileURL(resolve('index.html')).href); await p.waitForFunction(() => window.__rpg?.mode === 'title', null, { timeout: 90000 }); await p.evaluate(() => { __rpg.manual = true; }); };
await open(); ok(true, '타이틀 로드'); await shot('t1-title');
await p.click('#new'); ok(await p.evaluate(() => __rpg.mode) === 'play', '새로 시작');
await p.evaluate(() => {
  const key = (c, d) => dispatchEvent(new KeyboardEvent(d ? 'keydown' : 'keyup', { code: c })); const G = __rpg; let held = {}; const hold = (c, d) => { if (!!held[c] !== d) { held[c] = d; key(c, d); } }; const tap = (c) => { key(c, true); key(c, false); };
  const I = G.player; window.botLog = { deaths: 0, total: 0 }; let react = 0;
  // 봇: 사람처럼 0.25초 반응 지연을 두고 회피한다
  window.bot = (sec, skill = 0.75, until = () => false) => { let t = 0; for (; t < sec && !until(); t += 1 / 60, botLog.total += 1 / 60) {
    if (G.mode === 'talk') { document.querySelector('#dialog').click(); continue; } if (G.mode === 'pause') { document.querySelector('#resume').click(); }
    if (G.mode === 'dead') { botLog.deaths++; document.querySelector('#revive').click(); hold('KeyW', false); }
    const goal = G.goal(); let foe = null, d = 1e9; for (const e of G.targets()) { const k = Math.hypot(e.pos.x - I.pos.x, e.pos.z - I.pos.z); if (k < d) { d = k; foe = e; } }
    const talk = G.st.stage === 0, rest = !talk && !G.boss.active && I.hp < I.maxHp * 0.45 && d > 9 || (window.resting && I.hp < I.maxHp * 0.95); window.resting = rest; const T = rest ? { x: 1.2, z: 47 } : talk ? goal : d < 13 ? foe.pos : goal || foe.pos;
    let a = Math.atan2(T.x - I.pos.x, T.z - I.pos.z); const dt = Math.hypot(T.x - I.pos.x, T.z - I.pos.z);
    if (window.px !== undefined && Math.hypot(I.pos.x - px, I.pos.z - pz) < 0.02 && dt > 4 && I.state === 'move') window.det = 0.6; px = I.pos.x; pz = I.pos.z; if (window.det > 0) { det -= 1 / 60; a += 1.2; }
    let danger = d < 4.2 && foe.state === 'windup' && foe.t > foe.def.windup - 0.3; if (G.boss.active) for (const s of G.shots) if (!s.friendly && Math.hypot(s.mesh.position.x - I.pos.x, s.mesh.position.z - I.pos.z) < 2.6) danger = true; if (G.boss.active && G.boss.state === 'slam' && G.boss.t > 0.5 && G.boss.t < 1) { danger = d < 7; } if (G.boss.active && G.boss.state === 'rain') { danger = Math.random() < 0.06; }
    if (danger && I.cds.dodge.left <= 0) { if (react <= 0) { react = 1; if (Math.random() < skill) { G.input.yaw = a + 1.9; hold('KeyW', true); G.frameless(1 / 60); tap('Space'); } } } react -= 1 / 60;
    if (I.state !== 'dodge') G.input.yaw = a;
    if (talk && dt < 2.4) { hold('KeyW', false); tap('KeyF'); } else hold('KeyW', dt > (rest ? 1.5 : 2.2));
    if (!talk && !rest && d < 3) { hold('KeyJ', true); if (I.cds.spin.left <= 0) tap('Digit1'); } else hold('KeyJ', false); if (!rest && d > 3 && d < 11 && I.cds.wave.left <= 0 && I.mp > 32) tap('Digit2'); if (I.hp < I.maxHp * 0.4 && I.potions && I.cds.potion.left <= 0) tap('KeyR');
    G.frameless(1 / 60); } hold('KeyW', false); hold('KeyJ', false); return t; };
});
const st = () => p.evaluate(() => ({ stage: __rpg.st.stage, kills: __rpg.st.kills, lv: __rpg.player.lv, hp: Math.round(__rpg.player.hp), pots: __rpg.player.potions, x: +__rpg.player.pos.x.toFixed(1), z: +__rpg.player.pos.z.toFixed(1), ...botLog }));
await p.evaluate(() => bot(20, SK, () => __rpg.st.stage > 0)); ok((await st()).stage === 1, '촌장 대화'); 
await p.evaluate(() => bot(40, SK, () => __rpg.st.kills > 0)); await p.evaluate(() => bot(6, SK, () => __rpg.player.state === 'attack' && __rpg.player.fired)); await p.evaluate(() => __rpg.frame(1 / 60)); await shot('t2-combat');
let t = await p.evaluate(() => bot(240, SK, () => __rpg.st.stage > 1)); console.log(t.toFixed(0) + '초', await st()); ok((await st()).stage >= 2, '해골 5마리 처치');
t = await p.evaluate(() => bot(900, SK, () => __rpg.st.stage > 2)); console.log(t.toFixed(0) + '초', await st()); ok((await st()).stage === 3, '레벨 4 달성'); await p.evaluate(() => __rpg.frame(1 / 60)); await shot('t3-field');
t = await p.evaluate(() => { __rpg.player.hp = __rpg.player.maxHp; return bot(300, SK, () => __rpg.boss.active); }); ok(await p.evaluate(() => __rpg.boss.active), '보스 조우 ' + t.toFixed(0) + '초');
await p.evaluate(() => bot(25, SK, () => __rpg.boss.state === 'slam' && __rpg.boss.t > 0.6)); await p.evaluate(() => { __rpg.input.pitch = 0.42; __rpg.frame(1 / 60); }); await shot('t4-boss');
await p.evaluate(() => bot(25, SK, () => __rpg.boss.state === 'rain' && __rpg.boss.t > 1.3)); await p.evaluate(() => __rpg.frame(1 / 60)); await shot('t5-rain');
t = await p.evaluate(() => bot(240, SK, () => __rpg.st.stage === 4)); console.log(t.toFixed(0) + '초', await st()); ok((await st()).stage === 4, '보스 처치');
const before = await st(); await p.evaluate(() => __rpg.save()); await open(); ok(await p.isVisible('#cont'), '저장 확인'); await p.click('#cont'); const after = await st().catch(() => p.evaluate(() => ({ stage: __rpg.st.stage, lv: __rpg.player.lv }))); ok(after.stage === before.stage && after.lv === before.lv, '이어하기 복원');
await p.evaluate(() => { __rpg.player.inv = 0; __rpg.player.hurt(9999, { x: 0, z: 0 }); }); await p.waitForSelector('#revive', { state: 'visible' }); await p.click('#revive'); ok(await p.evaluate(() => __rpg.mode === 'play' && __rpg.player.hp > 0), '사망 후 부활');
// 회귀: 보스전 도중 죽어도 보스가 사라지지 않고 다시 싸울 수 있어야 한다
ok(await p.evaluate(() => { const G = __rpg, I = G.player, B = G.boss; B.reset(); const go = () => I.pos.set(0, 0, -60), run = (n) => { for (let i = 0; i < n; i++) G.frameless(1 / 60); };
  go(); run(20); I.inv = 99; B.hp = B.maxHp * 0.6; run(900); const m = G.enemies.filter((e) => e.summoned); m.forEach((e) => e.hurt(9999, I.pos)); m.forEach((e) => { e.t = 9; }); I.pos.set(0, 0, 0); run(5); const kept = m.length > 0 && G.enemies.includes(B) && !B.active; go(); run(20); return kept && B.active; }), '보스 재도전 가능');
ok(!errors.length, '콘솔 오류 없음'); if (errors.length) console.log(errors.slice(0, 5)); await b.close();
