// ── 밸런스 수치는 모두 이 파일에서 조정 ──
export const PLAYER = {
  hp: 100, hpUp: 20, mp: 50, mpUp: 6, atk: 12, atkUp: 3.2, speed: 6.4, mpRegen: 3.2, maxLevel: 10, potions: 3, maxPotions: 5, potionHeal: 0.5,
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
};
export const BOSS = { name: '재의 군주 모르벤', hp: 2300, atk: 25, exp: 300, speed: 2.7, scale: 2.1 };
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
  { title: '되찾은 새벽', text: '마을의 위협이 사라졌다' },
];
export const TALK = {
  elder: [
    ['깨어났군, 검사여. 북쪽 폐허의 재의 군주가 죽은 자들을 일으키고 있네.', '우선 마을 앞 들판의 해골을 다섯만 쓰러뜨려 주게. 위험하면 모닥불로 돌아와 쉬게나.'],
    ['들판의 해골을 다섯 쓰러뜨려 주게. 놈들이 붉게 번쩍이면 공격이 온다는 뜻이니 굴러서 피하게.'],
    ['훌륭하군. 하지만 모르벤을 상대하려면 더 강해져야 하네. 북쪽으로 갈수록 강한 적이 나오니 레벨 4까지 힘을 기르게.'],
    ['이제 준비가 되었네. 길을 따라 북쪽 폐허로 가게. 바닥에 붉은 원이 보이면 무조건 벗어나게.'],
    ['자네가 새벽을 되찾아 주었네. 이 마을은 자네의 이름을 잊지 않을 걸세.'],
  ],
  healer: [['다친 곳을 보여 주세요. …자, 됐어요. 물약도 채워 뒀답니다.']],
  guard: [['길을 벗어나면 해골 무리가 있소. 사수는 거리를 두니 먼저 처리하는 게 좋소.', '투사는 웬만한 공격에 움찔하지 않소. 크게 휘두를 때 옆으로 구르시오.']],
};
