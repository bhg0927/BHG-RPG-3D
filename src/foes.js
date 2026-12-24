// 해골 병종과 보스의 갑옷·천·장식. 색과 모양만 바꾸며 체력·공격·맞는 범위와는 상관없다
// k.add(뼈, 모양, 색, x, y, z, 회전, 크기). 붙인 것은 몸·무기와 한 덩어리로 합쳐져 그리기 횟수가 늘지 않는다
const P = Math.PI, IRON = 0x7b8087, RUST = 0x8a5a3c, BONE = 0xcfc4ac, LEA = 0x3e2a1e, two = (f) => { f(1, 'l'); f(-1, 'r'); };
// 너덜너덜한 천: 허리(또는 등)를 따라 길이가 제각각인 조각을 두른다
const rags = ({ add, B }, bone, col, { n = 7, from = -1.2, to = 1.2, r = 0.33, y = 0.5, h = 0.4, w = 0.17, tilt = 0.12 }) => { for (let i = 0; i < n; i++) { const a = from + ((to - from) * i) / (n - 1), L = h * (0.72 + ((i * 37) % 10) * 0.045); add(bone, B(w, L, 0.025), i % 2 ? col : (col & 0xfefefe) >> 1, Math.sin(a) * (r + L * tilt * 0.5), y - L / 2, Math.cos(a) * (r * 0.85 + L * tilt * 0.5), [Math.cos(a) * -tilt, a, Math.sin(a) * tilt]); } };
const cloak = (k, col, L = 0.95, spread = 0.95) => rags(k, 'chest', col, { n: 9, from: P - spread, to: P + spread, r: 0.27, y: 1.24, h: L * 1.1, w: 0.2, tilt: 0.24 });
const pad = ({ add, THREE, T }, s, a, col, trim, r = 0.2) => { const R = r * 1.25; add('upperarm' + a, new THREE.SphereGeometry(R, 14, 8, 0, P * 2, 0, P * 0.5), col, s * 0.3, 1.13, 0, [0, 0, s * -0.45], [1.15, 0.9, 1.15]); add('upperarm' + a, T(R, 0.024), trim, s * 0.3, 1.13, 0, [P / 2, s * -0.45, 0], [1.1, 1.1, 1]); };
const horn = ({ add, THREE }, bone, col, x, y, z, h, r, rot) => add(bone, new THREE.ConeGeometry(r, h, 6), col, x, y, z, rot);
export const FOES = {
  // 병사: 녹슨 한쪽 어깨 갑옷, 해진 허리 천, 갈비뼈에 박힌 화살
  minion(k) { const { add, C, B } = k; pad(k, 1, 'l', RUST, IRON, 0.18); rags(k, 'hips', 0x4d4034, { n: 6, from: -0.9, to: 0.9, r: 0.24, h: 0.34 }); add('chest', C(0.012, 0.012, 0.46, 5), 0x8a6a44, -0.12, 1.12, -0.24, [1.1, 0, 0.3]); add('chest', B(0.06, 0.1, 0.012), 0x9a3b32, -0.19, 1.22, -0.44, [1.1, 0, 0.3]); },
  // 사수: 해진 망토, 등에 멘 화살통, 가죽 어깨 보호대
  rogue(k) { const { add, C, B } = k; cloak(k, 0x4a2024, 0.7, 0.8); pad(k, 1, 'l', LEA, IRON, 0.17); add('chest', C(0.09, 0.075, 0.46, 9), LEA, -0.13, 1.08, -0.36, [0.1, 0, 0.45]); for (let i = 0; i < 4; i++) add('chest', B(0.05, 0.12, 0.014), i % 2 ? BONE : 0x8a3a30, -0.27 + (i % 3) * 0.05, 1.35 + (i % 2) * 0.04, -0.36 - (i % 2) * 0.05, [0.1, i, 0.45]); },
  // 투사: 뿔 돋은 어깨 갑옷, 허벅지 판갑, 쇠사슬
  warrior(k) { const { add, B, T } = k; two((s, a) => { pad(k, s, a, IRON, RUST, 0.215); horn(k, 'upperarm' + a, BONE, s * 0.4, 1.42, 0, 0.36, 0.065, [0, 0, s * -0.5]); add('hips', B(0.19, 0.28, 0.03), IRON, s * 0.27, 0.42, 0.14, [-0.1, s * 1.0, 0]); }); rags(k, 'hips', 0x3a1c1c, { n: 5, from: P - 0.8, to: P + 0.8, r: 0.28, h: 0.42 }); for (let i = 0; i < 7; i++) add('chest', T(0.036, 0.011), 0x8a8f96, -0.21 + i * 0.07, 1.13 - Math.sin(i / 6 * P) * 0.12, 0.31, [0, i % 2 ? P / 2 : 0, 0.5]); },
  // 주술사: 땅에 끌리는 누더기 로브, 뼈 부적, 높은 깃
  mage(k) { const { add, S, C } = k; rags(k, 'hips', 0x33203a, { n: 11, from: -2.8, to: 2.8, r: 0.3, h: 0.5 }); for (let i = 0; i < 5; i++) { const a = -0.8 + i * 0.4; add('chest', C(0.018, 0.024, 0.13, 5), BONE, Math.sin(a) * 0.3, 0.93 - Math.cos(a) * 0.06, Math.cos(a) * 0.29 + 0.03); } for (let i = 0; i < 5; i++) horn(k, 'chest', BONE, Math.sin(P + (i - 2) * 0.45) * 0.3, 1.36, Math.cos(P + (i - 2) * 0.45) * 0.27, 0.36, 0.035, [-0.3, 0, (i - 2) * -0.1]); },
  // 재의 군주 모르벤: 뼈 왕관, 불씨가 남은 잿빛 로브, 갈비뼈 깃
  morben(k) {
    const { add, B, C, S, T, THREE } = k, ASH = 0x564a60, EMB = 0xc060ff; add('head', T(0.38, 0.035), 0x2c2630, 0, 1.84, 0, [P / 2 - 0.1, 0, 0]); add('head', new THREE.SphereGeometry(0.42, 16, 10, 0, P * 2, 0, P * 0.55), 0x3d3444, 0, 1.7, -0.06, [-0.5, 0, 0]); for (let i = 0; i < 9; i++) { const a = i * P * 2 / 9, h = i % 3 ? 0.36 : 0.62; horn(k, 'head', i % 3 ? BONE : 0x2c2630, Math.sin(a) * 0.4, 1.86 + h / 2, Math.cos(a) * 0.4, h, 0.055, [Math.cos(a) * 0.16, 0, Math.sin(a) * -0.16]); } add('head', new THREE.OctahedronGeometry(0.08), EMB, 0, 1.92, 0.4, [0, 0, 0], [0.8, 1.5, 0.5]);
    cloak(k, ASH, 1.05, 1.15); rags(k, 'hips', 0x4a4054, { n: 13, from: -2.8, to: 2.8, r: 0.33, h: 0.54, w: 0.21 }); add('hips', B(0.2, 0.5, 0.03), 0x5a2a6e, 0, 0.36, 0.36, [-0.1, 0, 0]);
    for (let i = 0; i < 9; i++) { const q = P + (i - 4) * 0.36; horn(k, 'chest', i % 2 ? BONE : 0x4a404e, Math.sin(q) * 0.34, 1.44, Math.cos(q) * 0.3, 0.62 - Math.abs(i - 4) * 0.06, 0.05, [Math.cos(q) * 0.35, 0, Math.sin(q) * -0.35]); } two((s, a) => { pad(k, s, a, 0x5a5064, BONE, 0.24); add('upperarm' + a, S(0.09), BONE, s * 0.31, 1.24, 0.17, [0, 0, 0], [1, 1.1, 0.9]); for (const g of [-1, 1]) add('upperarm' + a, S(0.024), EMB, s * 0.31 + g * 0.035, 1.25, 0.25); });
    add('chest', new THREE.OctahedronGeometry(0.09), EMB, 0, 1.06, 0.33, [0, 0, 0], [0.8, 1.4, 0.6]);
  },
  // 파수꾼 그라크: 무덤 돌 같은 두꺼운 판갑, 굽은 큰 뿔, 허리 사슬
  guardian(k) {
    const { add, B, C, T, THREE } = k, ST = 0x74777e, BR = 0xa8803f; add('chest', new THREE.SphereGeometry(0.36, 18, 12), ST, 0, 1.02, 0.02, [0, 0, 0], [1.08, 0.86, 0.95]); add('chest', new THREE.OctahedronGeometry(0.11), BR, 0, 1.0, 0.41, [0, 0, 0], [0.8, 1.5, 0.5]);
    two((s, a) => { pad(k, s, a, ST, BR, 0.3); for (let i = 0; i < 3; i++) horn(k, 'upperarm' + a, i ? BONE : BR, s * (0.24 + i * 0.09), 1.47 - i * 0.06, 0.02, 0.36 - i * 0.05, 0.065, [0, 0, s * (-0.2 - i * 0.35)]); add('lowerarm' + a, C(0.15, 0.12, 0.24, 10), ST, s * 0.6, 1.107, 0, [0, 0, P / 2]); add('lowerleg' + a, C(0.13, 0.16, 0.2, 10), ST, s * 0.17, 0.2, 0.01); add('hips', B(0.24, 0.34, 0.04), ST, s * 0.3, 0.42, 0.12, [-0.08, s * 1.0, 0]); add('hips', B(0.24, 0.03, 0.05), BR, s * 0.3, 0.27, 0.125, [-0.08, s * 1.0, 0]);
      horn(k, 'head', BONE, s * 0.6, 1.98, -0.02, 0.44, 0.095, [0, 0, s * -1.05]); horn(k, 'head', BONE, s * 0.83, 2.2, -0.02, 0.44, 0.062, [0, 0, s * -0.3]); });
    cloak(k, 0x5a2a28, 0.9, 0.95); for (let i = 0; i < 9; i++) add('hips', T(0.05, 0.016), 0x8a8f96, -0.28 + i * 0.07, 0.6 - Math.sin(i / 8 * P) * 0.14, 0.34, [0, i % 2 ? P / 2 : 0, 0.4]); add('hips', B(0.2, 0.44, 0.03), 0x6a2622, 0, 0.36, 0.33, [-0.1, 0, 0]);
  },
  // 서리 여왕 이스라: 얼음 왕관, 긴 은발, 얼음 어깨, 끌리는 드레스
  queen(k) {
    const { add, S, T, THREE, C } = k, ICE = 0xa8e4ff, SN = 0xf0f6ff, DR = 0x4f7fae, oct = (r) => new THREE.OctahedronGeometry(r); add('head', T(0.39, 0.03), SN, 0, 1.82, 0, [P / 2 - 0.12, 0, 0]); for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.36, h = 0.62 - Math.abs(i - 4) * 0.09; add('head', oct(0.085), ICE, Math.sin(a) * 0.4, 1.86 + h * 0.55, Math.cos(a) * 0.4, [Math.cos(a) * 0.1, a, 0], [0.7, h * 6, 0.5]); }
    add('head', new THREE.SphereGeometry(0.43, 18, 12, 0, P * 2, 0, P * 0.5), SN, 0, 1.68, -0.05, [-0.5, 0, 0]); for (const [x, z, h] of [[-0.36, 0.02, 0.9], [0.36, 0.02, 0.9], [-0.28, -0.24, 1.1], [0.28, -0.24, 1.1], [0, -0.36, 1.25]]) add('head', new THREE.SphereGeometry(0.15, 8, 7), SN, x, 1.72 - h / 2, z, [0.06, 0, x * 0.2], [1, h / 0.3, 0.6]);
    add('hips', C(0.3, 0.52, 0.5, 18), DR, 0, 0.3, 0, [0, 0, 0], [1, 1, 0.92]); add('hips', T(0.52, 0.03), SN, 0, 0.06, 0, [P / 2, 0, 0], [1, 0.92, 1]); rags(k, 'hips', 0x86b8dc, { n: 9, from: -2.7, to: 2.7, r: 0.34, h: 0.46, w: 0.16, tilt: 0.34 }); cloak(k, 0x6f9cc8, 1.05, 0.9);
    for (let i = 0; i < 10; i++) { const q = P + (i - 4.5) * 0.5; add('chest', S(0.1), SN, Math.sin(q) * 0.28, 1.24, Math.cos(q) * 0.24, [0, q, 0], [1, 0.75, 0.9]); } two((s, a) => { for (let i = 0; i < 4; i++) add('upperarm' + a, oct(0.09), ICE, s * (0.22 + i * 0.07), 1.34 - i * 0.03, -0.04 + (i % 2) * 0.08, [0, i, s * (-0.25 - i * 0.28)], [0.6, 2.6 - i * 0.35, 0.6]); });
  },
  // 잿빛 왕 벨리안: 큰 왕관, 털 두른 왕의 망토, 금장식 갑옷
  belian(k) {
    const { add, S, B, T, C, THREE } = k, GD = 0xf0c050, DK = 0x8a84a0; add('head', C(0.46, 0.4, 0.17, 16), GD, 0, 2.0, 0, [-0.08, 0, 0]); for (let i = 0; i < 10; i++) { const a = i * P / 5, h = i % 2 ? 0.3 : 0.56; horn(k, 'head', GD, Math.sin(a) * 0.43, 2.06 + h / 2, Math.cos(a) * 0.43, h, 0.085, [Math.cos(a) * 0.12, 0, Math.sin(a) * -0.12]); if (!(i % 2)) add('head', new THREE.OctahedronGeometry(0.05), 0xff6060, Math.sin(a) * 0.45, 2.01, Math.cos(a) * 0.45); }
    add('chest', new THREE.SphereGeometry(0.34, 18, 12), DK, 0, 1.02, 0.02, [0, 0, 0], [1.05, 0.84, 0.92]); add('chest', new THREE.OctahedronGeometry(0.1), GD, 0, 1.02, 0.41, [0, 0, 0], [0.9, 1.5, 0.5]); cloak(k, 0xa04050, 1.12, 1.05);
    for (let i = 0; i < 12; i++) { const q = P + (i - 5.5) * 0.42; add('chest', S(0.115), i % 2 ? 0xe8e4f0 : 0xb8b0c8, Math.sin(q) * 0.3, 1.25, Math.cos(q) * 0.27, [0, q, 0], [1, 0.75, 0.9]); } two((s, a) => { pad(k, s, a, DK, GD, 0.25); for (let i = 0; i < 2; i++) horn(k, 'upperarm' + a, GD, s * (0.3 + i * 0.1), 1.42 - i * 0.07, 0, 0.32 - i * 0.06, 0.05, [0, 0, s * (-0.3 - i * 0.4)]); add('lowerarm' + a, C(0.135, 0.115, 0.2, 10), DK, s * 0.6, 1.107, 0, [0, 0, P / 2]); add('hips', B(0.22, 0.36, 0.035), DK, s * 0.29, 0.42, 0.14, [-0.08, s * 0.95, 0]); add('hips', B(0.22, 0.03, 0.045), GD, s * 0.29, 0.26, 0.145, [-0.08, s * 0.95, 0]); }); add('hips', B(0.22, 0.5, 0.03), 0xa04050, 0, 0.36, 0.33, [-0.1, 0, 0]);
  },
};
export const BARE = ['morben', 'queen']; // 모자를 벗고 왕관을 쓰는 보스
// 화염룡 이그니스: 뿔 왕관, 등과 꼬리의 가시. at(뼈, 길이, 굵기, [뼈에서 떨어진 거리], 회전, 색)
export const drake = (at) => {
  for (const s of [1, -1]) { at('Head', 0.95, 0.13, [s * 0.3, 0.42, -0.35], [-0.95, 0, s * -0.35], 0x3a2c28); at('Head', 0.55, 0.09, [s * 0.42, 0.18, -0.25], [-1.1, 0, s * -0.8], 0x3a2622); at('Head', 0.3, 0.06, [s * 0.34, -0.1, 0.05], [-1.3, 0, s * -1.2], 0x3a2622); for (let i = 0; i < 3; i++) at('Body', 0.5 - i * 0.1, 0.1, [s * (0.42 + i * 0.1), 0.62 - i * 0.12, -0.12], [-0.5, 0, s * (-0.6 - i * 0.3)], 0x3a2c28); }
  at('Head', 0.6, 0.1, [0, 0.52, -0.25], [-0.7, 0, 0], 0xe0782a); for (let i = 0; i < 3; i++) at('Neck', 0.42, 0.1, [0, 0.0 + i * 0.14, -0.36], [-1.25, 0, 0], i % 2 ? 0x3a2c28 : 0xe0782a); for (let i = 0; i < 4; i++) at('Body', 0.6 - i * 0.05, 0.13, [0, 0.75 - i * 0.26, -0.42], [-1.35, 0, 0], i % 2 ? 0x3a2c28 : 0xe0782a); for (let i = 1; i < 5; i++) at('Tail' + i, 0.5 - i * 0.06, 0.1, [0, 0.14, -0.02], [-0.5, 0, 0], i % 2 ? 0x3a2c28 : 0xe0782a);
};
