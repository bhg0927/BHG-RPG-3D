// 처음 하는 사람을 위한 조작 안내와, 상황에 맞춰 한 번씩만 뜨는 도움말
import { $, show } from './ui.js';
import { input, isTouch } from './input.js';
import { PLAYER, FORTS, TREASURES, RIDE_STAGE } from './data.js';
import { angDiff, dist2 } from './util.js';
import { sfx } from './audio.js';
import { withIcons } from './icons.js';
const k = (pc, touch) => (isTouch ? touch : pc);
const STEPS = [
  { text: k('W A S D로 걸어 보세요', '화면 왼쪽을 끌어 걸어 보세요'), init: (s, g) => { s.x = g.player.pos.x; s.z = g.player.pos.z; }, ok: (s, g) => dist2(s, g.player.pos) > 3 },
  { text: k('마우스를 움직여 주위를 둘러보세요', '화면 오른쪽을 끌어 주위를 둘러보세요'), init: (s) => { s.y = input.yaw; s.n = 0; }, ok: (s) => { s.n += Math.abs(angDiff(s.y, input.yaw)); s.y = input.yaw; return s.n > 1; } },
  { text: k('좌클릭으로 공격하세요. 누르고 있으면 이어서 공격합니다', '오른쪽 아래 큰 버튼으로 공격하세요. 누르고 있으면 이어집니다'), ok: (s, g) => ['attack', 'shoot', 'main'].includes(g.player.state) },
  { text: k('Space로 구르세요. 구르는 동안에는 맞지 않습니다', '{dodge} 버튼으로 구르세요. 구르는 동안에는 맞지 않습니다'), ok: (s, g) => g.player.state === 'dodge' },
  { text: '지도의 노란 ◆ 표시를 따라가 촌장 에단과 이야기하세요', ok: (s, g) => g.st.stage > 0 },
];
const near = (g, kind) => g.enemies.some((e) => e.kind === kind && !e.dead && dist2(e.pos, g.player.pos) < 13);
const TIPS = [
  ['dodge', '적이 붉게 번쩍이면 곧 공격합니다. 맞기 직전에 구르면 완벽 회피가 되어 적이 느려집니다', (g) => g.enemies.some((e) => !e.dead && e.state === 'windup' && dist2(e.pos, g.player.pos) < 6)],
  ['skill', '공격하고 있으면 연동 스킬이 저절로 나갑니다. 공격 버튼에 붙은 작은 그림이 연동 스킬입니다', (g) => (g.player.subN || 0) >= 2],
  ['build', k('C를 누르면 주력과 연동 스킬을 바꾸고 추천 빌드를 볼 수 있습니다', '가방 → 스킬에서 주력과 연동 스킬을 바꾸고 추천 빌드를 볼 수 있습니다'), (g) => g.st.stage >= 1 && g.st.kills >= 4 && !g.fighting()],
  ['rune', k('룬을 얻었습니다. C를 누르고 빈 룬 칸에 끼우세요', '룬을 얻었습니다. 가방 → 스킬에서 빈 룬 칸을 누르세요'), (g) => g.player.slots > 0 && Object.keys(g.player.runes).length > 0 && !g.player.worn.length && !g.fighting()],
  ['dry', '마나가 바닥나면 룬이 잠시 꺼집니다. 공격은 계속되고, 마나가 25% 차면 다시 켜집니다', (g) => !g.player.runesOn],
  ['sprint', '전투 중이 아닐 때 계속 달리면 저절로 빨라집니다. 강물에서는 느려지니 다리로 건너세요', (g) => g.player.dashK > 0.9],
  ['potion', k('체력이 낮습니다. R로 물약을 마시세요', '체력이 낮습니다. {potion} 버튼으로 물약을 마시세요'), (g) => g.player.hp < g.player.maxHp * 0.45 && g.player.potions > 0 && !g.player.dead],
  ['bag', k('장비를 얻었습니다. I로 가방을 열어 착용하세요', '장비를 얻었습니다. {bag} 버튼으로 가방을 열어 착용하세요'), (g) => g.player.bag.length > 0],
  ['talent', k('특성 포인트를 얻었습니다. T로 특성을 올리세요', '특성 포인트를 얻었습니다. {bag} → 특성에서 올리세요'), (g) => g.player.points > 0 || g.player.keyFree > 0],
  ['wolf', '늑대가 웅크리면 앞의 붉은 길에서 벗어나세요. 빗나가면 한동안 지쳐 있습니다', (g) => near(g, 'wolf')],
  ['golem', '골렘은 앞쪽 공격을 막습니다. 뒤로 돌거나, 땅을 내려친 직후를 노리세요', (g) => near(g, 'golem')],
  ['beetle', '딱정벌레는 쓰러뜨려도 곧 터집니다. 적 무리 가까이에서 터뜨리면 함께 날아갑니다', (g) => near(g, 'beetle')],
  ['scorpion', '전갈은 땅속으로 다가옵니다. 붉은 원이 보이면 바로 피하세요', (g) => near(g, 'scorpion')],
  ['shade', '별그림자가 사라지면 곧 등 뒤에 나타납니다. 붉은 원에서 굴러 벗어나세요', (g) => near(g, 'shade')],
  ['sentinel', '파수기가 조준할 때 때리면 공격이 끊깁니다. 멀면 붉은 선 밖으로 비키세요', (g) => near(g, 'sentinel')],
  ['fort', '깃발이 꽂힌 야영지입니다. 적을 모두 쓰러뜨리면 되찾아 보상을 받고, 모닥불에서 쉴 수 있습니다', (g) => FORTS.some((f, i) => !g.explore.mine(i) && dist2(f, g.player.pos) < 20)],
  ['dig', '땅에서 무언가 반짝입니다. 가까이 가서 파헤쳐 보세요', (g) => TREASURES.some((t, i) => !g.explore.has('dig', i) && dist2(t, g.player.pos) < 26)],
  ['horse', k('말을 빌렸습니다. G로 타고 내립니다. 공격하면 저절로 내립니다', '말을 빌렸습니다. {horse} 버튼으로 타고 내립니다. 공격하면 저절로 내립니다'), (g) => g.st.stage >= RIDE_STAGE && g.inField && !g.fighting()],
  ['portal', k('V를 누르면 마을로 가는 포탈이 열립니다. 볼일을 마치면 이 자리로 돌아올 수 있습니다', '{portal} 버튼으로 마을 포탈을 엽니다. 볼일을 마치면 이 자리로 돌아올 수 있습니다'), (g) => !g.fighting() && !g.portal.why() && g.st.stage >= 1 && (g.player.bag.length >= 8 || g.player.potions < 1 || g.st.kills >= 12)],
  ['dummy', '허수아비를 때리면 초당 피해가 나옵니다. 빌드를 바꿔 가며 비교해 보세요. 작은 허수아비는 처치 효과를 시험할 때 씁니다', (g) => g.yard.near(7)],
  ['map', k('M으로 전체 지도를 열면 마을로 바로 돌아갈 수 있습니다', '{bag} → 지도에서 마을로 바로 돌아갈 수 있습니다'), (g) => g.st.stage >= 2],
  ['ult', k('궁극기가 열렸습니다. E나 오른쪽 클릭으로 사용하세요', '궁극기가 열렸습니다. 금색 테두리 버튼으로 사용하세요'), (g) => g.player.lv >= PLAYER.ultLevel],
];
export const guide = {
  text: '', left: 0, step: -1,
  init(g) { this.g = g; $('#guide button').onclick = () => { g.st.tut = STEPS.length; this.say(''); sfx('ui'); }; },
  // 이미 진행한 저장에서는 새 도움말(완벽 회피)만 보여 준다
  load() { const st = this.g.st; st.tips ||= {}; st.tut ??= st.stage > 0 ? STEPS.length : 0; if (st.stage > 1) for (const [id] of TIPS) if (!['dodge', 'skill', 'build', 'portal', 'dummy', 'rune', 'dry', 'map', 'sprint', 'wolf', 'golem', 'beetle', 'scorpion', 'shade', 'sentinel', 'horse', 'fort', 'dig'].includes(id)) st.tips[id] = 1; this.step = -1; this.left = 0; this.say(''); },
  say(t, skip = false) { if (t !== this.text) { this.text = t; $('#guide span').innerHTML = withIcons(t); show('#guide', !!t); } show('#guide button', skip); },
  update(dt) {
    const g = this.g, st = g.st;
    if (st.tut < STEPS.length) { const s = STEPS[st.tut]; if (this.step !== st.tut) { this.step = st.tut; this.s = {}; s.init?.(this.s, g); this.say(s.text, true); } if (s.ok(this.s, g)) { st.tut++; this.say(''); sfx('quest'); g.save(); } return; }
    if (this.left > 0) { this.left -= dt; if (this.left <= 0) this.say(''); return; }
    if (this.text) this.say(''); if (g.boss.active) return; for (const [id, text, when] of TIPS) if (!st.tips[id] && when(g)) { st.tips[id] = 1; this.say(text); this.left = 6; return; }
  },
};
