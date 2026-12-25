// 게임에 쓰는 모든 그림 아이콘. 64×64 좌표의 각진 면으로 그려 3D 화면과 느낌을 맞춘다
const P = (d, f, x = '') => `<path d="${d}" fill="${f}" ${x}/>`, L = (d, c, w = 4, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}/>`, O = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
const turn = (a, s) => `<g transform="rotate(${a} 32 32)">${s}</g>`, svg = (s, c = '') => `<svg class="ico ${c}" viewBox="0 0 64 64" aria-hidden="true">${s}</svg>`;
const G = '#e9bd63', D = '#a87527', W = '#fff3cf';
// ── 장비: 모양은 단계(1~6), 색은 등급(0~3)을 따른다 ──
const TONE = [['#e3eaee', '#a5b1ba', '#7c8993'], ['#a3d8f6', '#4f93ca', '#2f6699'], ['#dcb4ff', '#8d52d3', '#5c2f94'], ['#ffd27a', '#e8842c', '#a9501a']], GEM = ['#9fb0bb', '#5cc8ff', '#ff5a6a', '#7fe0ff'];
const trim = (t, r) => (r === 3 ? ['#fff0c0', '#d9a33c'] : t >= 5 || r === 2 ? [G, D] : t >= 3 ? ['#cfd8df', '#8d9aa6'] : ['#a3825a', '#6f5a42']);
const star = P('M32 13L34 18L39 19L35 22.5L36 28L32 25L28 28L29 22.5L25 19L30 18Z', '#fff3b8');
function sword(t, r) {
  const [a, b, c] = TONE[r], [g, h] = trim(t, r), w = [0, -1, 0, 1, 0.5, 2, 2][t], y = t === 1 ? 10 : 2; let s = '';
  if (t === 6) s += P('M25 12L17 19L23 22L16 31L26 34Z', c) + P('M39 12L47 19L41 22L48 31L38 34Z', c);
  s += P(`M32 ${y}L${39 + w} ${y + 11}L${37 + w} 42H32Z`, b) + P(`M32 ${y}L${25 - w} ${y + 11}L${27 - w} 42H32Z`, a);
  if (r === 3) s += star; else if (t === 4) s += L('M32 13L35 18L31 22L35 26L31 31', W, 2); else if (t >= 3) s += P('M31 12H33V38H31Z', c);
  s += t >= 5 ? P('M12 36L32 43V50L18 47Z', g) + P('M52 36L32 43V50L46 47Z', h) : t >= 3 ? P('M16 40L32 43V49L18 47Z', g) + P('M48 40L32 43V49L46 47Z', h) : P('M20 42H32V47H20Z', g) + P('M32 42H44V47H32Z', h);
  return turn(42, s + P('M29 48H32V58H29Z', '#7a4a2c') + P('M32 48H35V58H32Z', '#54301c') + P('M32 55L37 59.5L32 64L27 59.5Z', g) + P('M32 41L36 45.5L32 50L28 45.5Z', GEM[r]));
}
function bow(t, r) {
  const [a, b, c] = TONE[r], [g, h] = trim(t, r), k = t >= 5 ? 3 : 0; let s = L('M7 27L32 45L57 27', '#efe4c8', 1.8);
  s += P(`M32 10L${10 - k} 18L5 29L13 26L32 20Z`, a) + P(`M32 10L${54 + k} 18L59 29L51 26L32 20Z`, b); if (t === 6) s += P('M14 16L9 7L22 13Z', c) + P('M50 16L55 7L42 13Z', c);
  s += P('M28 12H32V60H28Z', '#8d5a36') + P('M32 12H36V60H32Z', '#5e3820') + P('M26 36H38V41H26Z', h) + P('M32 2L36 11H33.4V44H30.6V11H28Z', W); if (t >= 3) s += P('M27 14H32V21H27Z', g) + P('M32 14H37V21H32Z', h);
  return turn(42, s + (t >= 4 || r ? P('M32 46L36 50.5L32 55L28 50.5Z', GEM[r]) : ''));
}
function staff(t, r) {
  const [a, b, c] = TONE[r], [g, h] = trim(t, r); let s = P('M29.5 24H32V63H29.5Z', '#9a6a42') + P('M32 24H34.5V63H32Z', '#5e3820');
  s += t >= 5 ? P('M32 30L17 22L15 7L22 17L32 25Z', g) + P('M32 30L47 22L49 7L42 17L32 25Z', h) : t >= 3 ? P('M32 30L20 22L20 12L25 19L32 25Z', g) + P('M32 30L44 22L44 12L39 19L32 25Z', h) : P('M26 24H32V30H26Z', g) + P('M32 24H38V30H32Z', h);
  s += P('M32 2L24 13L32 25Z', a) + P('M32 2L40 13L32 25Z', b) + P('M24 13L32 10L40 13L32 25Z', '#ffffff30'); if (t === 6) s += P('M32 34L38 38L32 42L26 38Z', c); if (r === 3) s += P('M32 7L34 12L39 13.5L34 15L32 20L30 15L25 13.5L30 12Z', '#fff3b8');
  return turn(42, s + P('M28 46H36V50H28Z', h));
}
function armor(t, r) {
  const [a, b, c] = r || t > 1 ? TONE[r] : ['#b07c50', '#825736', '#5e3c24'], [g, h] = trim(t, r); let s = P('M14 14L25 8L32 14V58L20 52L17 34L9 30Z', a) + P('M50 14L39 8L32 14V58L44 52L47 34L55 30Z', b);
  s += t >= 5 ? P('M15 12L2 15L7 31L20 27Z', g) + P('M49 12L62 15L57 31L44 27Z', h) : P('M14 14L6 20L9 31L19 27Z', a) + P('M14 14L6 20L9 31L19 27Z', '#ffffff40') + P('M50 14L58 20L55 31L45 27Z', c); s += P('M25 8L32 14L39 8L37 16L32 21L27 16Z', h);
  if (t === 6) for (const y of [27, 34, 41]) for (const x of [21, 28.5, 36]) s += P(`M${x} ${y}h7l-3.5 6z`, '#ffffff38'); else s += P('M20 31L32 36L44 31L43.5 35L32 40L20.5 35Z', '#00000038');
  if (t === 4) s += L('M26 42L30 45L26 48M38 42L34 45L38 48', W, 1.8); return s + P('M19 45L32 50L45 45L44 50L32 55.5L20 50Z', t >= 3 ? g : '#00000048') + P('M32 22L36 27L32 32L28 27Z', GEM[r]);
}
function ring(t, r) {
  const m = t >= 5 || r === 3 ? ['#ffe39a', G, D] : t >= 2 || r ? ['#eef3f7', '#b4c0ca', '#7c8995'] : ['#e0a070', '#b87345', '#84492a'], [a, b] = TONE[r], w = t >= 5 ? 14 : t >= 3 ? 11 : 9;
  let s = P('M32 22a19 19 0 1 0 .01 0ZM32 29a12 12 0 1 1-.01 0Z', m[1], 'fill-rule="evenodd"') + P('M32 22a19 19 0 0 0-19 19h7a12 12 0 0 1 12-12Z', m[0]) + P('M51 41a19 19 0 0 1-19 19v-7a12 12 0 0 0 12-12Z', m[2]);
  if (t >= 4) s += P('M14 24L20 18L24 26L18 30Z', b) + P('M50 24L44 18L40 26L46 30Z', b); return s + P(`M${32 - w} 12L32 4V28Z`, a) + P(`M${32 + w} 12L32 4V28Z`, b) + P(`M${32 - w} 12L32 4L${32 + w} 12L32 15.5Z`, '#ffffff80');
}
const KIND = { warrior: sword, ranger: bow, mage: staff };
export const itemIcon = (it, cls) => svg((it.k === 'weapon' ? KIND[cls] : it.k === 'armor' ? armor : ring)(Math.min(6, Math.max(1, Math.round(it.t))), it.r));
// ── 기술·특성·보스·공용 ──
const arrow = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${P('M-2 0H2V22H-2Z', '#b98a52') + P('M-7 20H7L0 33Z', '#e3eaee') + P('M0 20H7L0 33Z', '#a5b1ba') + P('M-2 0L-6 -5V4L0 9L6 4V-5L2 0Z', '#d9584a')}</g>`;
const target = O(32, 32, 27, '#8f2f27') + O(32, 32, 22, '#f3e4c0') + O(32, 32, 16, '#c94a3a') + O(32, 32, 9, '#f3e4c0') + O(32, 32, 4, '#8f2f27');
const rock = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${P('M4 -4L34 -36L14 6Z', '#ffcf5a') + P('M-8 -6L18 -34L4 0Z', '#ff8a3d') + P('M6 8L38 -20L8 14Z', '#e8552e') + P('M-16 2L-8 -10L6 -10L14 2L8 14L-8 15Z', '#7b5a4c') + P('M-8 -10L6 -10L2 0L-10 4L-16 2Z', '#b58a72')}</g>`;
const I = {
  spin: L('M52 24A22 22 0 1 0 52 42', '#8fd4ff', 7) + L('M42 27A12 12 0 1 0 42 38', '#dff4ff', 5) + P('M44 26L60 26L56 11Z', '#8fd4ff'),
  wave: P('M20 4C62 8 62 56 20 60C42 46 42 18 20 4Z', '#ffd873') + P('M20 4C52 14 52 50 20 60C42 46 42 18 20 4Z', '#fff2bd') + L('M8 20H22M4 32H26M8 44H22', '#e9bd63', 4),
  judge: P('M32 2L41 13V40H32Z', '#e8a53a') + P('M32 2L23 13V40H32Z', '#ffe9a8') + P('M14 38H50V44H14Z', D) + P('M29 44H35V55H29Z', '#7a4a2c') + L('M10 12L15 19M54 12L49 19M6 30H13M58 30H51', '#ffe08a', 4) + P('M32 54L37 58.5L32 63L27 58.5Z', G),
  rain: arrow(14, 8) + arrow(32, 24) + arrow(50, 8), pierce: target + turn(-48, arrow(32, 26, 1.1)),
  storm: P('M8 8H56L50 17H14Z', '#c9e8ea') + P('M14 21H52L45 30H20Z', '#94cdd2') + P('M20 34H45L39 43H25Z', '#5fa5ad') + P('M26 47H39L31 61Z', '#3c7d86'),
  blast: P('M32 2L39 18L55 9L48 26L62 33L47 39L54 56L38 48L31 62L25 47L9 55L16 39L2 31L17 25L10 9L26 18Z', '#e8552e') + P('M32 14L37 25L47 21L42 30L51 34L41 37L44 47L35 42L31 51L27 41L17 45L22 36L13 31L23 28L19 18L28 24Z', '#ffb03d') + P('M32 25L39 32L32 40L25 32Z', '#fff2bd'),
  meteor: rock(25, 44, 1), meteors: rock(17, 27, 0.55) + rock(46, 31, 0.5) + rock(28, 52, 0.68),
  power: P('M12 30L20 20H46L52 30V44L44 56H22L12 46Z', '#dba273') + P('M46 20L52 30V44L44 56H33V20Z', '#b67a4e') + L('M27 21V34M35 21V34M43 22V34', '#8a5531', 3) + P('M12 34H34V43H16Z', '#edbd92') + P('M20 56H46V62H20Z', '#8f2f27') + L('M12 12L17 17M32 5V13M52 12L47 17', '#ffe08a', 4),
  heart: P('M32 58L6 32L8 14L20 8L32 18Z', '#f0705f') + P('M32 58L58 32L56 14L44 8L32 18Z', '#b93a35') + P('M12 17L20 12L26 17L15 27Z', '#ffb3a4'),
  target, drop: P('M32 4L14 34L16 48L32 60Z', '#8fd0ff') + P('M32 4L50 34L48 48L32 60Z', '#3f86cf') + P('M22 36L28 30V48L23 44Z', '#e0f3ff'),
  glass: P('M12 4H52V11H12ZM12 53H52V60H12Z', G) + P('M32 4H52V11H32ZM32 53H52V60H32Z', D) + P('M17 11H47L46 20L35 32L46 44L47 53H17L18 44L29 32L18 20Z', '#d9ecf2') + P('M22 20H42L32 30Z', '#e8a53a') + P('M20 53L32 40L44 53Z', '#e8a53a'),
  star: P('M32 3L40 23L61 25L45 38L50 59L32 48Z', D) + P('M32 3L24 23L3 25L19 38L14 59L32 48Z', G), skull: P('M10 28L18 8H46L54 28L48 42H16Z', '#efe6d0') + P('M32 8H46L54 28L48 42H32Z', '#c9bc9c') + P('M20 42H44V56H20Z', '#ddd1b3') + P('M17 24L28 27L25 36L17 34Z', '#4b2a5f') + P('M47 24L36 27L39 36L47 34Z', '#4b2a5f') + L('M27 46V55M32 46V55M37 46V55', '#5b4a3a', 2.4),
  shield: P('M32 4L10 12V34L32 60Z', '#c3ced8') + P('M32 4L54 12V34L32 60Z', '#7f8d9b') + P('M32 15L20 19V32L32 47Z', '#6fa3cf') + P('M32 15L44 19V32L32 47Z', '#40709c'),
  ice: L('M32 5V59M9 18L55 46M55 18L9 46', '#8fdcff', 5) + L('M24 9L32 16L40 9M24 55L32 48L40 55M9 28L18 24L16 14M55 36L46 40L48 50M55 28L46 24L48 14M9 36L18 40L16 50', '#d8f4ff', 3.5),
  dragon: P('M8 6L24 18H42L58 6L50 28L44 46L32 60L20 46L14 28Z', '#d9543c') + P('M42 18L58 6L50 28L44 46L32 60V18Z', '#9b2f28') + P('M17 28L28 33L26 38L18 35Z', '#ffd45a') + P('M47 28L36 33L38 38L46 35Z', '#ffd45a') + P('M27 49L30 47V53ZM37 49L34 47V53Z', '#3a1210'),
  crown: P('M8 50V16L20 29L32 9V50Z', '#ffe08a') + P('M56 50V16L44 29L32 9V50Z', '#d79b34') + P('M8 46H56V56H8Z', '#a87527') + P('M32 45L37 51L32 57L27 51Z', '#d9434f'),
  portal: O(32, 32, 28, '#4a3a86') + O(32, 32, 21, '#7a5fd0') + O(32, 32, 13, '#b7a2ff') + P('M32 12L36 28L52 32L36 36L32 52L28 36L12 32L28 28Z', '#fff6d8'),
  dodge: P('M24 14L40 14L38 32L56 42V52H22Z', '#a9764a') + P('M38 32L56 42V52H38Z', '#7f5433') + P('M22 50H57V56H22Z', '#4b2e1c') + P('M24 14H40V20H24Z', '#d9b483') + L('M4 24H17M8 35H18M4 46H16', '#dff0f5', 4),
  potion: P('M25 4H39V12H25Z', '#a9764a') + P('M27 12H37V24L52 46L46 60H18L12 46L27 24Z', '#dcebef') + P('M20 38H44L49 47L44 57H20L15 47Z', '#e0483c') + P('M32 38H44L49 47L44 57H32Z', '#a92a2a') + P('M21 42L26 40V50L20 48Z', '#ffa796'),
  coin: O(32, 34, 26, '#9a6a1c') + O(32, 31, 26, '#f0c25a') + O(32, 31, 19, '#d79b34') + P('M20 39V25L26 31L32 22L38 31L44 25V39Z', '#fff0bd'),
  lock: L('M20 31V21a12 12 0 0 1 24 0v10', '#f3dca4', 6) + P('M13 28H51V57H13Z', G) + P('M32 28H51V57H32Z', '#c08d35') + O(32, 40, 4.5, '#3a2414') + P('M30 40H34V49H30Z', '#3a2414'),
  unlock: L('M20 31V17a12 12 0 0 1 24 0v3', '#cdb88c', 6) + P('M13 28H51V57H13Z', '#a99a80') + P('M32 28H51V57H32Z', '#7f725c') + O(32, 40, 4.5, '#3a2414') + P('M30 40H34V49H30Z', '#3a2414'),
  up: P('M32 6L56 34H42V56H32Z', '#4fae4a') + P('M32 6L8 34H22V56H32Z', '#a5ec8d'), sort: P('M10 14H54V21H10ZM10 29H42V36H10ZM10 44H30V51H10Z', '#f3dca4'),
  bag: P('M20 20C20 4 44 4 44 20H38C38 12 26 12 26 20Z', '#c99a4b') + P('M12 24L18 18H46L52 24V56H12Z', '#a8683c') + P('M32 18H46L52 24V56H32Z', '#804a29') + P('M12 32H52V38L32 44L12 38Z', '#5e331c') + P('M28 36H36V46H28Z', G),
  anvil: P('M4 16H60V24L44 32V40L52 50V56H12V50L20 40V32L4 24Z', '#aab4bc') + P('M32 16H60V24L44 32V40L52 50V56H32Z', '#76828c'),
  fuse: P('M6 14H26V24L16 34L6 24Z', '#7cc6ff') + P('M38 14H58V24L48 34L38 24Z', '#d9cdb4') + L('M16 38L27 46M48 38L37 46', '#f3dca4', 4) + P('M32 38L44 49L32 62L20 49Z', '#ffd27a') + P('M32 38L44 49L32 62Z', '#e8842c'),
  home: P('M10 58V32L32 14L54 32V58Z', '#ecd6a6') + P('M32 14L54 32V58H32Z', '#c9a86f') + P('M3 34L32 8L61 34L56 39L32 18L8 39Z', '#b5442f') + P('M26 58V42H38V58Z', '#6b4325'),
  tower: P('M12 60V20H20V27H28V16H36V27H44V20H52V60Z', '#a79c90') + P('M32 27H36V16H36V27H44V20H52V60H32Z', '#7b7168') + P('M26 60V46C26 38 38 38 38 46V60Z', '#33291f'),
  flame: P('M32 3C36 18 54 24 50 44C48 56 40 62 32 62C22 62 13 54 14 42C15 32 24 30 22 18C30 22 32 14 32 3Z', '#e8552e') + P('M33 30C36 38 43 42 40 51C38 57 34 59 31 59C26 59 22 54 24 48C26 43 31 40 33 30Z', '#ffc05a'),
  talk: P('M8 12H56V44H32L20 56V44H8Z', '#f3dca4') + L('M19 24H45M19 33H37', '#6b4325', 4),
  hand: P('M18 32V16H25V29H28V9H35V29H38V13H45V33L50 26L55 30L44 54H25Z', '#f3dca4'),
  quest: P('M14 8H46L52 14V56H20L14 50Z', '#ead7a8') + P('M46 8L52 14V56H44V8Z', '#c4a86f') + P('M22 20H40V23H22ZM22 29H40V32H22ZM22 38H34V41H22Z', '#6d5030'),
  map: P('M6 14L23 8V50L6 56Z', '#ead7a8') + P('M23 8L41 14V56L23 50Z', '#c9ae76') + P('M41 14L58 8V50L41 56Z', '#ead7a8') + L('M14 42L24 32L32 38L40 28', '#a63a2c', 3.5, 'stroke-dasharray="5 6"') + L('M43 17L50 24M50 17L43 24', '#a63a2c', 4),
  close: L('M14 14L50 50M50 14L14 50', '#f3dca4', 8), pause: P('M16 10H27V54H16ZM37 10H48V54H37Z', '#f3dca4'), next: P('M10 14H54L32 50Z', '#9c3b2c'),
  horse: P('M20 60L22 40L12 42L6 34L22 16L28 4L34 14L48 24L56 44V60Z', '#a86a3e') + P('M34 14L48 24L56 44V60H40L42 38L30 26Z', '#6f4024') + P('M28 4L34 14L48 24L56 44L60 40L54 20L42 10Z', '#3a2418') + P('M6 34L12 42L18 38L12 30Z', '#d9b483') + O(24, 23, 2.6, '#1d120c') + L('M13 27L20 37L30 30', '#e9bd63', 3.5),
  corner: L('M3 62V14L14 3H62', '#e2b45c', 5) + L('M12 46V19L19 12H46', '#9a6d2c', 2.5) + P('M14 3L26 14L14 26L3 14Z', '#e2b45c') + P('M14 9L20 14L14 20L9 14Z', '#7c2f2a'),
};
Object.assign(I, { sword: sword(2, 0), bow: bow(2, 0), staff: staff(3, 1) });
// ── 등록 스킬 · 룬 · 핵심 특성 ──
const flame = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${P('M0 -30L14 -10L20 -16L20 8L10 26H-10L-20 8L-17 -10L-8 -4Z', '#e8552e') + P('M1 -12L10 4L10 16L4 26H-6L-11 14L-9 4L-3 8Z', '#ffb03d') + P('M0 8L5 17L0 26L-5 17Z', '#fff2bd')}</g>`;
const bolt = (x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k})">${P('M6 -28L-14 4H-2L-8 28L14 -6H2Z', '#ffd84a') + P('M6 -28L-14 4H-6L4 -14Z', '#fff3b8')}</g>`;
const blade = (x, y, a, k = 1) => `<g transform="translate(${x} ${y}) rotate(${a}) scale(${k})">${P('M0 -26L6 -16V8H0Z', '#a5b1ba') + P('M0 -26L-6 -16V8H0Z', '#e3eaee') + P('M-10 8H10V13H-10Z', G) + P('M-3 13H3V23H-3Z', '#7a4a2c')}</g>`;
const shaft = (a, k = 1) => `<g transform="translate(32 58) rotate(${a}) scale(${k})">${P('M-2 -42H2V0H-2Z', '#b98a52') + P('M-7 -40H0V-54Z', '#e3eaee') + P('M7 -40H0V-54Z', '#a5b1ba')}</g>`;
Object.assign(I, {
  tree: P('M32 3L52 32H42L56 50H8L22 32H12Z', '#5f9a52') + P('M32 3L52 32H42L56 50H32Z', '#3f7440') + P('M27 50H37V62H27Z', '#8d5a36'), bridge: P('M2 26C20 10 44 10 62 26V38H54C54 26 38 24 38 38H26C26 24 10 26 10 38H2Z', '#b0a08c') + P('M2 26C20 10 44 10 62 26V30C44 15 20 15 2 30Z', '#dccdb2') + L('M4 48C12 42 18 54 28 48S44 42 60 48', '#5b9db0', 5),
  slam: P('M20 4H50V24H20Z', '#aab4bc') + P('M36 4H50V24H36Z', '#76828c') + P('M32 24H38V42H32Z', '#8d5a36') + P('M4 50L18 44L30 50L42 43L60 50L50 60H14Z', '#7b5a4c') + P('M32 44L26 52L34 54L29 61', '#ffcf5a') + L('M8 38L14 42M56 38L50 42', '#ffe08a', 4),
  dash: L('M4 20H24M2 32H18M4 44H24', '#8fd4ff', 5) + blade(40, 32, 90, 1.05),
  throw: L('M54 40A24 24 0 1 1 48 14', '#8fd4ff', 5) + P('M42 4L58 12L44 24Z', '#8fd4ff') + blade(31, 34, 45, 0.85),
  fan: shaft(-40, 0.95) + shaft(40, 0.95) + shaft(-20) + shaft(20) + shaft(0),
  trap: P('M6 46H58V56H6Z', '#76828c') + P('M6 46L12 22L18 46ZM18 46L25 16L32 46ZM32 46L39 16L46 46ZM46 46L52 22L58 46Z', '#c9d3da') + O(32, 47, 8, '#e8552e') + O(32, 47, 4, '#ffd27a'),
  seek: L('M8 54C8 26 26 44 30 28C33 16 40 14 46 15', '#8ff0b0', 5) + P('M42 4L60 15L43 27Z', '#e3eaee') + P('M60 15L43 27L46 15Z', '#a5b1ba') + O(50, 48, 10, '#c94a3a') + O(50, 48, 5, '#f3e4c0'),
  ball: `<g transform="rotate(48 32 32)">${flame(32, 32, 1.12)}</g>`, fire: flame(32, 34, 1.08),
  arc: bolt(20, 32, 1.05) + L('M32 22L44 14L42 26L58 20M30 44L42 40L42 52L58 46', '#ffe98a', 4), volt: bolt(32, 32, 1.12),
  lance: turn(45, P('M32 0L40 16L36 62H32Z', '#4f93ca') + P('M32 0L24 16L28 62H32Z', '#c8f0ff') + P('M18 26L28 34L27 46ZM46 26L36 34L37 46Z', '#8fdcff')),
  ray: turn(45, P('M24 0H40V46H24Z', '#6fc6ff') + P('M29 0H35V46H29Z', '#f0fbff')) + P('M4 44L20 40L24 60L10 62Z', '#dcb4ff') + P('M20 40L24 60L14 52Z', '#8d52d3'),
  multi: turn(-18, arrow(20, 14, 1.15)) + arrow(32, 12, 1.3) + turn(18, arrow(44, 14, 1.15)),
  chain: L('M28 22L36 14A10 10 0 0 1 50 28L42 36', '#cfd8df', 7) + L('M36 42L28 50A10 10 0 0 1 14 36L22 28', '#8d9aa6', 7) + L('M25 39L39 25', G, 6),
  boom: O(28, 38, 20, '#4a4055') + O(22, 32, 6, '#8d82a0') + P('M36 14L46 20L42 27L32 21Z', '#76828c') + L('M42 16C46 8 52 8 54 12', '#b98a52', 4) + P('M54 2L57 9L63 10L58 15L59 22L53 18L48 21L50 14L46 9L52 9Z', '#ffcf5a'),
  wide: O(32, 32, 9, G) + L('M32 14V4M32 50V60M14 32H4M50 32H60', '#8fd4ff', 5) + `<circle cx="32" cy="32" r="19" fill="none" stroke="#8fd4ff" stroke-width="4"/>`,
  focus: L('M41 41L57 57', '#8d5a36', 9) + O(26, 26, 22, G) + O(26, 26, 16, '#bfe6f5') + P('M26 12L30 22L40 26L30 30L26 40L22 30L12 26L22 22Z', '#fff'),
  haste: P('M4 10L26 32L4 54L12 32Z', '#a5ec8d') + P('M22 10L44 32L22 54L30 32Z', '#6fcf5e') + P('M40 10L62 32L40 54L48 32Z', '#4fae4a'),
  exec: turn(35, P('M29 6H35V62H29Z', '#8d5a36') + P('M35 8L56 4C62 18 60 28 54 38L35 28Z', '#c9d3da') + P('M56 4C62 18 60 28 54 38L50 30C53 22 53 14 50 5Z', '#f3f7f9') + P('M29 12H20V24H29Z', '#76828c')),
  leech: P('M32 4L14 34L16 48L32 60Z', '#ff6a6a') + P('M32 4L50 34L48 48L32 60Z', '#a92a2a') + P('M22 38H42V44H22ZM29 31H35V51H29Z', '#fff'),
  echo: L('M12 34A20 20 0 0 1 46 17', '#c9a2ff', 6) + P('M42 6L58 16L42 27Z', '#c9a2ff') + L('M52 30A20 20 0 0 1 18 47', '#8d6ad0', 6) + P('M22 37L6 48L22 58Z', '#8d6ad0'),
  link: L('M12 34A20 20 0 0 1 46 17', '#7cc6ff', 6) + P('M42 6L58 16L42 27Z', '#7cc6ff') + L('M52 30A20 20 0 0 1 18 47', G, 6) + P('M22 37L6 48L22 58Z', G),
  over: P('M24 3H40V10H24Z', '#8d9aa6') + P('M14 9H50V61H14Z', '#76828c') + P('M19 14H45V56H19Z', '#2c1c14') + P('M19 24H45V56H19Z', '#4fae4a') + bolt(32, 37, 0.62),
  gem: P('M18 8H46L60 25L32 60L4 25Z', '#8fdcff') + P('M46 8L60 25L32 60L42 25Z', '#4f93ca') + P('M18 8L22 25H4ZM18 8H46L42 25H22Z', '#dff6ff') + P('M22 25H42L32 60Z', '#b6e8fb'),
  candle: flame(32, 18, 0.55) + P('M22 34H42V56H22Z', '#f3e4c0') + P('M33 34H42V56H33Z', '#c9b083') + P('M22 34H42L38 40L34 36L29 43L26 37Z', '#fff8e4') + P('M12 55H52V61H12Z', D),
});
// ── 새 궁극기 · 룬 ──
Object.assign(I, {
  cyclone: L('M56 32A24 24 0 0 1 14 48', '#8fd4ff', 5) + L('M8 32A24 24 0 0 1 50 16', '#dff4ff', 5) + blade(32, 32, 45, 0.9) + blade(32, 32, -45, 0.9),
  berserk: flame(32, 34, 1.08) + blade(24, 34, -28, 0.95) + blade(40, 34, 28, 0.95),
  rage: P('M8 10L24 20H40L56 10L52 34L42 54H22L12 34Z', '#d9543c') + P('M56 10L52 34L42 54H32V20H40Z', '#9b2f28') + L('M17 26L28 31M47 26L36 31', '#3a1210', 5) + O(23, 34, 3, '#ffd45a') + O(41, 34, 3, '#ffd45a') + P('M23 43H41V49H23Z', '#fff3cf') + L('M29 43V49M35 43V49', '#3a1210', 2),
  hawk: P('M2 32C16 10 48 10 62 32C48 54 16 54 2 32Z', '#f3e4c0') + O(32, 32, 15, '#e8a53a') + O(32, 32, 11, '#ffd27a') + O(32, 32, 6, '#241a10') + O(28, 28, 2.6, '#fff') + L('M4 18C18 4 46 4 60 18', '#8d5a36', 5),
  surge: O(32, 32, 26, '#4a3a86') + O(32, 32, 19, '#7a5fd0') + bolt(32, 32, 1.05) + L('M6 14L12 20M58 14L52 20M6 50L12 44M58 50L52 44', '#c9a2ff', 4),
  corpse: P('M14 26L20 10H44L50 26L45 38H19Z', '#efe6d0') + P('M32 10H44L50 26L45 38H32Z', '#c9bc9c') + P('M23 38H41V48H23Z', '#ddd1b3') + P('M20 23L29 26L27 33L20 31Z', '#4b2a5f') + P('M44 23L35 26L37 33L44 31Z', '#4b2a5f') + L('M8 56L18 48M56 56L46 48M32 62V53M4 36H11M60 36H53', '#ff8a3d', 5),
  dice: turn(-12, P('M10 14H42V46H10Z', '#f3e4c0') + P('M34 14H42V46H34Z', '#d9c497') + O(18, 22, 3.6, '#8f2f27') + O(26, 30, 3.6, '#8f2f27') + O(34, 38, 3.6, '#8f2f27')) + turn(10, P('M34 34H60V60H34Z', '#c94a3a') + O(41, 41, 3, '#fff3cf') + O(53, 53, 3, '#fff3cf')),
  thrift: P('M26 6L10 34L12 48L26 58Z', '#8fd0ff') + P('M26 6L42 34L40 48L26 58Z', '#3f86cf') + P('M40 22H50V44H60L45 62L30 44H40Z', '#a5ec8d') + P('M45 22H50V44H60L45 62Z', '#4fae4a'),
});
export const icon = (n, c = '') => svg(I[n] || '', c);
export const corners = () => ['', 'r', 'b', 'r b'].map((c) => icon('corner', 'cor ' + c)).join('');
// 정해진 문구 안의 {이름}을 아이콘으로 바꾼다. 사용자가 넣은 글에는 쓰지 않는다
export const withIcons = (s) => s.replace(/\{(\w+)\}/g, (_, n) => icon(n));
export const paintIcons = (root = document) => { for (const e of root.querySelectorAll('[data-ico]')) e.innerHTML = icon(e.dataset.ico); };
