// ── 밸런스 수치는 모두 이 파일에서 조정 ──
// ── 지역 배치 ── 서쪽 서리 고개 · 가운데 들판 · 동쪽 잿불 협곡이 고갯길로 이어진다. 납골당과 시련의 제단은 멀리 떨어진 별도 공간이다
export const SNOW_AT = { x: -255, z: 0 }, FIRE_AT = { x: 255, z: 0 }, CRYPT_AT = { x: 1000, z: 0 }, TRIAL_AT = { x: 0, z: 1000 };
export const WEST = -135, EAST = 135, AWAY = 700; // 지역 경계(산줄기 꼭대기)
// 서리 고개·잿불 협곡의 걸을 수 있는 범위: near~far 는 들판 중심에서 잰 거리
export const REGION = { near: 160, far: 350, north: -215, south: 65,
  mesh: (side) => ({ x: side * 260, z: -275 + (116.5 * 410) / 238, w: 250, d: (205 * 410) / 238, nx: 144, nz: 205 }) }; // 들판 지형(410m를 238칸)과 세로 칸을 맞춰 이음새가 벌어지지 않게 한다
// 관문: stage 단계부터 열린다. open 은 게임이 바꾼다
export const GATES = { west: { side: -1, z: 16, stage: 8, open: false, color: 0x4f86b8, shut: '눈보라가 고갯길을 막고 있다. 납골당 일을 촌장에게 보고하면 열릴 것 같다' }, east: { side: 1, z: 38, stage: 14, open: false, color: 0xb8432c, shut: '관문 너머에서 뜨거운 바람이 분다. 서리 고개의 일이 끝나면 열릴 것 같다' } };
export const inTrial = (p) => p.z > AWAY, inDungeon = (x) => x > AWAY, inFire = (p) => p.x > EAST && p.x <= AWAY, inSnow = (x) => x < WEST;
const put = (o, list) => list.map((q) => ({ ...q, x: q.x + o.x, z: q.z + o.z })), spot = (o, x, z) => ({ x: o.x + x, z: o.z + z });
export const PLAYER = {
  hp: 100, hpUp: 20, mp: 50, mpUp: 6, atk: 12, atkUp: 3.2, speed: 6.4, sprint: 1.6, mpRegen: 3.2, maxLevel: 30, ultLevel: 5, potions: 3, maxPotions: 5, potionHeal: 0.5,
};
// 난이도: hurt=받는 피해, boss=보스 체력, gain=경험치·골드. 시련의 제단은 기록을 위해 항상 보통
export const DIFF = [{ name: '쉬움', text: '이야기를 편하게', hurt: 0.6, boss: 0.75, gain: 1 }, { name: '보통', text: '기본 난이도', hurt: 1, boss: 1, gain: 1 }, { name: '어려움', text: '큰 피해, 더 많은 보상', hurt: 1.5, boss: 1.3, gain: 1.25 }];
// 완벽 회피: 구르기 시작 후 window초 안에 공격을 흘리면 slow초 동안 적이 느려진다
export const PERFECT = { window: 0.26, slow: 1.6, rate: 0.3, mp: 12, crit: 2 };
// 8레벨부터 더 가파르다. 들판에 볼거리가 많아 이야기만 따라가도 권장 레벨을 크게 앞서던 것을 바로잡는다
export const expNeed = (lv) => 50 + lv * 45 + Math.max(0, lv - 7) * 55;
// 직업별 능력치 배율. 기술은 아래 SKILLS, 궁극기는 ULTS
export const CLASSES = {
  warrior: { name: '검사', weapon: '장검', icon: 'sword', desc: '튼튼한 근접 전투. 3연속 베기로 적을 몰아붙입니다.', hp: 1, atk: 1, mp: 1, spd: 1 },
  ranger: { name: '궁수', weapon: '석궁', icon: 'bow', desc: '빠른 발과 긴 사거리. 거리를 벌리며 싸웁니다.', hp: 0.86, atk: 0.95, mp: 1, spd: 1.07 },
  mage: { name: '마법사', weapon: '지팡이', icon: 'staff', desc: '약한 몸과 강한 화력. 무리를 한꺼번에 태웁니다.', hp: 0.78, atk: 1.02, mp: 1.6, spd: 1 },
};
// 궁극기: 직업마다 셋 중 하나를 고른다(빌드마다 따로). lv = 열리는 레벨, mult = 한 번 맞을 때 공격력 배율, dur = 이어지는 시간(초), buff = 이어지는 동안 주력에 붙는 효과
export const ULTS = {
  judge: { cls: 'warrior', lv: 5, name: '심판의 검', icon: 'judge', mp: 38, cd: 38, mult: 5.6, radius: 6.2, text: '하늘에서 거대한 검이 떨어져 한 번에 큰 피해' },
  cyclone: { cls: 'warrior', lv: 10, name: '칼날 폭풍', icon: 'cyclone', mp: 38, cd: 36, mult: 0.38, radius: 4.2, dur: 6, every: 0.33, text: '6초 동안 칼날이 몸을 맴돌며 적을 끌어당김. 그동안에도 주력을 쓸 수 있음' },
  berserk: { cls: 'warrior', lv: 16, name: '광전사', icon: 'berserk', mp: 38, cd: 38, dur: 7, buff: { dmg: 1.25, haste: 1.2, leech: 0.03 }, text: '7초 동안 주력 피해 25%, 공격 속도 20% 증가. 준 피해의 3% 회복' },
  storm: { cls: 'ranger', lv: 5, name: '폭풍 사격', icon: 'storm', mp: 38, cd: 38, mult: 0.55, shots: 16, text: '주변 적에게 화살 열여섯 발을 쏟아부음' },
  minefield: { cls: 'ranger', lv: 10, name: '지뢰밭', icon: 'trap', mp: 38, cd: 36, mult: 1.1, radius: 2.8, shots: 8, text: '적이 있는 곳에 덫 여덟 개를 흩뿌려 차례로 터뜨림' },
  hawk: { cls: 'ranger', lv: 16, name: '매의 눈', icon: 'hawk', mp: 38, cd: 38, dur: 5, buff: { crit: 1, haste: 1.1 }, text: '5초 동안 모든 공격이 치명타. 공격 속도 10% 증가' },
  meteors: { cls: 'mage', lv: 5, name: '운석우', icon: 'meteors', mp: 55, cd: 40, mult: 1.35, radius: 7, text: '넓은 곳에 운석 열한 개가 차례로 떨어짐' },
  blizzard: { cls: 'mage', lv: 10, name: '눈보라', icon: 'ice', mp: 55, cd: 38, mult: 0.5, radius: 6, dur: 6, every: 0.5, chill: 0.5, text: '6초 동안 나를 따라다니는 눈보라. 맞은 적은 절반으로 느려짐' },
  surge: { cls: 'mage', lv: 16, name: '마력 폭주', icon: 'surge', mp: 55, cd: 40, dur: 6, buff: { dmg: 1.2, haste: 1.2, free: 1, sub: 2 }, text: '6초 동안 주력 피해와 공격 속도 20% 증가. 룬이 마나를 쓰지 않고, 연동 스킬이 두 배 자주 나감' },
};
export const ultsOf = (cls) => Object.keys(ULTS).filter((k) => ULTS[k].cls === cls);
// 연동 스킬의 발동 조건. 누르지 않아도 조건이 맞으면 저절로 나간다. k = 연동 스킬 대기 시간에 곱하는 값, pow = 위력 배율
export const TRIGS = {
  beat: { name: '공격 중', icon: 'sword', k: 0.9, pow: 1, text: '공격하고 있으면 때가 될 때마다. 가장 고르게 나감' },
  crit: { name: '치명타', icon: 'target', k: 0.7, pow: 1, text: '주력이 치명타를 낼 때. 치명타 확률이 높을수록 좋음' },
  kill: { name: '처치', icon: 'skull', k: 0.35, pow: 1, text: '적을 쓰러뜨릴 때. 무리 사냥에 좋고 보스에게는 약함' },
  dodge: { name: '구르기', icon: 'dodge', k: 0.65, pow: 1.1, text: '구를 때. 움직이며 싸우는 빌드에 좋음' },
  perfect: { name: '완벽 회피', icon: 'star', k: 0.3, pow: 1.8, text: '맞기 직전에 굴렀을 때 위력 80% 증가. 실력만큼 강해짐' },
  hurt: { name: '피격', icon: 'shield', k: 0.55, pow: 1.4, text: '맞았을 때 위력 40% 증가로 되받아침. 버티는 빌드에 좋음' },
};
// 스킬: 하나를 주력(공격 버튼)으로, 하나를 연동(저절로 발동)으로 등록한다
// main = 주력일 때(대기 시간·마나 없음. t=한 번 쓰는 시간, hit=피해가 나가는 시점, move=쓰는 동안 이동 속도 비율), aux = 연동일 때(mp 는 쓰지 않음). kind = 맞는 룬 종류(proj 투사체 / area 범위). lv = 열리는 레벨. main 이 없으면 직업 기본 공격, aux 가 없으면 주력 전용
export const SKILLS = {
  combo: { kind: 'area', cls: 'warrior', name: '연속 베기', icon: 'sword', text: '적에게 달려들며 세 번 이어 벱니다. 세 번째가 가장 강합니다' },
  spin: { kind: 'area', cls: 'warrior', name: '회전 베기', icon: 'spin', text: '걸어 다니며 주변을 계속 벱니다. 무리에 강하고 한 명에게는 약합니다', main: { t: 0.25, hit: 0.12, mult: 0.45, radius: 3.2, move: 0.72 }, aux: { mp: 14, cd: 6, mult: 0.95, radius: 4.2, hits: 4 } },
  wave: { kind: 'proj', cls: 'warrior', name: '검기 방출', icon: 'wave', text: '줄지어 선 적을 꿰뚫는 검기를 날립니다. 떨어져서 싸울 수 있습니다', main: { t: 0.6, hit: 0.22, mult: 1.15, range: 13, size: 1.1, move: 0.45 }, aux: { mp: 18, cd: 8, mult: 2.4, range: 18, size: 1.7 } },
  slam: { kind: 'area', cls: 'warrior', lv: 4, name: '대지 강타', icon: 'slam', text: '앞쪽 땅을 내려칩니다. 느리고 묵직해서 빗나가면 손해가 큽니다', main: { t: 0.95, hit: 0.36, mult: 2.3, radius: 3.3, move: 0.2, heavy: true }, aux: { mp: 16, cd: 8, mult: 3.2, radius: 4.6 } },
  dash: { kind: 'area', cls: 'warrior', lv: 8, name: '돌진 베기', icon: 'dash', text: '적 사이를 뚫고 지나가며 벱니다. 멈춘 자리가 나쁘면 포위됩니다', main: { t: 0.55, hit: 0.2, mult: 1.15, radius: 1.3, move: 0.4 }, aux: { mp: 10, cd: 5, mult: 2.2, radius: 1.7 } },
  throw: { kind: 'proj', cls: 'warrior', lv: 12, name: '검 던지기', icon: 'throw', text: '갔다가 돌아오며 두 번 벱니다. 거리를 재는 스킬입니다', main: { t: 0.8, hit: 0.24, mult: 0.9, hits: 2, range: 7, size: 0.8, move: 0.45 }, aux: { mp: 16, cd: 7, mult: 1.5, hits: 2, range: 9, size: 1.3 } },
  shot: { kind: 'proj', cls: 'ranger', name: '연속 사격', icon: 'bow', text: '빠르게 세 번 쏩니다. 세 번째는 세 갈래로 나갑니다' },
  rain: { kind: 'area', cls: 'ranger', name: '화살비', icon: 'rain', text: '노린 자리에 화살이 쏟아집니다. 느리거나 뭉친 적에게 강합니다', main: { t: 0.55, hit: 0.15, mult: 1, radius: 2.6, delay: 0.4, move: 0.45 }, aux: { mp: 16, cd: 8, mult: 0.6, radius: 3.8, hits: 6 } },
  pierce: { kind: 'proj', cls: 'ranger', name: '관통 사격', icon: 'pierce', text: '느리지만 멀리까지 모두 꿰뚫습니다. 적을 한 줄로 몰아 보세요', main: { t: 0.75, hit: 0.24, mult: 1.6, range: 20, size: 0.8, move: 0.45 }, aux: { mp: 18, cd: 7, mult: 2.9, range: 24, size: 1.1 } },
  fan: { kind: 'proj', cls: 'ranger', lv: 4, name: '부채꼴 사격', icon: 'fan', text: '다섯 발을 넓게 쏩니다. 가까이 붙을수록 많이 맞습니다', main: { t: 0.6, hit: 0.18, mult: 0.42, hits: 5, range: 9, size: 0.5, move: 0.45 }, aux: { mp: 14, cd: 7, mult: 0.75, hits: 5, range: 11, size: 0.6 } },
  trap: { kind: 'area', cls: 'ranger', lv: 8, name: '폭발 덫', icon: 'trap', text: '잠시 뒤 터지는 덫을 던집니다. 적을 끌고 다니며 씁니다', main: { t: 0.7, hit: 0.2, mult: 1.7, radius: 2.8, delay: 0.9, move: 0.6 }, aux: { mp: 16, cd: 9, mult: 3.4, radius: 4, delay: 0.9 } },
  home: { kind: 'proj', cls: 'ranger', lv: 12, name: '추적 화살', icon: 'seek', text: '알아서 적을 따라갑니다. 피하는 데 집중할 수 있습니다', main: { t: 0.45, hit: 0.13, mult: 1, range: 18, size: 0.55, move: 0.7 }, aux: { mp: 16, cd: 8, mult: 0.45, hits: 8, range: 22, size: 0.55 } },
  ball: { kind: 'proj', cls: 'mage', name: '화염구', icon: 'ball', text: '맞으면 터져 주변까지 태웁니다. 세 번째가 가장 큽니다' },
  nova: { kind: 'area', cls: 'mage', name: '화염 폭발', icon: 'blast', text: '내 주변을 터뜨립니다. 강하지만 약한 몸으로 붙어야 합니다', main: { t: 0.6, hit: 0.18, mult: 1.35, radius: 3.4, move: 0.6 }, aux: { mp: 20, cd: 7, mult: 2.1, radius: 4.8 } },
  meteor: { kind: 'area', cls: 'mage', name: '유성 낙하', icon: 'meteor', text: '가장 크고 가장 느립니다. 떨어질 자리를 미리 읽어야 합니다', main: { t: 1, hit: 0.2, mult: 2.5, radius: 2.8, delay: 0.75, move: 0.3, heavy: true }, aux: { mp: 28, cd: 9, mult: 3.7, radius: 3.8 } },
  arc: { kind: 'proj', cls: 'mage', lv: 4, name: '연쇄 번개', icon: 'arc', text: '맞은 적에게서 옆으로 세 번 튑니다. 적이 많을수록 좋습니다', main: { t: 0.5, hit: 0.15, mult: 0.95, range: 12, jump: 3, move: 0.45 }, aux: { mp: 20, cd: 7, mult: 2.4, range: 14, jump: 5 } },
  lance: { kind: 'proj', cls: 'mage', lv: 8, name: '얼음 창', icon: 'lance', text: '빠르게 던져 꿰뚫습니다. 룬과 두루 잘 어울립니다', main: { t: 0.42, hit: 0.13, mult: 0.88, range: 14, size: 0.55, move: 0.45 }, aux: { mp: 18, cd: 6, mult: 2.8, range: 18, size: 1 } },
  ray: { kind: 'area', cls: 'mage', lv: 12, name: '서리 광선', icon: 'ray', text: '누르고 있는 동안 계속 쏩니다. 그동안 발이 느려집니다', main: { t: 0.2, hit: 0.05, mult: 0.42, range: 10, radius: 0.9, move: 0.35 }, aux: { mp: 22, cd: 8, mult: 3, range: 14, radius: 1.5 } },
};
// 주력일 때의 성격(5점 만점): 무리, 한 명, 거리. 스킬 화면에만 쓴다
export const FEEL = { combo: [3, 4, 1], spin: [5, 2, 1], wave: [4, 2, 4], slam: [4, 5, 2], dash: [4, 3, 2], throw: [3, 4, 3], shot: [2, 4, 5], rain: [5, 2, 4], pierce: [4, 3, 5], fan: [4, 4, 3], trap: [4, 4, 2], home: [1, 3, 5], ball: [3, 4, 4], nova: [5, 4, 1], meteor: [5, 5, 4], arc: [5, 2, 4], lance: [3, 3, 4], ray: [4, 3, 3] };
export const skillsOf = (cls) => Object.keys(SKILLS).filter((k) => SKILLS[k].cls === cls);
// 룬: 주력 스킬에 끼운다. v = 단계별(1~3) 효과, dmg = 피해 배율(대가), mp = 공격하는 동안 초당 마나, fit = 끼울 수 있는 스킬(proj 투사체 / area 범위), el = 원소(하나만)
// 같은 룬을 모두 RUNE_NEED 개 모으면 단계가 오른다. 칸은 RUNE_SLOTS 레벨에 하나씩 열린다
export const RUNE_SLOTS = [3, 6, 10, 15, 20], RUNE_NEED = [1, 3, 9];
const P = (x) => Math.round(x * 100) + '%';
export const RUNES = {
  multi: { name: '다중 발사', icon: 'multi', fit: 'proj', mp: 3, v: [0.7, 0.75, 0.8], text: (v) => `투사체 2개 추가. 투사체마다 피해 ${P(1 - v)} 감소, 추가분이 같은 적에게 겹치면 ${P(MULTI.overlap)}만 적용` },
  chain: { name: '연쇄', icon: 'chain', fit: 'proj', mp: 2.5, v: [2, 3, 4], dmg: 0.9, text: (v) => `맞힌 뒤 가까운 적에게 ${v}번 튐. 피해 10% 감소` },
  boom: { name: '폭발', icon: 'boom', mp: 3, v: [0.35, 0.42, 0.5], text: (v) => `맞은 적 주변에 피해의 ${P(v)}` },
  wide: { name: '확장', icon: 'wide', fit: 'area', mp: 1.5, v: [1.35, 1.42, 1.5], dmg: 0.9, text: (v) => `범위 ${P(v - 1)} 증가. 피해 10% 감소` },
  focus: { name: '집중', icon: 'focus', mp: 2.5, v: [1.3, 1.35, 1.4], text: (v) => `피해 ${P(v - 1)} 증가. 범위·사거리 25% 감소` },
  haste: { name: '가속', icon: 'haste', mp: 2.5, v: [1.2, 1.25, 1.3], text: (v) => `공격 속도 ${P(v - 1)} 증가` },
  fire: { name: '화염', icon: 'fire', el: 1, mp: 2.5, v: [0.25, 0.32, 0.4], text: (v) => `피해의 ${P(v)}를 3초 동안 추가로 태움` },
  ice: { name: '냉기', icon: 'ice', el: 1, mp: 1.5, v: [0.35, 0.42, 0.5], text: (v) => `맞은 적이 2초 동안 ${P(v)} 느리게 걸음` },
  volt: { name: '번개', icon: 'volt', el: 1, mp: 2, v: [0.12, 0.15, 0.18], text: (v) => `맞은 적이 3초 동안 받는 모든 피해 ${P(v)} 증가` },
  exec: { name: '처형', icon: 'exec', mp: 2, v: [0.5, 0.65, 0.8], text: (v) => `체력 35% 이하인 적에게 피해 ${P(v)} 증가` },
  leech: { name: '흡혈', icon: 'leech', mp: 2, v: [0.02, 0.025, 0.03], dmg: 0.95, text: (v) => `준 피해의 ${+(v * 100).toFixed(1)}%만큼 회복. 피해 5% 감소` },
  echo: { name: '메아리', icon: 'echo', mp: 3, v: [0.7, 0.85, 1], text: (v) => `세 번째 공격마다 ${P(v)} 위력으로 한 번 더` },
  corpse: { name: '시체 폭발', icon: 'corpse', mp: 2, v: [0.8, 1, 1.2], text: (v) => `주력으로 쓰러뜨린 적이 터져 주변에 공격력의 ${P(v)}` },
  gamble: { name: '도박', icon: 'dice', mp: 2, v: [1.75, 1.85, 1.95], text: (v) => `공격할 때마다 피해가 60%에서 ${P(v)} 사이로 요동침` },
  rage: { name: '격노', icon: 'rage', mp: 1.5, v: [0.6, 0.7, 0.8], text: (v) => `체력이 줄어든 만큼 피해 증가. 최대 ${P(v)}` },
  thrift: { name: '절약', icon: 'thrift', mp: 0, v: [0.35, 0.42, 0.5], text: (v) => `끼운 룬들이 쓰는 마나 ${P(v)} 감소` },
  sync: { name: '공명', icon: 'link', mp: 1.5, v: [0.3, 0.36, 0.42], text: (v) => `연동 스킬 대기 시간 ${P(v)} 감소` },
};
// 변형 룬: 스킬마다 2종. 그 스킬을 주력으로 두고 적을 VAR_NEED 만큼 쓰러뜨리면 얻는다(보스는 VAR_BOSS 로 센다). 룬 칸 하나를 쓰고, 하나만 낄 수 있다
// dmg·rad·len·size = 피해·범위·사거리·굵기 배율, ramp = [최대, 한 번마다] 쉬지 않고 쓸 때 오르는 피해. 나머지 동작은 player.js
export const VAR_NEED = [25, 80], VAR_BOSS = 15;
export const VARS = Object.fromEntries(Object.entries({
  combo: [['검풍', '세 번째 베기가 피해 120%의 검기를 날림', 2.5], ['회오리 마무리', '세 번째 베기가 주변 전체를 넓게 벰', 2]],
  spin: [['몰아치기', '쉬지 않고 돌수록 피해가 올라 3초 뒤 +40%', 2.5, { ramp: [0.4, 0.034] }], ['큰 회오리', '네 번째 회전마다 범위와 피해 60% 증가', 2]],
  wave: [['압축 검기', '피해 40% 증가. 사거리 45% 감소', 2.5, { dmg: 1.4, len: 0.55 }], ['거대 검기', '검기 폭 80% 증가. 피해 5% 감소', 2, { size: 1.8, dmg: 0.95 }]],
  slam: [['여진', '잠시 뒤 같은 자리에 피해의 40%', 2.5], ['갈라지는 땅', '충격이 앞으로 두 번 더 뻗어 나감', 2]],
  dash: [['그림자 베기', '지나간 길을 그림자가 더 넓게 다시 베어 피해의 35%', 2.5], ['일대일', '적 하나만 벴을 때 피해 35% 증가', 2]],
  throw: [['맴도는 칼날', '끝에서 잠시 돌며 피해 25%로 세 번 더 벰', 2.5], ['쌍검 투척', '두 자루를 던짐. 피해 35% 감소', 2.5, { dmg: 0.65 }]],
  shot: [['약점 조준', '같은 적을 이어 맞힐수록 피해가 올라 최대 +36%', 2.5], ['꿰뚫는 화살', '화살이 적을 꿰뚫음', 2]],
  rain: [['두 번째 비', '잠시 뒤 같은 자리에 피해의 40%', 2.5], ['흩뿌리기', '가까운 다른 적 둘에게도 떨어짐. 그쪽은 피해 70%', 2.5]],
  pierce: [['저격', '멀리 있는 적일수록 피해가 올라 최대 +50%', 2], ['갈라지는 화살', '처음 맞힌 곳에서 피해 50%의 화살 두 발이 갈라짐', 2.5]],
  fan: [['산탄', '더 좁게 모아 쏨. 사거리 15%, 피해 10% 감소', 2, { dmg: 0.9, len: 0.85 }], ['전방위 사격', '사방으로 열두 발을 쏨', 2.5, { dmg: 1.1 }]],
  trap: [['연쇄 덫', '잠시 뒤 한 번 더 터져 피해의 40%', 2.5], ['끈끈이 덫', '범위 25% 증가. 맞은 적이 60% 느려짐', 1.5, { rad: 1.25 }]],
  home: [['네 번째 화살', '네 번째 화살마다 피해 2.4배', 2.5], ['갈래 화살', '세 발이 서로 다른 적을 쫓음. 발마다 피해 40%', 2.5, { dmg: 0.4 }]],
  ball: [['응축 화염', '피해 30% 증가. 터지지 않음', 2, { dmg: 1.3 }], ['큰 불꽃', '폭발 범위 50%, 폭발 피해 50% 증가', 2.5]],
  nova: [['이중 폭발', '잠시 뒤 한 번 더 터져 피해의 40%', 2.5], ['밀어내기', '범위 25% 증가. 맞은 적을 밀어냄', 1.5, { rad: 1.25 }]],
  meteor: [['혜성', '훨씬 빨리 떨어지고 피해 20% 증가. 범위 15% 감소', 2.5, { dmg: 1.2, rad: 0.85 }], ['유성 파편', '파편 셋이 주변에 떨어져 피해 35%', 2]],
  arc: [['역류', '튈 적이 없으면 같은 적을 피해 45%로 한 번 더', 2.5], ['번개 그물', '세 번 더 튀고, 튀어도 약해지지 않음', 2.5]],
  lance: [['솟는 얼음', '맞은 자리에서 얼음이 솟아 주변에 피해의 35%', 2.5], ['얼음 파편', '적을 쓰러뜨리면 여섯 방향으로 파편이 튐', 1.5]],
  ray: [['초점', '쉬지 않고 쏠수록 피해가 올라 3초 뒤 +45%', 2.5, { ramp: [0.45, 0.03] }], ['굴절', '세 갈래로 갈라짐. 피해 15% 감소', 2, { dmg: 0.85 }]],
}).flatMap(([skill, L]) => L.map(([name, text, mp, o], i) => [`${skill}_${i + 1}`, { skill, name, text: () => text, mp, need: VAR_NEED[i], icon: SKILLS[skill].icon, ...o }])));
export const runeOf = (id) => (Object.hasOwn(RUNES, id) ? RUNES[id] : Object.hasOwn(VARS, id) ? VARS[id] : null);
// 핵심 특성: 레벨 KEY_LV 마다 셋 중 하나. 빌드마다 따로 고르고, 전투 중이 아니면 언제든 바꾼다. 실제 동작은 player.js 의 power
export const KEY_LV = [10, 20], KEY = { solo: 1.25, soloAux: 0.6, link: 1.35, linkT: 2.5, over: 1.3, overMp: 1.5, glass: 1.2, glassHp: 0.75, hunt: 1.4, huntT: 6, undyingCd: 90 };
export const KEYS = {
  solo: { lv: 10, name: '외길', icon: 'target', text: '주력 피해 25% 증가. 연동 스킬과 궁극기 피해 40% 감소' },
  link: { lv: 10, name: '연계', icon: 'link', text: '연동 스킬이 나가면 2.5초 동안 주력 피해 35% 증가' },
  over: { lv: 10, name: '과부하', icon: 'over', text: '룬이 켜져 있으면 주력 피해 30% 증가. 룬이 쓰는 마나 50% 증가' },
  glass: { lv: 20, name: '유리 대포', icon: 'gem', text: '모든 피해 20% 증가. 최대 체력 25% 감소' },
  undying: { lv: 20, name: '불굴', icon: 'candle', text: '쓰러질 공격을 버티고 체력 30%를 회복. 90초에 한 번' },
  hunt: { lv: 20, name: '사냥꾼의 발', icon: 'dodge', text: '완벽 회피하면 6초 동안 모든 피해 40% 증가. 회피 대기 25% 감소' },
};
// 전설 무기의 각인: 그 스킬을 주력으로 쓸 때 동작이 바뀐다
export const ENGRAVE_COST = 800;
export const ENGRAVE = {
  combo: '세 번째 베기에 맞춰 하늘에서 검이 떨어져 주변에 피해 80%', spin: '돌 때마다 주변 적을 끌어당김', wave: '검기가 끝에서 되돌아와 피해의 35%', slam: '내려친 땅이 3초 동안 타오름', dash: '돌진이 끝난 자리에서 폭발해 피해의 30%', throw: '돌아오는 검이 적을 끌고 옴',
  shot: '세 번째 사격에 적을 쫓는 화살 두 발이 함께 나감', rain: '화살비가 움직이는 적을 따라감. 피해 15% 증가', pierce: '꿰뚫은 적마다 피해 15%씩 증가', fan: '4m 안의 적에게 피해 35% 증가', trap: '터지기 직전 주변 적을 끌어당김', home: '맞힌 화살이 되돌아와 피해의 35%',
  ball: '맞은 자리에 불씨 셋이 튀어 저마다 피해의 13%', nova: '가장 가까운 적의 자리에서도 터져 피해의 35%', meteor: '떨어진 자리가 3초 동안 타오름', arc: '튈수록 약해지는 대신 20%씩 강해지고, 맞은 적을 감전시킴', lance: '세 번째 창이 두 배로 굵고 강함', ray: '맞은 적이 느려지고, 옆의 적 둘에게 피해의 50%가 번짐',
};
export const MULTI = { overlap: 0.25 }, BOOM = { radius: 2.2, max: 3 }; // 폭발은 한 번 공격할 때 최대 max 번
// 룬을 얻을 확률(정예 몬스터). 보스·상자·결투·시련 5단계마다는 하나씩 확실히 준다
export const RUNE_DROP = { golem: 0.14, warrior: 0.12, scorpion: 0.1, dragon: 0.4 };
export const runeLevel = (n) => RUNE_NEED.filter((x) => n >= x).length;
export const runeFits = (r, skill) => { const R = runeOf(r); return R.skill ? R.skill === skill : !R.fit || R.fit === SKILLS[skill].kind; };
// 둘 다 낄 수 없는 짝: 원소끼리, 변형끼리
export const runeClash = (a, b) => { const A = runeOf(a), B = runeOf(b); return !!((A.el && B.el) || (A.skill && B.skill)); };
export const cleanMast = (o) => Object.fromEntries(Object.keys(SKILLS).map((k) => [k, Math.min(VAR_NEED[1], Math.max(0, Math.floor(Number(o?.[k]) || 0)))]).filter(([, n]) => n));
// 빌드: main 주력, sub 연동 스킬, trig 발동 조건, ult 궁극기, runes 룬, keys 핵심 특성. 직업마다 BUILDS 개를 저장하고, n 이 지금 쓰는 번호, sets 가 나머지 보관함(지금 쓰는 칸은 null)
export const BUILDS = 4;
function cleanSet(b, cls) {
  const L = skillsOf(cls), U = ultsOf(cls), arr = (a) => [...new Set(Array.isArray(a) ? a : [])], main = L.includes(b?.main) ? b.main : L[0], able = L.filter((k) => SKILLS[k].aux && k !== main);
  return { main, sub: [b?.sub, ...arr(b?.aux) /* 예전 저장의 보조 스킬 */, able[0]].find((k) => able.includes(k)), trig: Object.hasOwn(TRIGS, b?.trig) ? b.trig : 'beat', ult: U.includes(b?.ult) ? b.ult : U[0],
    keys: KEY_LV.map((l) => arr(b?.keys).find((k) => Object.hasOwn(KEYS, k) && KEYS[k].lv === l) || ''), runes: arr(b?.runes).reduce((a, r) => (runeOf(r) && runeFits(r, main) && !a.some((q) => runeClash(q, r)) ? [...a, r] : a), []).slice(0, RUNE_SLOTS.length) };
}
// 저장된 등록 내용을 다듬는다. 없거나 잘못된 칸은 기본 구성으로 채운다. 예전 저장의 두 번째 빌드(alt)는 빈 보관함으로 옮긴다
export const cleanBuild = (b) => Object.fromEntries(Object.keys(CLASSES).map((c) => { const o = b?.[c], n = Number.isInteger(o?.n) && o.n >= 0 && o.n < BUILDS ? o.n : 0, sets = Array.from({ length: BUILDS }, (_, i) => (i === n ? null : cleanSet(o?.sets?.[i] || (o?.alt && i === 1 - n ? o.alt : null), c))); return [c, { ...cleanSet(o, c), n, sets }]; }));
// 추천 빌드. 아직 없는 스킬·룬은 건너뛰고 채운다
export const PRESETS = {
  warrior: [
    { name: '피의 회오리', text: '무리 한가운데서 돌며 흡혈로 버팁니다', main: 'spin', sub: 'slam', trig: 'beat', ult: 'cyclone', runes: ['leech', 'wide', 'spin_1', 'fire', 'haste'], keys: ['over', 'undying'] },
    { name: '한 방 강타', text: '느리지만 묵직한 한 방. 보스에게 강합니다', main: 'slam', sub: 'dash', trig: 'crit', ult: 'judge', runes: ['focus', 'volt', 'exec', 'slam_1', 'gamble'], keys: ['solo', 'glass'] },
    { name: '검풍 사냥꾼', text: '떨어져서 검기를 연쇄로 튕깁니다', main: 'wave', sub: 'throw', trig: 'dodge', ult: 'berserk', runes: ['multi', 'chain', 'wave_2', 'corpse', 'thrift'], keys: ['link', 'hunt'] },
    { name: '가시 갑옷', text: '맞을수록 되받아치는 버티기 빌드', main: 'combo', sub: 'spin', trig: 'hurt', ult: 'berserk', runes: ['rage', 'leech', 'boom', 'combo_2', 'sync'], keys: ['link', 'undying'] },
  ],
  ranger: [
    { name: '화살 폭풍', text: '한 번에 많이 쏴서 무리를 쓸어 냅니다', main: 'fan', sub: 'rain', trig: 'kill', ult: 'storm', runes: ['multi', 'corpse', 'haste', 'fan_1', 'thrift'], keys: ['over', 'hunt'] },
    { name: '저격수', text: '멀리서 한 줄로 꿰뚫습니다. 보스에게 강합니다', main: 'pierce', sub: 'home', trig: 'crit', ult: 'hawk', runes: ['focus', 'pierce_1', 'exec', 'volt', 'gamble'], keys: ['solo', 'glass'] },
    { name: '덫 사냥꾼', text: '적을 끌고 다니며 터뜨립니다', main: 'trap', sub: 'fan', trig: 'dodge', ult: 'minefield', runes: ['wide', 'trap_1', 'ice', 'boom', 'echo'], keys: ['link', 'hunt'] },
    { name: '추적자', text: '알아서 맞으니 피하는 데 집중합니다', main: 'home', sub: 'pierce', trig: 'perfect', ult: 'hawk', runes: ['multi', 'chain', 'fire', 'home_1', 'thrift'], keys: ['link', 'hunt'] },
  ],
  mage: [
    { name: '번개 그물', text: '적이 많을수록 번개가 끝없이 튑니다', main: 'arc', sub: 'nova', trig: 'hurt', ult: 'surge', runes: ['chain', 'arc_2', 'volt', 'corpse', 'haste'], keys: ['over', 'undying'] },
    { name: '유성술사', text: '큰 유성을 떨구고 치명타로 창을 던집니다', main: 'meteor', sub: 'lance', trig: 'crit', ult: 'meteors', runes: ['wide', 'meteor_1', 'fire', 'echo', 'exec'], keys: ['solo', 'glass'] },
    { name: '얼음 감옥', text: '적을 느리게 묶어 두고 안전하게 싸웁니다', main: 'lance', sub: 'ray', trig: 'beat', ult: 'blizzard', runes: ['ice', 'multi', 'lance_1', 'chain', 'thrift'], keys: ['link', 'hunt'] },
    { name: '불꽃 난사', text: '연동 유성이 쉬지 않고 떨어집니다', main: 'ball', sub: 'meteor', trig: 'beat', ult: 'surge', runes: ['multi', 'sync', 'fire', 'ball_2', 'haste'], keys: ['link', 'glass'] },
  ],
};
export const cleanRunes = (o) => Object.fromEntries(Object.keys(RUNES).map((k) => [k, Math.min(RUNE_NEED[2], Math.max(0, Math.floor(Number(o?.[k]) || 0)))]).filter(([, n]) => n));
// 특성: 레벨이 오를 때마다 1점. v = 단계당 증가량
export const TALENT_MAX = 5;
export const TALENTS = {
  atk: { name: '힘', icon: 'power', text: '공격력', v: 0.03 },
  hp: { name: '강인함', icon: 'heart', text: '최대 체력', v: 0.05 },
  crit: { name: '급소 찌르기', icon: 'target', text: '치명타 확률', v: 0.02 },
  regen: { name: '명상', icon: 'drop', text: '마나 회복', v: 0.15 },
  cdr: { name: '숙련', icon: 'glass', text: '연동 스킬·궁극기 대기 감소', v: 0.04 },
  ult: { name: '비전', icon: 'star', text: '궁극기 위력', v: 0.12 },
};
// 시련의 제단: 마을 북문 밖 제단에서 입장. lvUp = 단계마다 오르는 적 레벨, lvUp2 = 뒤로 갈수록 붙는 추가분
export const TRIAL = { ...TRIAL_AT, r: 17, start: spot(TRIAL_AT, 0, 9), exit: spot(TRIAL_AT, 0, 15.5), unlock: 5, lvUp: 0.8, lvUp2: 0.07, exp: 0.15 };
// 기억의 결투: 쓰러뜨린 보스와 다시 겨룬다. 주인공 레벨(lv)과 단계(1~max)에 맞춰 강해진다
// 열린 룬 칸 수에 따른 보스 체력 배율(결투는 핵심 특성마다 5% 더). 이야기 보스의 hp 에는 만나는 레벨에 맞춰 이미 곱해 두었다
export const RUNE_HP = [1, 1.08, 1.18, 1.34, 1.48, 1.5];
export const DUEL = { max: 10, hp: (lv, r) => 210 * lv ** 1.6 * (1 + 0.22 * (r - 1)) * RUNE_HP[RUNE_SLOTS.filter((l) => lv >= l).length] * 1.05 ** KEY_LV.filter((l) => lv >= l).length, atk: (lv, r) => (20 + 1.35 * lv) * (1 + 0.12 * (r - 1)), gold: (r) => 150 + 80 * r, legend: (r) => 0.06 + 0.06 * r,
  list: [{ id: 'morben', name: '재의 군주 모르벤', icon: 'skull', after: 5 }, { id: 'guardian', name: '파수꾼 그라크', icon: 'shield', after: 7 }, { id: 'queen', name: '서리 여왕 이스라', icon: 'ice', after: 12, skin: true }, { id: 'ignis', name: '화염룡 이그니스', icon: 'dragon', after: 18, skin: 'fire' }, { id: 'belian', name: '잿빛 왕 벨리안', icon: 'crown', after: 24, skin: 'star' }] };
export const ALTAR = { x: -5, z: 25 };
export const COMBO = [
  { anim: '1H_Melee_Attack_Slice_Diagonal', dur: 0.5, hit: 0.2, speed: 1.75, mult: 1.0, range: 3.1, arc: 1.25 },
  { anim: '1H_Melee_Attack_Slice_Horizontal', dur: 0.5, hit: 0.2, speed: 1.85, mult: 1.1, range: 3.1, arc: 1.4 },
  { anim: '1H_Melee_Attack_Chop', dur: 0.68, hit: 0.3, speed: 1.6, mult: 1.7, range: 3.5, arc: 1.1, heavy: true },
];
export const ENEMIES = {
  minion: { name: '해골 병사', hp: 55, atk: 10, exp: 14, speed: 3.5, range: 2.1, sight: 13, windup: 0.55, cool: [1.1, 2.0], scale: 0.95, anim: '1H_Melee_Attack_Chop' },
  rogue: { name: '해골 사수', hp: 62, atk: 12, exp: 20, speed: 3.6, range: 12, sight: 17, windup: 0.85, cool: [1.6, 2.6], scale: 1, anim: '2H_Ranged_Shoot', ranged: true },
  warrior: { name: '해골 투사', hp: 200, atk: 24, exp: 42, speed: 3.0, range: 2.7, sight: 14, windup: 0.85, cool: [1.5, 2.4], scale: 1.22, anim: '2H_Melee_Attack_Chop', poise: true },
  mage: { name: '해골 주술사', hp: 78, atk: 13, exp: 36, speed: 2.9, range: 11, sight: 16, windup: 1.0, cool: [2.0, 3.0], scale: 1.02, ranged: true },
  slime: { name: '초원 슬라임', hp: 46, atk: 8, exp: 12, speed: 2.7, range: 2.3, sight: 11, windup: 0.55, cool: [1.2, 2.2], scale: 1, anim: 'Attack', hit: 0.38, h: 1.5, blood: 0x8dff6a },
  bat: { name: '동굴 박쥐', hp: 38, atk: 8, exp: 14, speed: 5, range: 2.1, sight: 14, windup: 0.42, cool: [1.3, 2.3], scale: 1, anim: 'Attack', hit: 0.44, h: 2.5, blood: 0x5a4680 },
  dragon: { name: '붉은 비룡', hp: 1000, atk: 16, exp: 120, speed: 3.4, range: 11, sight: 13, windup: 0.95, cool: [1.3, 2.2], scale: 1, r: 1.3, h: 4.2, ranged: true, poise: true, respawn: 120, blood: 0xff7a3a },
  // 지역 전용(wild): 공격 방식은 src/wilds.js
  wolf: { wild: true, name: '서리 늑대', hp: 60, atk: 11, exp: 24, speed: 5.4, range: 6.2, sight: 16, windup: 0.7, cool: [1.4, 2.8], scale: 1.2, h: 1.9, blood: 0xdfe9f5 },
  golem: { wild: true, name: '얼음 골렘', hp: 290, atk: 21, exp: 72, speed: 2.1, range: 9, sight: 14, windup: 1.15, cool: [0.9, 1.6], scale: 1, r: 1.1, h: 3.9, poise: true, blood: 0x9fd6f5 },
  scorpion: { wild: true, name: '용암 전갈', hp: 125, atk: 14, exp: 42, speed: 3.6, range: 8, sight: 15, windup: 0.65, cool: [1.2, 2.2], scale: 1.15, r: 0.8, h: 2.2, poise: true, blood: 0xff8a2c },
  beetle: { wild: true, name: '폭탄 딱정벌레', hp: 48, atk: 12, exp: 20, speed: 4.8, range: 2, sight: 15, windup: 1, cool: [0, 0], scale: 1, r: 0.6, h: 1.8, poise: true, blast: 3.2, blood: 0xff8a2c },
  shade: { wild: true, name: '별그림자', hp: 105, atk: 14, exp: 22, speed: 4.6, range: 8, sight: 16, windup: 0.65, cool: [1.4, 2.6], scale: 1.1, h: 2.5, blood: 0xb39cff },
  sentinel: { wild: true, name: '별 파수기', hp: 130, atk: 17, exp: 26, speed: 3, range: 13, sight: 17, windup: 1, cool: [1.8, 2.8], scale: 1.1, r: 0.8, h: 3, ranged: true, blood: 0xffe08a },
  spirit: { name: '얼음 정령', hp: 88, atk: 12, exp: 40, speed: 3.6, range: 7.5, sight: 15, windup: 0.95, cool: [2.0, 3.0], scale: 1, ranged: true },
};
export const BOSS = { name: '재의 군주 모르벤', hp: 3100, atk: 27, exp: 300, speed: 2.7, scale: 2.1 };
export const GUARDIAN = { name: '납골당 파수꾼 그라크', hp: 5900, atk: 32, exp: 420, speed: 3.1, scale: 2.2 };
export const QUEEN = { name: '서리 여왕 이스라', hp: 17600, atk: 38, exp: 900, speed: 2.8, scale: 2.25 };
const SC = spot(SNOW_AT, 64, 24), FC = spot(FIRE_AT, -62, 46);
export const SNOW = { ...SNOW_AT, camp: SC, arena: { ...spot(SNOW_AT, 0, -185), r: 17 }, start: spot(SC, 0, -6), cart: spot(SC, 7.5, -4), lake: { ...spot(SNOW_AT, -18, 12), r: 21 }, wood: spot(SNOW_AT, -58, -62), tower: spot(SNOW_AT, -68, 42), crystal: spot(SNOW_AT, 54, -136) };
export const SEALS = put(SNOW_AT, [{ x: -62, z: -10 }, { x: 62, z: -78 }, { x: -60, z: -124 }]);
export const SNOW_CAMPS = put(SNOW_AT, [
  { x: 34, z: -12, lv: 9, mobs: ['wolf', 'wolf', 'rogue'] }, { x: 78, z: -22, lv: 9, mobs: ['wolf', 'wolf'] }, { x: 16, z: 44, lv: 9, mobs: ['minion', 'rogue', 'minion'] }, { x: -52, z: 34, lv: 9, mobs: ['spirit', 'minion', 'spirit'] }, { x: -60, z: -15, lv: 10, mobs: ['spirit', 'golem', 'spirit'] },
  { x: 24, z: -48, fort: '고갯길 초소', lv: 10, mobs: ['golem', 'bat', 'rogue'] }, { x: -26, z: -40, lv: 10, mobs: ['wolf', 'wolf', 'wolf'] }, { x: -64, z: -68, lv: 10, mobs: ['wolf', 'spirit', 'wolf'] }, { x: 62, z: -83, lv: 10, mobs: ['wolf', 'spirit', 'wolf', 'rogue'] }, { x: 32, z: -98, lv: 10, mobs: ['warrior', 'rogue', 'minion'] },
  { x: -22, z: -106, fort: '서리 진지', lv: 11, mobs: ['golem', 'spirit'] }, { x: -60, z: -129, lv: 11, mobs: ['golem', 'mage', 'spirit'] }, { x: 54, z: -140, lv: 11, mobs: ['spirit', 'golem', 'spirit'] }, { x: 26, z: -134, lv: 11, mobs: ['wolf', 'wolf', 'spirit', 'warrior'] }, { x: -40, z: -168, lv: 11, mobs: ['warrior', 'mage', 'rogue'] }, { x: 62, z: -184, fort: '골렘 채석장', lv: 12, mobs: ['golem', 'golem'] },
]);
export const DRAKE = { name: '화염룡 이그니스', hp: 38000, atk: 44, exp: 1600, speed: 3.4, scale: 1.75 };
// 잿불 협곡
export const FIRE = { ...FIRE_AT, camp: FC, arena: { ...spot(FIRE_AT, 0, -185), r: 17 }, start: spot(FC, 0, -6), cart: spot(FC, 7.5, -4), wagon: { x: 8.6, z: 35.4 }, pool: { ...spot(FIRE_AT, 48, -56), r: 14 }, peak: { ...spot(FIRE_AT, -62, -130), r: 30, h: 15 }, mine: spot(FIRE_AT, -84, -14), pillars: spot(FIRE_AT, 66, -92) };
export const VENTS = put(FIRE_AT, [{ x: 55, z: 10 }, { x: -58, z: -58 }, { x: 58, z: -122 }]);
export const FIRE_CAMPS = put(FIRE_AT, [
  { x: -30, z: 14, lv: 12, mobs: ['slime', 'beetle', 'minion'] }, { x: -70, z: 6, lv: 12, mobs: ['minion', 'beetle', 'rogue', 'beetle'] }, { x: 6, z: 40, lv: 12, mobs: ['slime', 'slime', 'minion'] }, { x: 20, z: -4, fort: '재투성이 목책', lv: 12, mobs: ['beetle', 'rogue', 'minion'] }, { x: 72, z: 44, lv: 12, mobs: ['slime', 'beetle', 'slime'] }, { x: 56, z: 5, lv: 13, mobs: ['spirit', 'scorpion', 'slime'] },
  { x: -30, z: -40, lv: 13, mobs: ['scorpion', 'mage', 'warrior'] }, { x: 26, z: -40, lv: 13, mobs: ['scorpion', 'rogue'] }, { x: -59, z: -63, lv: 14, mobs: ['spirit', 'beetle', 'spirit'] }, { x: 80, z: -60, lv: 15, mobs: ['dragon'] }, { x: -24, z: -76, fort: '잿불 진지', lv: 14, mobs: ['warrior', 'rogue', 'beetle'] },
  { x: 22, z: -112, fort: '전갈 소굴', lv: 14, mobs: ['scorpion', 'rogue', 'scorpion'] }, { x: 59, z: -127, lv: 15, mobs: ['scorpion', 'warrior', 'beetle', 'spirit'] }, { x: -30, z: -126, lv: 14, mobs: ['spirit', 'slime', 'mage'] }, { x: -34, z: -166, lv: 15, mobs: ['warrior', 'scorpion', 'warrior'] }, { x: 44, z: -172, lv: 15, mobs: ['spirit', 'beetle', 'spirit'] }, { x: -74, z: -186, lv: 16, mobs: ['dragon'] },
]);
// 별무덤 (z -900 부근). 섬과 다리의 배치는 src/star.js
export const KING = { name: '잿빛 왕 벨리안', hp: 51500, atk: 58, exp: 1900, speed: 3.2, scale: 2.3 };
export const STAR = { x: 0, z: -900, camp: { x: 0, z: -854 }, arena: { x: 0, z: -966, r: 17 }, start: { x: 0, z: -860 }, exit: { x: 8, z: -850 }, gate: { x: 6.5, z: 26 } };
export const inStar = (p) => p.z < -AWAY;
// 별의 등대: 켜는 동안(time초) 빛(r) 안에 머물러야 한다
export const LAMP = { time: 18, r: 6.5 };
export const LAMPS = [{ x: -32, z: -898 }, { x: 32, z: -906 }, { x: -28, z: -938 }];
export const STAR_CAMPS = [
  { x: 5, z: -886, lv: 18, mobs: ['shade', 'rogue', 'shade'] }, { x: -7, z: -891, lv: 18, mobs: ['sentinel', 'minion', 'minion'] }, { x: 0, z: -926, lv: 19, mobs: ['warrior', 'sentinel', 'shade'] },
  { x: 26, z: -939, lv: 20, mobs: ['sentinel', 'mage', 'sentinel', 'shade'] },
];
// 촌장에게 말을 걸어야 넘어가는 단계
export const REPORT = [0, 4, 7, 12, 13, 18, 19, 24];
// ── 새벽 들판 배치 ── x: 동서로 걸을 수 있는 한계(±), north/south: 남북 한계
export const FIELD = { x: 110, north: -235, south: 95 };
export const NEST = { x: 86, z: -200 }, FARM = { x: -64, z: 38 }, HILL = { x: 74, z: 0 }, LAKE = { x: -72, z: -69, r: 17 }, FOREST = { x: -62, z: -120 }, OLDTOWN = { x: 60, z: -150 }, STONES = { x: -74, z: -182 };
// 빠른 이동 지점. at = 도착 위치
export const WAYPOINTS = [
  { id: 'village', name: '새벽 마을', x: 0, z: 50, at: { x: 0, z: 45 } }, { id: 'bridge', name: '강가 다리', x: -14, z: -46, at: { x: -17, z: -42 }, field: 1 }, { id: 'crypt', name: '납골당 언덕', x: 85, z: -91, at: { x: 86.5, z: -93 }, field: 1 },
  { id: 'forest', name: '숲 어귀', x: -40, z: -92, at: { x: -37, z: -91 }, field: 1 }, { id: 'oldtown', name: '불탄 마을', x: 44, z: -132, at: { x: 47, z: -130 }, field: 1 }, { id: 'ruins', name: '북쪽 폐허 앞', x: 5.5, z: -180, at: { x: 1, z: -178 }, field: 1 },
  { id: 'snow', name: '서리 야영지', ...SNOW.camp, at: SNOW.start, stage: 9 }, { id: 'ridge', name: '얼음 고갯마루', ...spot(SNOW_AT, 9, -84), at: spot(SNOW_AT, 6, -81), reg: 'snow' }, { id: 'court', name: '얼음 궁정 앞', ...spot(SNOW_AT, 6, -157), at: spot(SNOW_AT, 1, -154), reg: 'snow' },
  { id: 'fire', name: '협곡 야영지', ...FIRE.camp, at: FIRE.start, stage: 15 }, { id: 'shore', name: '용암 호숫가', ...spot(FIRE_AT, 14, -70), at: spot(FIRE_AT, 10, -67), reg: 'fire' }, { id: 'crater', name: '분화구 앞', ...spot(FIRE_AT, 6, -160), at: spot(FIRE_AT, 1, -157), reg: 'fire' },
  { id: 'star', name: '별무덤 야영지', ...STAR.camp, at: STAR.start, stage: 21 },
];
export const CART = { x: -8, z: 35 };
export const CRYPT = { x: 80, z: -98 };
// 상자는 순서로 저장되므로 새 상자는 끝에 덧붙인다. lv = 나오는 장비 수준
export const CHESTS = [{ x: -78, z: 45, lv: 3 }, { x: 80, z: -2, lv: 4 }, { x: -70, z: -128, lv: 5 }, { x: 67, z: -160.5, lv: 6 }, { x: -74, z: -187, lv: 6 }, { x: 98, z: 74, lv: 4 }, { x: -98, z: -28, lv: 5 }, { x: 98, z: -52, lv: 5 }, { x: 34, z: -224, lv: 7 },
  ...put(SNOW_AT, [{ x: -73, z: 47, lv: 10 }, { x: -78, z: -90, lv: 11 }, { x: 80, z: -150, lv: 12 }, { x: -76, z: -200, lv: 12 }]), ...put(FIRE_AT, [{ x: -62, z: -130, lv: 15 }, { x: 80, z: -92, lv: 14 }, { x: -78, z: -19, lv: 13 }, { x: 80, z: -200, lv: 16 }])];
export const HERBS = [{ x: -30, z: -4 }, { x: -44, z: -46 }, { x: -92, z: -46 }, { x: 28, z: 10 }, { x: 50, z: -34 }, { x: -6, z: -42 }, { x: 22, z: -24 }, { x: -36, z: 34 }];
export const CAMPS = [
  // 마을 둘레
  { x: 15, z: 14, lv: 1, mobs: ['slime', 'slime', 'slime'] }, { x: -18, z: 8, lv: 1, mobs: ['minion', 'slime', 'minion'] }, { x: 36, z: 24, lv: 1, mobs: ['slime', 'slime', 'bat'] }, { x: 28, z: -12, lv: 2, mobs: ['minion', 'minion', 'rogue'] }, { x: -10, z: -20, lv: 2, mobs: ['minion', 'rogue', 'bat'] },
  // 밀밭 · 호숫가 · 바람 언덕
  { x: -42, z: 14, lv: 2, mobs: ['slime', 'minion', 'slime'] }, { x: -64, z: 66, lv: 2, mobs: ['slime', 'slime', 'slime'] }, { x: 84, z: 48, lv: 2, mobs: ['slime', 'bat', 'slime'] }, { x: -84, z: -18, lv: 3, mobs: ['bat', 'bat', 'bat'] }, { x: -40, z: -36, lv: 3, mobs: ['minion', 'rogue', 'rogue'] }, { x: 24, z: -42, fort: '강가 목책', lv: 3, mobs: ['warrior', 'minion', 'minion'] }, { x: 68, z: -14, lv: 3, mobs: ['rogue', 'warrior', 'rogue'] }, { x: 94, z: -36, lv: 3, mobs: ['bat', 'slime', 'bat'] },
  // 강 북쪽
  { x: 4, z: -92, lv: 3, mobs: ['warrior', 'rogue', 'minion'] }, { x: 36, z: -84, lv: 4, mobs: ['warrior', 'rogue', 'minion'] }, { x: -48, z: -112, lv: 4, mobs: ['bat', 'warrior', 'bat'] }, { x: -72, z: -136, fort: '숲속 은신처', lv: 4, mobs: ['rogue', 'warrior', 'rogue'] }, { x: 94, z: -118, lv: 4, mobs: ['slime', 'slime', 'warrior', 'slime'] }, { x: -8, z: -128, lv: 4, mobs: ['minion', 'warrior', 'rogue'] },
  // 폐허 둘레
  { x: 56, z: -144, lv: 5, mobs: ['warrior', 'rogue', 'minion', 'minion'] }, { x: 66, z: -170, lv: 5, mobs: ['warrior', 'warrior', 'rogue'] }, { x: 26, z: -170, fort: '폐허 전초', lv: 5, mobs: ['warrior', 'rogue', 'rogue'] }, { x: -30, z: -178, lv: 5, mobs: ['warrior', 'bat', 'rogue'] }, { x: -68, z: -176, lv: 6, mobs: ['warrior', 'rogue', 'warrior', 'rogue'] },
  { ...NEST, lv: 7, mobs: ['dragon'] },
];
// ── 탐험 ── 점령할 야영지(fort 이름이 붙은 적 무리), 숨은 보물, 필드 보스. 순서로 저장되므로 새것은 끝에 덧붙인다
export const FORTS = [[CAMPS, 'field'], [SNOW_CAMPS, 'snow'], [FIRE_CAMPS, 'fire']].flatMap(([l, reg]) => l.filter((c) => c.fort).map((c) => Object.assign(c, { reg }))); FORTS.forEach((f, i) => { f.i = i; });
export const TREASURES = [[-104, -229, 6], [-47, -226, 6], [-105, 90, 3], [-24, 90, 3], [-105, -99, 5], [105, -159, 6], [-168, 63, 10], [-346, -161, 12], [-292, -212, 12], [-276, 63, 10], [-219, -213, 12], [-164, -112, 11], [168, -96, 14], [338, -161, 16], [298, -211, 16], [345, -15, 14], [292, 59, 13], [303, -78, 15]].map(([x, z, lv]) => ({ x, z, lv }));
export const CHAMPS = [
  { name: '초원의 왕 물컹이', kind: 'slime', skin: false, x: 41, z: 88, lv: 5, hp: 2400, atk: 22, exp: 190, scale: 3.4, r: 1.9 },
  { name: '호수의 파수 골렘', kind: 'golem', skin: true, x: -266, z: 5, lv: 11, hp: 8000, atk: 40, exp: 480, scale: 1.75, r: 1.8 },
  { name: '용암 여왕 전갈', kind: 'scorpion', skin: 'fire', x: 216, z: -207, lv: 16, hp: 15000, atk: 46, exp: 850, scale: 2.5, r: 1.9 },
];
export const CLEAR = [...FORTS.map((q) => ({ x: q.x, z: q.z, r: 10.5 })), ...CHAMPS.map((q) => ({ x: q.x, z: q.z, r: 15 })), ...TREASURES.map((q) => ({ x: q.x, z: q.z, r: 2.6 }))]; // 나무·바위를 두지 않는 자리
// 돌발 전투: 싸우지 않고 돌아다닌 시간(초). first 첫 전투까지, wait 그다음부터, gold 황금 슬라임이 머무는 시간
export const EVENT = { first: 40, wait: [45, 80], gold: 28 };
export const RIDE_STAGE = 5, RIDE_SPEED = 2.1; // 말: 빌리는 단계, 걷기 대비 속도
export const RESPAWN = 25;
// 무리: 야영지마다 약한 적을 더해 큰 무리로 만든다(시련·지하·보스전은 그대로). k 체력 배율, hit 공격력 배율, exp 경험치 배율, mast 숙련이 오를 확률, busy 무리 전체에서 한꺼번에 공격하는 수
export const PACK = { k: 0.36, hit: 0.45, exp: 0.16, mast: 0.35, busy: 3 };
export const packOf = (c, skin) => { if (c.mobs.includes('dragon')) return []; const n = c.lv < 2 ? 3 : c.lv < 3 ? 5 : 9 - Math.min(4, c.mobs.length) + 1, base = skin === true ? (c.mobs.includes('wolf') ? ['wolf', 'minion'] : ['minion']) : skin === 'fire' ? (c.mobs.includes('slime') ? ['slime', 'minion'] : ['minion']) : skin === 'star' ? ['minion', 'shade'] : c.mobs.includes('slime') ? ['slime'] : c.mobs.includes('bat') ? ['bat', 'minion'] : ['minion']; return Array.from({ length: n }, (_, i) => base[i % 3 === 0 ? base.length - 1 : 0]); };
export const START = { x: 0, z: 45 };
export const VILLAGE = { x: 0, z: 50, r: 21 };
export const ARENA = { x: 0, z: -205, r: 17 };
// 이름 있는 장소: 들어서면 이름이 뜨고 지도에 적힌다
export const PLACES = [{ name: '새벽 마을', ...VILLAGE }, { name: '황금 밀밭', ...FARM, r: 20 }, { name: '바람 언덕', ...HILL, r: 18 }, { name: '거울 호수', ...LAKE, r: 25 }, { name: '속삭이는 숲', ...FOREST, r: 28 }, { name: '납골당 언덕', ...CRYPT, r: 15 }, { name: '불탄 마을', ...OLDTOWN, r: 20 }, { name: '고대 돌무리', ...STONES, r: 15 }, { name: '비룡의 둥지', ...NEST, r: 16 }, { name: '북쪽 폐허', ...ARENA, r: 24 },
  { name: '서리 야영지', ...SNOW.camp, r: 13 }, { name: '얼어붙은 호수', ...SNOW.lake, r: 26 }, { name: '눈 덮인 망루', ...SNOW.tower, r: 14 }, { name: '늑대 숲', ...SNOW.wood, r: 24 }, { name: '수정 벌판', ...SNOW.crystal, r: 20 }, { name: '얼음 궁정', ...SNOW.arena, r: 22 },
  { name: '협곡 야영지', ...FIRE.camp, r: 13 }, { name: '버려진 갱도', ...FIRE.mine, r: 15 }, { name: '용암 호수', ...FIRE.pool, r: 24 }, { name: '재의 봉우리', ...FIRE.peak, r: 24 }, { name: '기둥 바위 숲', ...FIRE.pillars, r: 17 }, { name: '분화구', ...FIRE.arena, r: 22 }];
export const STAGES = [
  { title: '재의 전조', text: '촌장 에단과 대화하기' },
  { title: '길을 막는 것들', text: '들판의 몬스터 처치', kills: 5 },
  { title: '힘을 기르다', text: '레벨 4 달성', level: 4 },
  { title: '재의 군주', text: '북쪽 폐허에서 모르벤 처치' },
  { title: '되찾은 새벽', text: '촌장 에단에게 알리기' },
  { title: '왕관의 근원', text: '동쪽 언덕의 납골당으로 들어가기' },
  { title: '왕관의 근원', text: '납골당 파수꾼 그라크 처치' },
  { title: '마지막 보고', text: '촌장 에단에게 보고하기' },
  { title: '얼어붙은 부름', text: '서쪽 관문을 지나 서리 고개로 가기' },
  { title: '얼어붙은 부름', text: '정찰병 세라와 대화하기' },
  { title: '세 개의 봉인', text: '서리 봉인 부수기', seals: 3 },
  { title: '왕관의 주인', text: '얼음 궁정에서 서리 여왕 처치' },
  { title: '새벽의 귀환', text: '촌장 에단에게 돌아가기' },
  { title: '꺼지지 않은 불씨', text: '촌장 에단과 대화하기' },
  { title: '동쪽의 불길', text: '동쪽 관문을 지나 잿불 협곡으로 가기' },
  { title: '동쪽의 불길', text: '광부 하루와 대화하기' },
  { title: '용암 심장', text: '용암 심장 부수기', vents: 3 },
  { title: '최초의 불', text: '분화구에서 화염룡 이그니스 처치' },
  { title: '마지막 귀환', text: '촌장 에단에게 돌아가기' },
  { title: '사라지는 별', text: '촌장 에단과 대화하기' },
  { title: '별의 문', text: '마을 북문 밖 별의 문으로 들어가기' },
  { title: '별의 문', text: '별지기 노아와 대화하기' },
  { title: '꺼진 등대', text: '별의 등대 밝히기', lamps: 3 },
  { title: '잿빛 왕관', text: '빈 옥좌에서 잿빛 왕 벨리안 처치' },
  { title: '긴 밤의 끝', text: '촌장 에단에게 돌아가기' },
  { title: '새벽을 지킨 자', text: '시련의 제단에서 보스와 다시 겨룰 수 있습니다' },
];
export const TALK = {
  elder: [
    ['깨어났군, 검사여. 북쪽 폐허의 재의 군주가 죽은 자들을 일으키고 있네.', '우선 마을 앞 들판의 몬스터를 다섯만 쓰러뜨려 주게. 위험하면 모닥불로 돌아와 쉬게나.'],
    ['들판의 몬스터를 다섯 쓰러뜨려 주게. 놈들이 붉게 번쩍이면 공격이 온다는 뜻이니 굴러서 피하게.'],
    ['훌륭하군. 하지만 모르벤을 상대하려면 더 강해져야 하네. 레벨 4까지 힘을 기르고, 얻은 장비는 가방에서 꼭 착용하게.'],
    ['이제 준비가 되었네. 길을 따라 북쪽 폐허로 가게. 바닥에 붉은 원이 보이면 무조건 벗어나게.'],
    ['모르벤을 쓰러뜨렸다고! 하지만 그자의 왕관은 더 오래된 곳에서 나온 물건일세.', '동쪽 언덕의 납골당 봉인이 풀렸네. 그 아래에서 왕관을 지키던 파수꾼을 멈춰 주게.', '마구간의 말도 한 필 내어 주겠네. 넓은 들판을 다니기 한결 수월할 걸세.'],
    ['납골당은 동쪽 언덕에 있네. 들어가기 전에 대장장이 브란에게 장비를 손보게.'],
    ['납골당 가장 깊은 곳에 파수꾼이 있네. 바닥의 가시를 조심하게.'],
    ['파수꾼까지 멈췄군. 이제야 이 땅의 죽은 자들이 편히 잠들겠어.', '이것은 선대의 유산일세. 자네가 받을 자격이 있네.'],
    ['왕관에는 서리 문양이 새겨져 있었네. 서쪽 서리 고개… 여왕 이스라의 땅일세.', '밀밭 너머 서쪽 관문을 열어 두라 일렀네. 고갯길을 지나면 우리 정찰병 세라의 야영지가 보일 걸세.'],
    ['서리 고개의 정찰병 세라를 찾아가게. 이제 길을 텄으니 문 앞 마차를 타도 되네.'],
    ['서리 봉인 세 개를 부숴야 여왕의 궁정이 열린다더군. 몸조심하게.'],
    ['이제 여왕만 남았네. 이 긴 밤을 끝내 주게.'],
    ['…동쪽 하늘이 밝아 오는군. 자네가 해냈어.', '재의 군주도, 파수꾼도, 여왕도 모두 왕관의 노예였네. 이제 왕관을 녹여 없애세.'],
    ['왕관을 녹인 불이 꺼지질 않네. 불길이 동쪽 하늘을 가리키고 있어.', '왕관은 잿불 협곡의 화염룡 이그니스가 제 불로 빚은 물건이라네. 그놈이 왕관을 되찾으려 깨어난 걸세.', '동쪽 관문을 열어 두라 일렀네. 고갯길 너머 협곡에 남은 광부 하루를 찾아가게.'],
    ['북문을 나서 동쪽 길을 따라가면 관문이 나오네. 용암은 절대 밟지 말게.'],
    ['협곡 야영지에서 광부 하루를 찾게. 문 안쪽 붉은 마차를 타면 금방일세.'],
    ['용암 심장 셋이 용에게 힘을 대고 있다더군. 건드리면 수호자들이 깨어날 걸세.'],
    ['이그니스가 하늘로 솟으면 붉은 원에서 벗어나게. 내려앉은 직후가 기회일세.'],
    ['불길이 잦아들었네! 왕관을 빚은 불까지 자네가 꺼뜨렸군.', '이제 정말로 끝일세. 마을 모두가 자네를 기다리고 있네.'],
    ['쉬고 있었는데 미안하네. 밤하늘을 보았나? 별이 하나씩 꺼지고 있어.', '왕관은 녹았고 빚은 불도 꺼졌지. 하지만 왕관에는 처음부터 주인이 있었네. 하늘에 갇힌 잿빛 왕… 그자가 별빛을 먹고 깨어나는 중일세.', '북문 밖, 시련의 제단 맞은편에 별의 문이 열렸네. 그 너머에 별지기가 산다고 들었네.'],
    ['별의 문은 북문 밖, 시련의 제단 맞은편에 있네. 권장 레벨은 19일세.'],
    ['별지기 노아를 찾아가게. 문을 나서면 바로 보일 걸세.'],
    ['등대를 밝히려면 그 빛 안에서 버텨야 한다더군. 물러서지 말게.'],
    ['벨리안이 마지막일세. 그자의 빛줄기는 구르면 넘을 수 있네.'],
    ['하늘을 보게! 별이 모두 돌아왔어. 자네가 해냈네, 정말로 해냈어.', '왕관도, 빚은 불도, 주인도 이제 없네. 마을 사람들이 모두 나와 있네. 함께 가세.'],
    ['새벽 마을은 언제나 자네의 집일세. 시련의 제단에서 솜씨를 갈고닦아도 좋겠지.'],
  ],
  healer: [['다친 곳을 보여 주세요. …자, 됐어요. 물약도 채워 뒀답니다.']],
  guard: [['길을 벗어나면 해골 무리가 있소. 사수는 거리를 두니 먼저 처리하는 게 좋소.', '투사는 웬만한 공격에 움찔하지 않소. 크게 휘두를 때 옆으로 구르시오.']],
  scout: [['여기까지 잘 왔어요. 모닥불 곁에 있으면 안전해요.']],
  miner: [['용암은 밟으면 데이지만, 구르면 짧은 줄기는 넘을 수 있어요. 급하면 돌다리로 건너세요.']],
  keeper: [['섬 밖으로 떨어질 걱정은 마세요. 별빛이 발밑을 붙잡아 준답니다.', '파수기의 가는 선이 보이면 옆으로 비키세요. 때리면 조준이 흐트러져요.']],
  smith: [['장비를 팔거나 강화하고 싶으면 맡겨 주시오.']],
};
// 의뢰: kill=처치 대상, drop=해당 적이 떨어뜨리는 물건, herb=들판에서 채집
export const SIDE = [
  { id: 'warriors', npc: 'guard', title: '들판의 골칫거리', text: '해골 투사 처치', need: 3, kill: 'warrior', gold: 90, exp: 90, rarity: 1, slot: 'shield', start: ['덩치 큰 해골 투사들 때문에 순찰을 못 나가고 있소. 셋만 처리해 주면 사례하겠소.'], mid: '투사는 남쪽보다 북쪽 들판에 많소. 셋을 처리해 주시오.', done: ['정말 해냈구려! 내가 아끼던 갑옷이오. 받아 주시오.'] },
  { id: 'herbs', npc: 'healer', title: '달빛꽃 채집', text: '들판의 달빛꽃 모으기', need: 5, herb: true, gold: 70, exp: 70, rarity: 1, slot: 'ring', start: ['치료제에 쓸 달빛꽃이 떨어졌어요. 들판에서 푸르게 빛나는 꽃을 다섯 송이만 모아 주시겠어요?'], mid: '푸르게 빛나는 꽃이에요. 지도에 하늘색 점으로 표시해 뒀어요.', done: ['이만하면 충분해요! 이 반지가 당신을 지켜 줄 거예요.'] },
  { id: 'runes', npc: 'smith', title: '대장장이의 부탁', text: '해골 사수에게서 룬 조각 얻기', need: 3, drop: 'rogue', gold: 60, exp: 80, rarity: 1, slot: 'weapon', start: ['해골 사수들이 지닌 룬 조각이 있으면 좋은 검을 벼릴 수 있소. 세 조각만 구해 주시오.'], mid: '룬 조각은 해골 사수에게서 나오오. 세 조각이면 되오.', done: ['완벽하오. 약속한 검이오. 앞으로 강화도 내게 맡기시오.'] },
  { id: 'dragon', npc: 'guard', title: '붉은 비룡', text: '북동쪽 둥지의 비룡 처치', need: 1, kill: 'dragon', after: 5, gold: 300, exp: 320, rarity: 2, slot: 'weapon', start: ['북동쪽 언덕에 붉은 비룡이 둥지를 틀었소. 레벨 7은 되어야 상대할 만할 거요.', '멀리서는 불을 뿜고, 가까이서는 앞을 크게 후려치니 옆이나 뒤로 도시오.'], mid: '비룡의 둥지는 폐허 동쪽, 지도 북동쪽 끝이오.', done: ['비룡을 잡았다니 믿기지 않는군! 이 무기는 당신에게 어울리오.'] },
  { id: 'spirits', npc: 'scout', title: '떠도는 냉기', text: '얼음 정령 처치', need: 5, kill: 'spirit', after: 10, gold: 220, exp: 380, rarity: 2, slot: 'armor', start: ['얼음 정령들 때문에 불씨가 자꾸 꺼져요. 다섯만 흩어 놓아 주세요.'], mid: '정령은 봉인 근처에 많아요. 얼음 파편이 퍼질 때 구르세요.', done: ['덕분에 따뜻해졌어요. 이 갑옷은 이제 당신 거예요.'] },
  { id: 'flames', npc: 'miner', title: '갱도를 막은 불꽃', text: '불꽃 정령 처치', need: 5, kill: 'flame', after: 16, gold: 420, exp: 700, rarity: 2, slot: 'ring', start: ['불꽃 정령들이 갱도 입구를 막고 있어요. 다섯만 꺼 주시면 광맥에서 캔 반지를 드릴게요.'], mid: '불꽃 정령은 용암 심장 근처에 모여 있어요.', done: ['이제 갱도로 들어갈 수 있겠어요! 약속한 반지예요.'] },
  { id: 'golems', npc: 'scout', title: '길을 막은 얼음', text: '얼음 골렘 처치', need: 2, kill: 'golem', after: 10, gold: 260, exp: 460, rarity: 2, slot: 'ring', start: ['얼음 골렘 둘이 길목을 막고 있어요. 앞에서 때리면 얼음 갑옷에 막히니 조심하세요.'], mid: '골렘이 땅을 내려친 직후가 기회예요. 가슴의 핵이 드러나요.', done: ['길이 열렸네요! 골렘의 핵으로 만든 반지예요.'] },
  { id: 'stings', npc: 'miner', title: '땅속의 독침', text: '용암 전갈 처치', need: 4, kill: 'scorpion', after: 16, gold: 480, exp: 800, rarity: 2, slot: 'armor', start: ['용암 전갈들이 갱도 밑을 파고 다녀요. 넷만 잡아 주세요.'], mid: '흙먼지가 멈추면 바로 피하세요. 그 자리에서 솟아올라요.', done: ['이제 바닥이 조용하네요. 전갈 껍질로 덧댄 갑옷이에요.'] },
  { id: 'mages', npc: 'healer', title: '지하의 저주', text: '납골당의 해골 주술사 처치', need: 4, kill: 'mage', after: 5, gold: 160, exp: 260, rarity: 2, slot: 'shield', start: ['납골당에서 저주가 새어 나와요. 주술사 넷을 쓰러뜨리면 멈출 거예요.'], mid: '주술사는 납골당 안쪽 방에 있어요.', done: ['저주가 걷혔어요! 오래 간직해 온 반지를 드릴게요.'] },
  { id: 'shades', npc: 'keeper', title: '등 뒤의 그림자', text: '별그림자 처치', need: 4, kill: 'shade', after: 22, gold: 600, exp: 700, rarity: 2, slot: 'armor', start: ['별그림자들이 꺼진 별을 주워 먹고 있어요. 넷만 쫓아 주시겠어요?', '사라졌다 싶으면 등 뒤에 있어요. 바로 구르세요.'], mid: '별그림자는 큰 섬마다 숨어 있어요.', done: ['별 몇 개가 다시 깜빡이네요. 별빛으로 짠 갑옷이에요.'] },
  { id: 'eyes', npc: 'keeper', title: '눈먼 파수기', text: '별 파수기 처치', need: 4, kill: 'sentinel', after: 22, gold: 680, exp: 800, rarity: 3, slot: 'ring', start: ['옛날에는 저를 지켜 주던 파수기들인데, 이제는 아무나 쏘아요. 넷만 편히 쉬게 해 주세요.'], mid: '파수기는 멀리서 쏘니 기둥 뒤로 돌아 다가가세요.', done: ['고마워요. 가장 오래된 파수기의 눈으로 만든 반지예요. 소중히 써 주세요.'] },
];
export const STORY = {
  intro: ['오래전, 새벽 마을의 사람들은 죽은 자를 부리던 왕관을 땅속 깊이 묻었다.', '백 년이 흐른 어느 밤, 북쪽 폐허에 보랏빛 불이 켜지고 뼈들이 일어섰다.', '길을 잃고 쓰러진 당신을 마을 사람들이 거두었다. 그리고 오늘, 당신이 눈을 떴다.'],
  end: ['왕관은 대장간의 불 속에서 천천히 녹아내렸다. 들판의 뼈들은 비로소 흙으로 돌아갔다.', '서리 고개에는 백 년 만에 봄비가 내렸다. 세라는 천막을 걷고 집으로 돌아왔다.', '사람들은 더 이상 밤을 두려워하지 않았다. 새벽이 오리라는 것을 알았으므로.', '그러나 그날 밤, 왕관을 삼킨 대장간의 불은 꺼지지 않았다.\n불길은 동쪽을 향해 몸을 기울이고 있었다.'],
  end2: ['이그니스가 쓰러지자 협곡의 용암은 검은 돌로 굳어 갔다.', '광부들은 갱도를 다시 열었고, 대장간의 불은 평범한 불로 돌아왔다.', '왕관을 빚은 불도, 왕관을 쓴 자도 이제 없다. 사람들은 그렇게 믿었다.', '그날 밤, 촌장은 하늘을 올려다보다 걸음을 멈추었다.\n별 하나가 소리 없이 꺼졌다.'],
  end3: ['벨리안이 무너지자, 그가 삼킨 별들이 하나씩 하늘로 돌아갔다.', '노아는 등대 셋에 불을 나누어 붙였다. 이제 별지기는 혼자가 아니었다.', '마을 사람들은 밤새 잠들지 않고 하늘을 보았다. 처음으로, 밤이 아름답다고 말하면서.', '그리고 새벽이 왔다. 누구의 왕관도 필요 없는 새벽이.', '잿빛 왕관 — 끝.\n플레이해 주셔서 고맙습니다.\n\n해골 KayKit (Kay Lousberg) · 건물·던전·몬스터 Quaternius · 장비 그림 Flare (CC-BY-SA 3.0) · 엔진 Three.js'],
};
