// 장비 등급(0 일반, 1 희귀, 2 영웅, 3 전설)에 따라 무기와 갑옷의 모양을 바꾼다. 색은 player.js 의 look() 이 정한다
// k.add: 몸에 붙이기, k.part(모양, 'b' 날 | 'g' 금장식 | 색, 위치, 회전, 크기): 무기에 붙이기. 능력치와는 상관없다
const P = Math.PI, LEA = 0x4a2f1f, two = (f) => { f(1, 'l'); f(-1, 'r'); };
const pads = (k, r) => two((s, a) => { // 어깨 갑옷: 등급이 오를수록 커지고 뿔이 돋는다
  const { add, steel, gold, THREE, T } = k; if (r >= 2) { add('upperarm' + a, new THREE.SphereGeometry(0.215, 18, 10, 0, P * 2, 0, P * 0.5), steel, s * 0.25, 1.17, 0, [0, 0, s * -0.45], [1.1, 0.85, 1.12]); add('upperarm' + a, T(0.218, 0.018), gold, s * 0.25, 1.17, 0, [P / 2, s * -0.45, 0], [1.1, 1.12, 1]); }
  const n = r === 1 ? 1 : r === 2 ? 2 : 3; for (let i = 0; i < n; i++) add('upperarm' + a, new THREE.ConeGeometry(0.04 + r * 0.008, 0.08 + r * 0.055, 5), r === 3 ? gold : steel, s * (0.27 + i * 0.06), 1.34 - i * 0.035, (i % 2) * 0.05 - 0.02, [0, 0, s * (-0.35 - i * 0.35)]);
});
export const GEAR = {
  warrior: {
    weapon(k, r) {
      const { part, THREE, B, S, T } = k, cone = (a, h) => new THREE.ConeGeometry(a, h, 4);
      two((s) => { part(cone(0.035, 0.16 + r * 0.03), 'g', [s * 0.24, 0.26 + r * 0.02, 0], [0, 0, s * -0.9]); if (r >= 2) { part(cone(0.05, 0.3), 'b', [s * 0.1, 0.42, 0], [0, 0, s * -0.35], [1, 1, 0.35]); part(T(0.1, 0.018), 'g', [s * 0.13, 0.2, 0]); } if (r >= 3) for (let i = 0; i < 4; i++) part(cone(0.05, 0.22), 'b', [s * (0.095 - i * 0.008), 0.68 + i * 0.24, 0], [0, 0, s * -0.5], [1, 1, 0.3]); });
      part(B(0.022, 0.9 + r * 0.08, 0.06), r > 1 ? 'g' : 'b', [0, 0.78, 0]); if (r >= 2) { part(new THREE.OctahedronGeometry(0.09), 'b', [0, 0.23, 0], [0, 0, 0], [1, 1.2, 0.9]); part(new THREE.OctahedronGeometry(0.075), 'g', [0, -0.27, 0], [0, 0, 0], [1, 1.4, 1]); } k.arm.w.scale.setScalar(1 + r * 0.05);
    },
    armor(k, r) {
      const { add, steel, gold, THREE, T, B, C, S } = k; pads(k, r); add('chest', T(0.305, 0.014), gold, 0, 0.93, 0.035, [P / 2, 0, 0], [1.02, 0.85, 1]);
      if (r >= 2) { add('chest', C(0.27, 0.2, 0.13, 20), steel, 0, 1.285, -0.02, [-0.12, 0, 0], [1.05, 1, 1]); add('chest', T(0.27, 0.016), gold, 0, 1.345, -0.027, [P / 2 - 0.12, 0, 0], [1.05, 1, 1]); two((s, a) => { add('hips', B(0.2, 0.32, 0.03), steel, s * 0.38, 0.47, 0.03, [0, s * P / 2, 0]); add('hips', B(0.2, 0.022, 0.036), gold, s * 0.383, 0.33, 0.03, [0, s * P / 2, 0]); add('lowerleg' + a, new THREE.ConeGeometry(0.045, 0.16, 5), gold, s * 0.17, 0.4, 0.11, [0.2, 0, 0]); add('lowerarm' + a, C(0.13, 0.108, 0.17, 14), steel, s * 0.6, 1.107, 0, [0, 0, P / 2]); }); }
      if (r === 2) { add('head', T(0.405, 0.022), gold, 0, 1.79, 0, [P / 2 - 0.1, 0, 0]); add('head', new THREE.OctahedronGeometry(0.06), steel, 0, 1.83, 0.41, [0, 0, 0], [0.8, 1.4, 0.5]); }
      if (r >= 3) { // 날개 달린 투구
        add('head', new THREE.SphereGeometry(0.455, 24, 14, 0, P * 2, 0, P * 0.5), steel, 0, 1.7, -0.03, [-0.22, 0, 0]); add('head', T(0.45, 0.026), gold, 0, 1.71, -0.02, [P / 2 - 0.22, 0, 0]); add('head', B(0.07, 0.22, 0.035), gold, 0, 1.76, 0.43, [-0.1, 0, 0]); add('head', B(0.05, 0.12, 0.66), gold, 0, 2.12, -0.1, [-0.22, 0, 0]);
        two((s) => { add('head', B(0.04, 0.36, 0.16), steel, s * 0.37, 1.5, 0.1, [0, 0, s * -0.1]); for (let i = 0; i < 3; i++) add('head', new THREE.ConeGeometry(0.1, 0.62 - i * 0.12, 4), gold, s * (0.5 + i * 0.05), 2.02 - i * 0.12, -0.02 - i * 0.08, [-0.3 - i * 0.25, 0, s * (-0.25 - i * 0.22)], [0.4, 1, 1.1]); });
      }
    },
  },
  ranger: {
    weapon(k, r) {
      const { part, THREE, B, C } = k, cone = (a, h) => new THREE.ConeGeometry(a, h, 4); part(B(0.1, 0.05, 0.3), 'g', [0, 0.085, 0.1]);
      two((s) => { part(cone(0.035, 0.2 + r * 0.04), 'b', [s * 0.58, 0.06, 0.6 + r * 0.02], [P / 2, 0, s * -0.35]); if (r >= 2) { part(B(0.36, 0.04, 0.05), 'b', [s * 0.18, -0.02, 0.68], [0, s * 0.32, 0]); part(B(0.26, 0.035, 0.04), 'g', [s * 0.42, -0.02, 0.55], [0, s * 0.75, 0]); part(B(0.02, 0.1, 0.34), 'g', [s * 0.055, 0.03, -0.1]); } if (r >= 3) for (let i = 0; i < 3; i++) part(cone(0.045, 0.26 - i * 0.04), 'b', [s * (0.16 + i * 0.17), 0.08, 0.86 - i * 0.07], [P / 2, 0, s * -0.35], [1, 1, 0.5]); });
      if (r >= 2) part(cone(0.06, 0.24), 'g', [0, 0.02, 0.93], [P / 2, 0, 0]); if (r >= 3) { part(C(0.045, 0.045, 0.26, 10), 'g', [0, 0.2, 0.05], [P / 2, 0, 0]); part(C(0.036, 0.036, 0.28, 10), 'b', [0, 0.2, 0.05], [P / 2, 0, 0]); } k.arm.w.scale.setScalar(1 + r * 0.05);
    },
    armor(k, r) {
      const { add, steel, gold, THREE, T, B, C, S } = k; two((s, a) => { if (r === 1 && s < 0) return; for (let i = 0; i < Math.min(r, 2) + 1; i++) { add('upperarm' + a, new THREE.SphereGeometry(0.165 - i * 0.018, 16, 9, 0, P * 2, 0, P * 0.5), i ? LEA : steel, s * (0.25 + i * 0.075), 1.15 - i * 0.03, 0, [0, 0, s * -0.5], [1.05, 0.8, 1.1]); add('upperarm' + a, T(0.166 - i * 0.018, 0.011), gold, s * (0.25 + i * 0.075), 1.15 - i * 0.03, 0, [P / 2, s * -0.5, 0], [1.05, 1.1, 1]); } });
      two((s, a) => { add('lowerarm' + a, B(0.17, 0.05, 0.15), steel, s * 0.6, 1.2, 0); if (r >= 2) add('lowerleg' + a, C(0.13, 0.142, 0.17, 12), steel, s * 0.17, 0.2, 0.012); });
      if (r >= 2) { add('chest', S(0.29), steel, 0, 1.02, 0.035, [0, 0, 0], [1.02, 0.78, 0.84]); add('chest', new THREE.OctahedronGeometry(0.06), gold, 0, 1.06, 0.29, [0, 0, 0], [1, 1.4, 0.5]); for (let i = 0; i < 9; i++) { const q = -1.6 + i * 0.4; add('chest', S(0.095), i % 2 ? 0x5a4a3a : 0x4a3c30, Math.sin(q) * 0.26, 1.26, -Math.cos(q) * 0.22, [0, q, 0], [1, 0.7, 0.9]); } }
      if (r >= 3) two((s, a) => { for (let i = 0; i < 4; i++) add('upperarm' + a, new THREE.ConeGeometry(0.05, 0.36 - i * 0.04, 4), i % 2 ? steel : gold, s * (0.24 + i * 0.045), 1.33 - i * 0.05, -0.06 - i * 0.03, [-0.5, 0, s * (-0.4 - i * 0.28)], [1, 1, 0.35]); add('hips', B(0.2, 0.34, 0.03), steel, s * 0.36, 0.45, 0.04, [0, s * P / 2, 0]); });
    },
  },
  mage: {
    weapon(k, r) {
      const { part, THREE, T, C } = k, oct = (s) => new THREE.OctahedronGeometry(s); part(T(0.06, 0.022), 'g', [0, 1.12, 0], [P / 2, 0, 0]);
      for (let i = 0; i < r + 1; i++) { const a = (i / (r + 1)) * P * 2; part(oct(0.045 + r * 0.008), 'b', [Math.cos(a) * 0.26, 1.42 + (i % 2) * 0.12, Math.sin(a) * 0.26], [0, a, 0], [0.8, 1.6, 0.8]); }
      if (r >= 2) { part(T(0.29, 0.018), 'g', [0, 1.56, 0], [P / 2 - 0.35, 0, 0]); part(oct(0.17), 'b', [0, 1.6, 0], [0, 0.9, 0], [0.75, 1.7, 0.75]); part(oct(0.06), 'g', [0, -0.66, 0], [0, 0, 0], [0.8, 2, 0.8]); }
      if (r >= 3) { part(T(0.36, 0.014), 'g', [0, 1.6, 0], [0.5, 0.6, 0]); for (let i = 0; i < 5; i++) { const a = i * P * 0.4; part(new THREE.ConeGeometry(0.035, 0.34, 4), 'g', [Math.cos(a) * 0.2, 1.86, Math.sin(a) * 0.2], [Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3]); } } k.arm.w.scale.setScalar(1 + r * 0.03);
    },
    armor(k, r) {
      const { add, steel, gold, THREE, T, B, C, S } = k, oct = (s) => new THREE.OctahedronGeometry(s); add('chest', oct(0.075), steel, 0, 1.1, 0.375, [0, 0, 0], [0.8, 1.2, 0.5]); add('chest', T(0.085, 0.014), gold, 0, 1.1, 0.375);
      two((s, a) => { add('lowerarm' + a, C(0.1, 0.11, 0.08, 14), steel, s * 0.52, 1.107, 0, [0, 0, P / 2]); if (r >= 2) { add('chest', new THREE.SphereGeometry(0.19, 16, 9, 0, P * 2, 0, P * 0.5), steel, s * 0.32, 1.13, 0, [0, 0, s * -0.42], [1.2, 0.62, 1.15]); add('chest', T(0.19, 0.015), gold, s * 0.32, 1.13, 0, [P / 2, s * -0.42, 0], [1.2, 1.15, 1]); add('chest', oct(0.06), steel, s * 0.36, 1.3, 0, [0, 0, s * -0.3], [0.8, 1.7, 0.8]); add('hips', B(0.05, 0.5, 0.03), gold, s * 0.24, 0.39, 0.33, [-0.2, s * 0.5, 0]); } });
      if (r >= 3) { for (let i = 0; i < 7; i++) { const q = P + (i - 3) * 0.42; add('chest', new THREE.ConeGeometry(0.075, 0.42 - Math.abs(i - 3) * 0.05, 4), i % 2 ? steel : gold, Math.sin(q) * 0.31, 1.4, Math.cos(q) * 0.27 - 0.02, [-0.25 * -Math.cos(q), q, 0], [1, 1, 0.3]); } for (let i = 0; i < 6; i++) { const a = i * P / 3 + 0.5; add('hips', oct(0.045), steel, Math.sin(a) * 0.56, 0.62 + (i % 2) * 0.12, Math.cos(a) * 0.5, [0, a, 0], [0.8, 1.8, 0.8]); } }
    },
  },
};
// 검이 아닌 전사 무기. 기본 검을 걷어내고 자루부터 새로 만든다
export function arms(k, q, r) {
  const { part, THREE, B, S, T, C, arm } = k, big = q === 'axe2' || r >= 2; arm.w.clear(); arm.w.scale.setScalar(1 + r * 0.05);
  part(C(0.036, 0.044, 1.62, 8), 0x5a3a26, [0, 0.5, 0]); part(S(0.07), 'g', [0, -0.33, 0]); for (const y of [-0.12, 0.12]) part(T(0.043, 0.012), 0x2e1d14, [0, y, 0], [P / 2, 0, 0]);
  if (q === 'axe' || q === 'axe2') {
    const blade = (s, w) => { const h = new THREE.Shape(); h.moveTo(0.02, 0.1); h.lineTo(w * 0.62, 0.3); h.quadraticCurveTo(w * 1.2, 0, w * 0.62, -0.36); h.lineTo(0.02, -0.1); h.closePath(); const g = new THREE.ExtrudeGeometry(h, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.012, bevelSegments: 1, curveSegments: 8 }); part(g, 'b', [0, 1.12, s * -0.015], [0, s > 0 ? 0 : P, 0]); };
    blade(1, 0.5 + r * 0.03); if (q === 'axe2') blade(-1, 0.5 + r * 0.03); else part(new THREE.ConeGeometry(0.06, 0.26, 4), 'b', [-0.14, 1.12, 0], [0, 0, P / 2]); part(C(0.062, 0.062, 0.3, 8), 'g', [0, 1.12, 0]); part(new THREE.ConeGeometry(0.05, 0.24 + r * 0.05, 4), 'b', [0, 1.42, 0]);
  } else if (q === 'hammer') { const w = 0.52 + r * 0.05; part(B(w, 0.27, 0.27), 'b', [0, 1.22, 0]); two((s) => { part(B(0.06, 0.32, 0.32), 'g', [s * w * 0.42, 1.22, 0]); if (r >= 2) part(new THREE.ConeGeometry(0.09, 0.18, 4), 'g', [s * (w / 2 + 0.08), 1.22, 0], [0, 0, s * -P / 2]); }); part(new THREE.ConeGeometry(0.06, 0.16, 4), 'g', [0, 1.43, 0]); } else {
    part(S(0.17 + r * 0.012), 'b', [0, 1.26, 0]); part(T(0.08, 0.022), 'g', [0, 1.09, 0], [P / 2, 0, 0]); const n = 6; for (let i = 0; i < n; i++) { const a = i * P * 2 / n; part(new THREE.ConeGeometry(0.05, 0.17 + r * 0.03, 4), big ? 'g' : 'b', [Math.sin(a) * 0.21, 1.26, Math.cos(a) * 0.21], [Math.cos(a) * P / 2, 0, -Math.sin(a) * P / 2]); } part(new THREE.ConeGeometry(0.05, 0.2, 4), big ? 'g' : 'b', [0, 1.5, 0]);
  }
  if (r >= 2) part(new THREE.OctahedronGeometry(0.075), 'b', [0, -0.45, 0], [0, 0, 0], [1, 1.5, 1]);
}
// 왼팔에 차는 방패. n 은 모양(0 나무, 1 둥근, 2 문장, 3 가시), r 은 등급
export function shield(k, n, r, cls) {
  const { add, THREE, C, T, S } = k, z = cls === 'warrior' ? 1 : 0.8, m = [0x9aa3ad, 0x5f8fc0, 0x8d5fc4, 0xd97a35][r], g = r >= 2 ? 0xe0b04e : 0x6d747c, X = 0.56, Y = 1.2, put = (geo, c, x, y, d, rot, sc = [1, 1, 1]) => add('lowerarml', geo, c, X + x * z, Y + y * z, d * z, rot, sc.map((v) => v * z));
  if (n < 2) { put(C(0.36, 0.36, 0.05, 20), n ? m : 0x7a5434, 0, 0, 0); put(T(0.36, 0.03), n ? g : 0x4a3322, 0, 0.01, 0, [P / 2, 0, 0]); if (!n) for (const x of [-0.13, 0.13]) put(new THREE.BoxGeometry(0.05, 0.03, 0.66), m, x, 0.03, 0); else for (let i = 0; i < 8; i++) put(S(0.028), g, Math.sin(i * P / 4) * 0.27, 0.035, Math.cos(i * P / 4) * 0.27); put(S(0.1), g, 0, 0.03, 0, [0, 0, 0], [1, 0.6, 1]); return; }
  const face = (w, h) => { const s = new THREE.Shape(); s.moveTo(-h * 0.45, -w); s.lineTo(-h * 0.5, 0); s.lineTo(-h * 0.45, w); s.quadraticCurveTo(h * 0.25, w, h * 0.55, 0); s.quadraticCurveTo(h * 0.25, -w, -h * 0.45, -w); return new THREE.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1, curveSegments: 8 }); };
  put(face(0.36, 0.92), g, 0, 0.0, 0, [-P / 2, 0, 0]); put(face(0.3, 0.78), n === 2 ? [0x5a3a30, 0x2f4f78, 0x4b2d74, 0x7c2a1c][r] : m, -0.01, 0.02, 0, [-P / 2, 0, 0]);
  if (n === 2) { put(new THREE.OctahedronGeometry(0.11), g, -0.06, 0.07, 0, [0, 0, 0], [1.5, 0.35, 0.8]); put(new THREE.BoxGeometry(0.5, 0.02, 0.05), g, 0.02, 0.07, 0); } else { put(new THREE.ConeGeometry(0.07, 0.26, 5), g, -0.04, 0.17, 0); for (const s of [1, -1]) for (let i = 0; i < 2; i++) put(new THREE.ConeGeometry(0.045, 0.2, 4), g, -0.2 + i * 0.28, 0.06, s * (0.4 - i * 0.06), [s * P / 2, 0, 0]); }
}
