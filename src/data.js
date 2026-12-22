// ── 밸런스 수치는 모두 이 파일에서 조정 ──
export const PLAYER = {
  hp: 100, hpUp: 20, mp: 50, mpUp: 6, atk: 12, atkUp: 3.2, speed: 6.4, mpRegen: 3.2, maxLevel: 20, potions: 3, maxPotions: 5, potionHeal: 0.5,
};
export const expNeed = (lv) => 50 + lv * 45;
export const SKILLS = {
  spin: { name: '회전 베기', mp: 14, cd: 6, mult: 0.95, radius: 4.2 },
  wave: { name: '검기 방출', mp: 18, cd: 8, mult: 2.4, range: 18 },
};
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
};
export const BOSS = { name: '재의 군주 모르벤', hp: 2900, atk: 27, exp: 300, speed: 2.7, scale: 2.1 };
export const GUARDIAN = { name: '납골당 파수꾼 그라크', hp: 4200, atk: 32, exp: 420, speed: 3.1, scale: 2.2 };
export const CRYPT = { x: 41, z: -22 };
export const CHESTS = [{ x: -45, z: 24 }, { x: 46, z: 15 }, { x: -45, z: -50 }, { x: 45, z: -64 }];
export const HERBS = [{ x: -27, z: 12 }, { x: -23, z: -5 }, { x: -45, z: -10 }, { x: 23, z: 23 }, { x: 37, z: 7 }, { x: -9, z: 1 }, { x: 13, z: 1 }, { x: -35, z: 17 }];
export const CAMPS = [
  { x: 15, z: 14, lv: 1, mobs: ['minion', 'minion', 'minion'] },
  { x: -18, z: 13, lv: 1, mobs: ['minion', 'minion'] },
  { x: 27, z: -5, lv: 2, mobs: ['minion', 'minion', 'rogue'] },
  { x: -15, z: -13, lv: 2, mobs: ['minion', 'rogue', 'minion'] },
  { x: 18, z: -27, lv: 3, mobs: ['warrior', 'minion', 'minion'] },
  { x: -27, z: -33, lv: 4, mobs: ['warrior', 'rogue', 'minion'] },
  { x: 32, z: -46, lv: 4, mobs: ['warrior', 'rogue', 'rogue'] },
];
export const RESPAWN = 25;
export const START = { x: 0, z: 45 };
export const VILLAGE = { x: 0, z: 50, r: 21 };
export const ARENA = { x: 0, z: -66, r: 17 };
export const POND = { x: -36, z: 0, r: 9 };
export const STAGES = [
  { title: '재의 전조', text: '촌장 에단과 대화하기' },
  { title: '길을 막는 뼈들', text: '해골 처치', kills: 5 },
  { title: '힘을 기르다', text: '레벨 4 달성', level: 4 },
  { title: '재의 군주', text: '북쪽 폐허에서 모르벤 처치' },
  { title: '되찾은 새벽', text: '촌장 에단에게 알리기' },
  { title: '왕관의 근원', text: '동쪽 언덕의 납골당으로 들어가기' },
  { title: '왕관의 근원', text: '납골당 파수꾼 그라크 처치' },
  { title: '마지막 보고', text: '촌장 에단에게 보고하기' },
  { title: '평온한 나날', text: '납골당에 다시 도전해 장비 모으기' },
];
export const TALK = {
  elder: [
    ['깨어났군, 검사여. 북쪽 폐허의 재의 군주가 죽은 자들을 일으키고 있네.', '우선 마을 앞 들판의 해골을 다섯만 쓰러뜨려 주게. 위험하면 모닥불로 돌아와 쉬게나.'],
    ['들판의 해골을 다섯 쓰러뜨려 주게. 놈들이 붉게 번쩍이면 공격이 온다는 뜻이니 굴러서 피하게.'],
    ['훌륭하군. 하지만 모르벤을 상대하려면 더 강해져야 하네. 레벨 4까지 힘을 기르고, 얻은 장비는 가방에서 꼭 착용하게.'],
    ['이제 준비가 되었네. 길을 따라 북쪽 폐허로 가게. 바닥에 붉은 원이 보이면 무조건 벗어나게.'],
    ['모르벤을 쓰러뜨렸다고! 하지만 그자의 왕관은 더 오래된 곳에서 나온 물건일세.', '동쪽 언덕의 납골당 봉인이 풀렸네. 그 아래에서 왕관을 지키던 파수꾼을 멈춰 주게.'],
    ['납골당은 동쪽 언덕에 있네. 들어가기 전에 대장장이 브란에게 장비를 손보게.'],
    ['납골당 가장 깊은 곳에 파수꾼이 있네. 바닥의 가시를 조심하게.'],
    ['파수꾼까지 멈췄군. 이제야 이 땅의 죽은 자들이 편히 잠들겠어.', '이것은 선대의 유산일세. 자네가 받을 자격이 있네.'],
    ['자네 덕에 마을에 새벽이 돌아왔네. 납골당에는 아직 쓸 만한 유물이 남아 있을 걸세.'],
  ],
  healer: [['다친 곳을 보여 주세요. …자, 됐어요. 물약도 채워 뒀답니다.']],
  guard: [['길을 벗어나면 해골 무리가 있소. 사수는 거리를 두니 먼저 처리하는 게 좋소.', '투사는 웬만한 공격에 움찔하지 않소. 크게 휘두를 때 옆으로 구르시오.']],
  smith: [['장비를 팔거나 강화하고 싶으면 맡겨 주시오.']],
};
// 의뢰: kill=처치 대상, drop=해당 적이 떨어뜨리는 물건, herb=들판에서 채집
export const SIDE = [
  { id: 'warriors', npc: 'guard', title: '들판의 골칫거리', text: '해골 투사 처치', need: 3, kill: 'warrior', gold: 90, exp: 90, rarity: 1, slot: 'armor', start: ['덩치 큰 해골 투사들 때문에 순찰을 못 나가고 있소. 셋만 처리해 주면 사례하겠소.'], mid: '투사는 남쪽보다 북쪽 들판에 많소. 셋을 처리해 주시오.', done: ['정말 해냈구려! 내가 아끼던 갑옷이오. 받아 주시오.'] },
  { id: 'herbs', npc: 'healer', title: '달빛꽃 채집', text: '들판의 달빛꽃 모으기', need: 5, herb: true, gold: 70, exp: 70, rarity: 1, slot: 'ring', start: ['치료제에 쓸 달빛꽃이 떨어졌어요. 들판에서 푸르게 빛나는 꽃을 다섯 송이만 모아 주시겠어요?'], mid: '푸르게 빛나는 꽃이에요. 지도에 하늘색 점으로 표시해 뒀어요.', done: ['이만하면 충분해요! 이 반지가 당신을 지켜 줄 거예요.'] },
  { id: 'runes', npc: 'smith', title: '대장장이의 부탁', text: '해골 사수에게서 룬 조각 얻기', need: 3, drop: 'rogue', gold: 60, exp: 80, rarity: 1, slot: 'weapon', start: ['해골 사수들이 지닌 룬 조각이 있으면 좋은 검을 벼릴 수 있소. 세 조각만 구해 주시오.'], mid: '룬 조각은 해골 사수에게서 나오오. 세 조각이면 되오.', done: ['완벽하오. 약속한 검이오. 앞으로 강화도 내게 맡기시오.'] },
  { id: 'mages', npc: 'healer', title: '지하의 저주', text: '납골당의 해골 주술사 처치', need: 4, kill: 'mage', after: 5, gold: 160, exp: 260, rarity: 2, slot: 'ring', start: ['납골당에서 저주가 새어 나와요. 주술사 넷을 쓰러뜨리면 멈출 거예요.'], mid: '주술사는 납골당 안쪽 방에 있어요.', done: ['저주가 걷혔어요! 오래 간직해 온 반지를 드릴게요.'] },
];
