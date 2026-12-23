// 전체 지도: 양피지 위에 길·물·숲을 그리고 그림 표식과 이름을 얹는다. 창을 열 때 한 번만 그린다
import { ISLES, BRIDGES as SPANS } from './star.js';
import { VILLAGE, ARENA, CRYPT, SNOW, SEALS, TRIAL, inTrial, FIRE, VENTS, inFire, STAR, LAMPS, inStar, ALTAR, NEST, inSnow, inDungeon, CRYPT_AT, FIELD, REGION as WILDS, FARM, HILL, LAKE, FOREST, OLDTOWN, STONES, FORTS, CHAMPS } from './data.js';
import { ROADS, BRIDGES, roadDist, riverZ, riverDist } from './field.js';
import { FIRE_ROADS, fireRoad, lavaAt } from './fire.js';
import { SNOW_ROADS, snowRoad } from './snow.js';
import { rng } from './util.js';
const INK = '#4a2f18', T = Math.PI * 2;
// 표식: 64×64 좌표의 면 [모양, 색]. 모두 먹색 테두리를 두른다
const GLYPH = {
  town: [['M4 58V36L18 24L32 36V58Z', '#e8d0a0'], ['M1 38L18 20L35 38Z', '#b5442f'], ['M30 58V30L46 14L62 30V58Z', '#f3e0b6'], ['M26 32L46 9L64 32Z', '#8f3324'], ['M42 58V44H50V58Z', '#6b4325']],
  camp: [['M32 10L60 56H4Z', '#d9a45c'], ['M32 10L60 56H32Z', '#b07c3c'], ['M32 30L42 56H22Z', '#4a2f18']],
  tomb: [['M10 58V28C10 2 54 2 54 28V58Z', '#a79db5'], ['M20 58V32C20 14 44 14 44 32V58Z', '#3d3350']],
  ruin: [['M6 58V18H16V26H24V14H34V30H42V22H52V58Z', '#8a8078'], ['M26 58V44C26 36 38 36 38 44V58Z', '#3a322c'], ['M2 58H62V63H2Z', '#6b625a']],
  altar: [['M32 4L44 24L32 44L20 24Z', '#b48af0'], ['M32 4L44 24L32 44Z', '#7d55c4'], ['M10 48H54L58 60H6Z', '#8b8499']],
  gate: [['M8 60V26C8 -6 56 -6 56 26V60H44V28C44 12 20 12 20 28V60Z', '#6d78b8'], ['M20 60V28C20 12 44 12 44 28V60Z', '#cfe0ff']],
  nest: [['M32 12C44 12 48 28 44 40H20C16 28 20 12 32 12Z', '#e0704a'], ['M4 38L14 46L22 38L32 47L42 38L50 46L60 38L50 60H14Z', '#7a5230']],
  cart: [['M6 20H54V40H6Z', '#b07c3c'], ['M6 20C10 4 50 4 54 20Z', '#efe0ba'], ['M17 36a10 10 0 1 0 .1 0Z', '#5a3a1e'], ['M43 36a10 10 0 1 0 .1 0Z', '#5a3a1e']],
  seal: [['M32 2L48 26L32 62L16 26Z', '#a8e2ff'], ['M32 2L48 26L32 62Z', '#4e9fd6']],
  vent: [['M32 3C36 18 54 24 50 44C48 56 40 62 32 62C22 62 13 54 14 42C15 32 24 30 22 18C30 22 32 14 32 3Z', '#e8552e'], ['M33 30C36 38 43 42 40 51C38 57 34 59 31 59C26 59 22 54 24 48C26 43 31 40 33 30Z', '#ffc05a']],
  lamp: [['M22 60L26 24H38L42 60Z', '#cfd6ea'], ['M22 10H42V24H22Z', '#ffd873'], ['M18 10L32 0L46 10Z', '#5a5f96']],
  crown: [['M6 52V18L20 32L32 8L44 32L58 18V52Z', '#e9bd63'], ['M6 46H58V56H6Z', '#a87527']],
  flag: [['M16 4H22V62H16Z', '#5a3a1e'], ['M22 6L54 17L22 30Z', '#3f86cf']],
  pine: [['M32 4L54 42H10Z', '#7d9466'], ['M28 42H36V58H28Z', '#8a6a45']],
  hill: [['M2 56L24 12L40 38L48 28L62 56Z', '#b39a72'], ['M24 12L40 38L36 56H22Z', '#93794f']],
  snowcap: [['M2 56L24 12L40 38L48 28L62 56Z', '#9db2c0'], ['M24 12L33 27L26 32L20 27L16 28Z', '#f6fbfd']],
  snow: [['M32 4L54 42H10Z', '#b9cfdc'], ['M28 42H36V58H28Z', '#8a7a70']],
  fort: [['M6 60V20L14 10L22 20V60Z', '#a8683c'], ['M24 60V16L32 6L40 16V60Z', '#c08048'], ['M42 60V20L50 10L58 20V60Z', '#8d5a36']],
  skull: [['M10 28L18 8H46L54 28L48 42H16Z', '#f4ead2'], ['M20 42H44V56H20Z', '#ddd1b3'], ['M17 24L28 27L25 36L17 34Z', '#8f2430'], ['M47 24L36 27L39 36L47 34Z', '#8f2430']],
  bridge: [['M2 26C20 10 44 10 62 26V42H54C54 28 38 26 38 42H26C26 26 10 28 10 42H2Z', '#cbbd9f']],
  tower: [['M20 60V22H44V60Z', '#a9a4b4'], ['M14 8H22V14H28V8H36V14H42V8H50V24H14Z', '#c6c2d0'], ['M28 60V46H36V60Z', '#4a4055']],
  rock: [['M4 56L22 18L34 40L42 28L60 56Z', '#9a7566'], ['M22 18L34 40L30 56H18Z', '#7d5a4e']],
};
const P2 = {}; const path = (d) => (P2[d] ||= new Path2D(d));
// 제목, 중심 x·z, 보여 줄 폭. 넓은 지역은 걸을 수 있는 네모(land)도 함께 준다
const midZ = (a) => (a.north + a.south) / 2, HALF = (WILDS.far - WILDS.near) / 2;
const REGION = (p) => (inTrial(p) ? ['시련의 제단', TRIAL.x, TRIAL.z, 60] : inStar(p) ? ['별무덤', STAR.x, STAR.z - 13, 164] : inDungeon(p.x) ? ['잊힌 납골당', CRYPT_AT.x + 6, -58, 160] : inFire(p) ? ['잿불 협곡', FIRE.x, midZ(WILDS), 300, HALF, WILDS] : inSnow(p.x) ? ['서리 고개', SNOW.x, midZ(WILDS), 300, HALF, WILDS] : ['새벽 들판', 0, midZ(FIELD), 350, FIELD.x, FIELD]);
// 보여 줄 장소: [x, z, 표식, 이름, 끝난 곳]. 아직 이야기에 나오지 않은 곳은 넣지 않는다
// 표식이 빈 곳은 이름만 쓴다. 넓은 지역에서는 가 본 곳만 보여 준다
function places(p, G) {
  const st = G.st, n = st.stage, has = (k, i) => (st[k] || []).includes(i), ex = G.explore;
  if (inTrial(p)) return [[TRIAL.exit.x, TRIAL.exit.z, 'gate', '나가는 문']];
  if (inStar(p)) return [[STAR.camp.x, STAR.camp.z, 'camp', '별무덤 야영지'], [STAR.arena.x, STAR.arena.z, 'crown', '빈 옥좌'], [STAR.exit.x + 3, STAR.exit.z + 2, 'gate', ''], ...LAMPS.map((q, i) => [q.x, q.z, 'lamp', has('lamps', i) ? '켜진 등대' : '꺼진 등대', !has('lamps', i)])];
  if (inDungeon(p.x)) return [];
  const at = (q, id, name, dim) => [q.x, q.z, id, name, dim], reg = inFire(p) ? 'fire' : inSnow(p.x) ? 'snow' : 'field';
  const L = reg === 'fire' ? [at(FIRE.camp, 'camp', '협곡 야영지'), at(FIRE.arena, 'rock', '분화구'), ...VENTS.map((q, i) => at(q, 'vent', has('vents', i) ? '부서진 심장' : '용암 심장', has('vents', i))), at(FIRE.mine, 'tomb', '버려진 갱도'), at(FIRE.pool, '', '용암 호수'), at(FIRE.peak, '', '재의 봉우리'), at(FIRE.pillars, '', '기둥 바위 숲')]
    : reg === 'snow' ? [at(SNOW.camp, 'camp', '서리 야영지'), at(SNOW.arena, 'crown', '얼음 궁정'), ...SEALS.map((q, i) => at(q, 'seal', has('seals', i) ? '부서진 봉인' : '서리 봉인', has('seals', i))), at(SNOW.tower, 'tower', '눈 덮인 망루'), at(SNOW.lake, '', '얼어붙은 호수'), at(SNOW.wood, '', '늑대 숲'), at(SNOW.crystal, '', '수정 벌판')]
      : [[VILLAGE.x, VILLAGE.z + 6, 'town', '새벽 마을'], at(CRYPT, 'tomb', '잊힌 납골당'), at(ARENA, 'ruin', '북쪽 폐허'), at(NEST, 'nest', '비룡 둥지'), at(OLDTOWN, 'ruin', '불탄 마을', true), ...(n >= 5 ? [[ALTAR.x - 13, ALTAR.z - 4, 'altar', '시련의 제단']] : []), ...(n >= 20 ? [[STAR.gate.x + 14, STAR.gate.z, 'gate', '별의 문']] : []), ...BRIDGES.map((q) => at(q, 'bridge', '')), at(FARM, '', '황금 밀밭'), at(HILL, '', '바람 언덕'), at(LAKE, '', '거울 호수'), at(FOREST, '', '속삭이는 숲'), at(STONES, '', '고대 돌무리')];
  FORTS.forEach((f, i) => { if (f.reg === reg) L.push(at(f, 'fort', f.fort, ex.mine(i))); });
  CHAMPS.forEach((c, i) => { if (Math.abs(c.x - (reg === 'fire' ? FIRE.x : reg === 'snow' ? SNOW.x : 0)) < 110) L.push(at(c, 'skull', c.name, has('champs', i))); });
  return L.filter(([x, z]) => ex.seen({ x, z }));
}
export function bigMap(cv, G, yaw) {
  const p = G.player.pos, [title, cx, cz, span, half, land] = REGION(p), css = cv.clientWidth || 480, u = Math.min(devicePixelRatio || 1, 2), S = (cv.width = cv.height = Math.round(css * u)), c = cv.getContext('2d'), k = S / span, X = (x) => (x - cx) * k + S / 2, Y = (z) => (z - cz) * k + S / 2, R = rng(span + title.length * 7);
  const dun = inDungeon(p.x), star = inStar(p), trial = inTrial(p), fire = land && inFire(p), snow = land && inSnow(p.x), icon = Math.max(20, Math.min(land ? 30 : 38, css * (land ? 0.062 : 0.075))) * u, ex = G.explore, known = (q) => !land || ex.seen(q), font = Math.max(12, Math.min(15, css * 0.031)) * u;
  // 종이
  const tone = star ? ['#cfc6dc', '#a79bc4'] : fire ? ['#efd2aa', '#cf9a6c'] : snow ? ['#e9ebe2', '#bccad0'] : dun || trial ? ['#dfcfb4', '#ab987f'] : ['#f0dfb4', '#d3b67c'], g = c.createRadialGradient(S / 2, S / 2, S * 0.2, S / 2, S / 2, S * 0.74); g.addColorStop(0, tone[0]); g.addColorStop(1, tone[1]); c.fillStyle = g; c.fillRect(0, 0, S, S);
  const disc = (x, z, r, f, line) => { c.beginPath(); for (let i = 0; i <= 28; i++) { const a = (i / 28) * T, q = r * (1 + 0.05 * Math.sin(a * 5 + x) + 0.03 * Math.sin(a * 9 + z)); c.lineTo(X(x + Math.sin(a) * q), Y(z + Math.cos(a) * q)); } c.closePath(); c.fillStyle = f; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 1.6 * u; c.stroke(); } };
  for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(110,70,30,${0.02 + R() * 0.05})`; c.beginPath(); c.arc(R() * S, R() * S, (0.3 + R() * 2.4) * u * 3, 0, T); c.fill(); }
  // 꺾은선 길: 짙은 테두리, 밝은 속, 점선
  const line = (l, w, s, d = []) => { c.setLineDash(d); c.lineWidth = w; c.strokeStyle = s; c.beginPath(); for (const [x, z] of l) c.lineTo(X(x), Y(z)); c.stroke(); c.setLineDash([]); }, roads = (L) => { c.lineCap = c.lineJoin = 'round'; for (const [w, s, d] of [[5.6, '#8a6236a0', []], [3.6, '#f7e8c2', []], [0.8, '#8a6236', [2.6 * k, 3 * k]]]) for (const l of L) line(l, w * k, s, d); };
  const glyph = (id, x, y, s, dim) => { c.save(); c.translate(x - s / 2, y - s / 2); c.scale(s / 64, s / 64); if (dim) c.globalAlpha = 0.45; c.lineJoin = 'round'; c.lineWidth = 7; c.strokeStyle = INK; for (const [d] of GLYPH[id]) c.stroke(path(d)); for (const [d, f] of GLYPH[id]) { c.fillStyle = f; c.fill(path(d)); } c.restore(); };
  const P = places(p, G), clear = (x, z, r) => P.every(([a, b]) => Math.hypot(a - x, b - z) > r);
  const inside = (x, z, m) => Math.abs(x - cx) < half - m && z > land.north + m && z < land.south - m, near = (x, z, o, r) => Math.hypot(x - o.x, z - o.z) < r;
  const scatter = (id, n, s, ok) => { for (let i = 0; i < n; i++) { const x = cx + (R() - 0.5) * span * 0.94, z = cz + (R() - 0.5) * span * 0.94; if (clear(x, z, 15) && ok(x, z)) glyph(id, X(x), Y(z), icon * s * (0.8 + R() * 0.4)); } };
  // 지형
  if (trial) disc(TRIAL.x, TRIAL.z, TRIAL.r, '#b9a9cf', INK);
  else if (dun) { for (const pass of [0, 1]) G.dun.tiles((x, z, s) => { const o = pass ? 0 : 0.7; c.fillStyle = pass ? { path: '#cdb489', clear: '#f3e2b8', shut: '#c4492f', dark: '#9b8468' }[s] : INK; c.fillRect(X(x - 2 - o), Y(z - 2 - o), (4.06 + o * 2) * k, (4.06 + o * 2) * k); }); }
  else if (star) { c.fillStyle = '#6d5fa0'; for (let i = 0; i < 70; i++) { c.beginPath(); c.arc(R() * S, R() * S, (0.5 + R()) * u, 0, T); c.fill(); } c.lineCap = 'butt'; for (const [w, s] of [[6, INK], [4.4, '#e9d9b0']]) { c.lineWidth = w * k; c.strokeStyle = s; for (const q of SPANS) { c.beginPath(); c.moveTo(X(q.a.x), Y(q.a.z)); c.lineTo(X(q.b.x), Y(q.b.z)); c.stroke(); } } for (const s of ISLES) disc(s.x, s.z, s.r, '#f1e3bd', INK); }
  else {
    // 걸을 수 없는 산줄기는 어둡게 칠하고 봉우리를 그린다
    const net = fire ? fireRoad : snow ? snowRoad : roadDist, peak = fire ? 'rock' : snow ? 'snowcap' : 'hill', x0 = X(cx - half), x1 = X(cx + half), z0 = Y(land.north), z1 = Y(land.south);
    c.fillStyle = fire ? '#7a3f2a50' : snow ? '#6f8ca050' : '#8d7f5c58'; c.beginPath(); c.rect(0, 0, S, S); c.moveTo(x0, z0); for (let i = 0; i <= 40; i++) c.lineTo(x0 + ((x1 - x0) * i) / 40, z0 + Math.sin(i * 1.7) * 2 * k); for (let i = 0; i <= 40; i++) c.lineTo(x1 + Math.sin(i * 1.9) * 2 * k, z0 + ((z1 - z0) * i) / 40); for (let i = 40; i >= 0; i--) c.lineTo(x0 + ((x1 - x0) * i) / 40, z1 + Math.sin(i * 1.3) * 2 * k); for (let i = 40; i >= 0; i--) c.lineTo(x0 + Math.sin(i * 2.1) * 2 * k, z0 + ((z1 - z0) * i) / 40); c.fill('evenodd');
    if (fire) { const L = []; for (let x = cx - half - 2; x <= cx + half + 2; x += 2) for (let z = land.north; z <= land.south; z += 2) if (lavaAt({ x, z })) L.push([X(x), Y(z)]); for (const [o, f] of [[2.6, '#8a3a1c'], [1.8, '#f08a3c']]) { c.fillStyle = f; for (const [x, y] of L) { c.beginPath(); c.arc(x, y, o * k, 0, T); c.fill(); } } roads(FIRE_ROADS); disc(FIRE.peak.x, FIRE.peak.z, 22, '#a87a68', '#6b3f30'); disc(FIRE.arena.x, FIRE.arena.z, 16, '#b98468', INK); }
    else if (snow) { roads(SNOW_ROADS); disc(SNOW.lake.x, SNOW.lake.z, SNOW.lake.r, '#a9d6ea', '#4d7f99'); disc(SNOW.arena.x, SNOW.arena.z, 16, '#c2d6e6', '#5f7f99'); }
    else { const w = []; for (let x = cx - half; x <= cx + half; x += 4) w.push([x, riverZ(x)]); c.lineCap = 'butt'; line(w, 11 * k, '#3f7487'); line(w, 8.4 * k, '#86bccb'); roads(ROADS); disc(LAKE.x, LAKE.z, LAKE.r, '#86bccb', '#3f7487'); disc(VILLAGE.x, VILLAGE.z, 21, '#e6c88f', '#8a6236'); disc(ARENA.x, ARENA.z, 17, '#bcae9c', '#6b5a48'); disc(FARM.x, FARM.z, 15, '#ecc65c', '#a8802c'); }
    const free = (x, z) => inside(x, z, 4) && net(x, z) > 8 && !(fire ? lavaAt({ x, z }) || lavaAt({ x: x + 5, z }) || lavaAt({ x: x - 5, z }) || lavaAt({ x, z: z + 5 }) || near(x, z, FIRE.peak, 27) : snow ? near(x, z, SNOW.lake, 26) : riverDist(x, z) < 12 || near(x, z, LAKE, 23) || near(x, z, FARM, 20));
    scatter(peak, 150, 0.8, (x, z) => !inside(x, z, -5) && net(x, z) > 11); scatter(fire ? 'rock' : snow ? 'snow' : 'pine', 110, 0.55, free); if (!fire) { const wood = snow ? SNOW.wood : FOREST; for (let i = 0; i < 26; i++) { const a = R() * T, r = 5 + R() * 24, x = wood.x + Math.sin(a) * r, z = wood.z + Math.cos(a) * r; if (free(x, z) && clear(x, z, 12) && Math.abs(z - wood.z) > 6) glyph(snow ? 'snow' : 'pine', X(x), Y(z), icon * 0.62); } }
    // 안개: 아직 가 보지 않은 곳은 빈 종이로 덮는다
    c.save(); c.scale(k, k); c.translate(S / 2 / k - cx, S / 2 / k - cz); ex.cover(c, fire ? '#d6a67a' : snow ? '#cbd5d6' : '#dcc48d'); c.restore();
  }
  // 움직이는 것과 표식
  const seen = (x, z) => X(x) > 8 * u && Y(z) > 8 * u && X(x) < S - 8 * u && Y(z) < S - 8 * u, dot = (x, z, r, f) => { if (!seen(x, z)) return; c.beginPath(); c.arc(X(x), Y(z), r * u, 0, T); c.fillStyle = f; c.fill(); c.strokeStyle = '#2c1c14'; c.lineWidth = 1.2 * u; c.stroke(); };
  for (const [x, z, id, , dim] of P) if (id) glyph(id, X(x), Y(z), icon * (id === 'town' ? 1.35 : id === 'bridge' ? 0.7 : 1), dim);
  for (const w of G.found()) if ((w.field || w.reg) && land && Math.abs(w.x - cx) < half) glyph('flag', X(w.x) + icon * 0.2, Y(w.z) - icon * 0.2, icon * 0.8);
  for (const m of G.marks()) if (!m.n) dot(m.x, m.z, 4, m.c); for (const e of G.enemies) if (!e.dead && !e.boss && !(e.champ >= 0) && known(e.pos)) dot(e.pos.x, e.pos.z, land ? 2 : 2.8, '#cf3a2a'); for (const n of G.npcs) if (known(n)) dot(n.x, n.z, 3, '#ffe08a');
  // 이름: 겹치면 위·아래 가운데 빈 쪽에 쓰고, 둘 다 막히면 뺀다
  const box = [], goal = G.goal(), px = X(p.x), py = Y(p.z); box.push([px - 12 * u, py - 12 * u, px + 12 * u, py + 12 * u]); c.font = `700 ${font}px AshUI,"Malgun Gothic","Apple SD Gothic Neo",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
  const name = (t, x, y, gap, col = INK) => { const w = c.measureText(t).width / 2 + 3 * u, h = font * 0.62; x = Math.max(w + 7 * u, Math.min(S - w - 7 * u, x)); for (const d of [gap, -gap]) { const q = [x - w, y + d - h, x + w, y + d + h]; if (q[1] < 6 * u || q[3] > S - 6 * u || box.some((b) => q[0] < b[2] && q[2] > b[0] && q[1] < b[3] && q[3] > b[1])) continue; box.push(q); c.lineWidth = 4 * u; c.strokeStyle = '#fbf0d2e6'; c.strokeText(t, x, y + d); c.fillStyle = col; c.fillText(t, x, y + d); return; } };
  if (goal) { // 목표: 지도 밖이면 가장자리에 붙인다
    const m = S / 2 - 18 * u, l = Math.max(1, Math.abs(X(goal.x) - S / 2) / m, Math.abs(Y(goal.z) - S / 2) / m), x = S / 2 + (X(goal.x) - S / 2) / l, y = S / 2 + (Y(goal.z) - S / 2) / l, r = 10 * u; c.beginPath(); c.moveTo(x, y - r * 1.3); c.lineTo(x + r, y); c.lineTo(x, y + r * 1.3); c.lineTo(x - r, y); c.closePath(); c.lineWidth = 5 * u; c.strokeStyle = '#3a2a10'; c.stroke(); c.lineWidth = 2 * u; c.strokeStyle = '#fff3c4'; c.stroke(); c.fillStyle = '#ffc52e'; c.fill(); name('목표', x, y, 21 * u, '#9c2f1c');
  }
  for (const [x, z, id, t] of P) if (t) name(t, X(x), Y(z), id ? icon * (id === 'town' ? 0.95 : 0.8) : 0.01); if (dun) for (const r of G.dun.rooms()) name(r.name, X(r.x), Y(r.z), 0.01);
  c.save(); c.translate(px, py); c.rotate(Math.PI - yaw); c.scale(u, u); c.beginPath(); c.moveTo(0, -13); c.lineTo(9, 10); c.lineTo(0, 5); c.lineTo(-9, 10); c.closePath(); c.lineWidth = 5; c.strokeStyle = '#2c1c14'; c.stroke(); c.fillStyle = '#fff'; c.fill(); c.restore();
  // 테두리와 방위
  const e = c.createRadialGradient(S / 2, S / 2, S * 0.46, S / 2, S / 2, S * 0.73); e.addColorStop(0, '#5a341000'); e.addColorStop(1, '#5a341080'); c.fillStyle = e; c.fillRect(0, 0, S, S); c.strokeStyle = '#6b432599'; for (const [o, w] of [[4, 2], [8, 0.8]]) { c.lineWidth = w * u; c.strokeRect(o * u, o * u, S - o * 2 * u, S - o * 2 * u); }
  const nx = 27 * u, ny = 40 * u; c.fillStyle = INK; for (const a of [0, 1, 2, 3]) { c.save(); c.translate(nx, ny); c.rotate(a * T / 4); c.beginPath(); c.moveTo(0, (a ? -10 : -15) * u); c.lineTo(3 * u, -2 * u); c.lineTo(-3 * u, -2 * u); c.fill(); c.restore(); } c.font = `700 ${11 * u}px AshUI,sans-serif`; c.fillText('북', nx, ny - 20 * u + 1);
  return title;
}
