// 손그림 재질: 땅의 결(흙·풀·돌길)과 옷감·쇠·망토 무늬를 코드로 그린다
import * as THREE from 'three';
import { rng } from './util.js';
import { U } from './look.js';
const N = 512, LITE = matchMedia('(pointer: coarse)').matches || /[?&]touch/.test(location.search);
// 이어 붙여도 끊기지 않게 가장자리에 걸친 그림을 반대편에도 그린다
const sheet = (base, f) => { const cv = document.createElement('canvas'); cv.width = cv.height = N; const c = cv.getContext('2d', { willReadFrequently: true }); c.fillStyle = base; c.fillRect(0, 0, N, N); f((x, y, r, draw) => { for (const a of [-N, 0, N]) for (const b of [-N, 0, N]) if (x + a > -r && x + a < N + r && y + b > -r && y + b < N + r) { c.save(); c.translate(x + a, y + b); draw(c); c.restore(); } }); return c.getImageData(0, 0, N, N).data; };
const gray = (v, a = 1) => `rgba(${v | 0},${v | 0},${v | 0},${a})`;
const blob = (c, r, R, sx, sy, k = 7) => { c.beginPath(); for (let i = 0; i <= k; i++) { const a = (i / k) * 6.283, q = r * (0.8 + R[i % k] * 0.35); c[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q * sx, Math.sin(a) * q * sy); } c.closePath(); };
const wrap = (a) => { const t = new THREE.DataTexture(a, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = LITE ? 1 : 4; t.needsUpdate = true; return t; };
let tex; export function groundTex() {
  if (tex) return tex; const R = rng(91), list = (n) => Array.from({ length: n }, () => R());
  const stone = (put, x, y, r, tone) => { const L = list(9), sx = 1, sy = 0.72 + R() * 0.25, t = R() * 6.28; put(x, y, r * 2, (c) => { c.save(); c.translate(r * 0.18, r * 0.24); c.rotate(t); c.fillStyle = gray(38, 0.75); blob(c, r * 1.12, L, sx, sy, 9); c.fill(); c.restore(); c.save(); c.rotate(t); c.fillStyle = gray(tone); blob(c, r, L, sx, sy, 9); c.fill(); c.clip(); c.rotate(-t); c.fillStyle = gray(tone + 42, 0.9); c.beginPath(); c.ellipse(-r * 0.25, -r * 0.32, r * 0.72, r * 0.5, -0.5, 0, 7); c.fill(); c.fillStyle = gray(tone - 34, 0.6); c.beginPath(); c.ellipse(r * 0.5, r * 0.62, r * 0.8, r * 0.32, -0.5, 0, 7); c.fill(); c.restore(); }); };
  // 흙: 붓 자국, 실금, 크고 작은 자갈
  const dirt = sheet(gray(122), (put) => {
    for (let i = 0; i < 520; i++) { const r = 10 + R() * 34, v = 92 + R() * 66, t = R() * 0.7 - 0.35; put(R() * N, R() * N, r * 1.5, (c) => { c.rotate(t); c.fillStyle = gray(v, 0.22); c.beginPath(); c.ellipse(0, 0, r, r * 0.34, 0, 0, 7); c.fill(); }); }
    for (let i = 0; i < 26; i++) { const L = list(12); put(R() * N, R() * N, 60, (c) => { c.strokeStyle = gray(58, 0.55); c.lineWidth = 1.6; c.beginPath(); let x = 0, y = 0, a = L[0] * 6.28; c.moveTo(0, 0); for (let j = 1; j < 7; j++) { a += (L[j] - 0.5) * 1.7; x += Math.cos(a) * 9; y += Math.sin(a) * 9; c.lineTo(x, y); } c.stroke(); }); }
    for (let i = 0; i < 300; i++) stone(put, R() * N, R() * N, 1.6 + R() * 2.6, 130 + R() * 60); for (let i = 0; i < 62; i++) stone(put, R() * N, R() * N, 5 + R() * R() * 11, 138 + R() * 44);
  });
  // 풀: 짧은 붓질을 어두운 것부터 겹쳐 결을 만든다
  const grass = sheet(gray(92), (put) => {
    for (let i = 0; i < 5200; i++) { const k = i / 5200, v = 62 + k * 108 + R() * 44, h = 13 + R() * 17, w = 1.7 + R() * 2, t = (R() - 0.5) * 1.5, q = (R() - 0.5) * 9; put(R() * N, R() * N, 34, (c) => { c.rotate(t); c.fillStyle = gray(v, 0.8); c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(-w * 0.6 + q * 0.4, -h * 0.6, q, -h); c.quadraticCurveTo(w * 0.9 + q * 0.4, -h * 0.5, w, 0); c.fill(); }); }
    for (let i = 0; i < 46; i++) { const r = 3 + R() * 3, v = 168 + R() * 44; put(R() * N, R() * N, 14, (c) => { for (let j = 0; j < 3; j++) { c.rotate(2.09); c.fillStyle = gray(50, 0.5); c.beginPath(); c.ellipse(1, -r + 1.5, r * 0.75, r, 0, 0, 7); c.fill(); c.fillStyle = gray(v); c.beginPath(); c.ellipse(0, -r, r * 0.72, r * 0.95, 0, 0, 7); c.fill(); } }); }
  });
  // 돌길: 판석 사이를 어둡게 파고 모서리에 빛을 준다. 알파에는 돌이 있는 자리를 적는다
  const K = 5, pts = Array.from({ length: K * K }, () => [0.2 + R() * 0.6, 0.2 + R() * 0.6, R()]), flag = new Uint8Array(N * N), mask = new Uint8Array(N * N), D = new Float32Array(N * N), T = new Float32Array(N * N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = (x / N) * K, v = (y / N) * K, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, p1, p2, t = 0; for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const c = pts[((i + p + K) % K) + ((j + q + K) % K) * K], X = i + p + c[0], Y = j + q + c[1], d = Math.hypot(X - u, Y - v); if (d < a) { b = a; p2 = p1; a = d; p1 = [X, Y]; t = c[2]; } else if (d < b) { b = d; p2 = [X, Y]; } } D[y * N + x] = ((b * b - a * a) / 2 / Math.hypot(p1[0] - p2[0], p1[1] - p2[1])) * (N / K); T[y * N + x] = t; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, d = D[i] + (dirt[i * 4] - 122) * 0.03, e = Math.min(1, Math.max(0, (d - 4) / 7)), g = (D[((y + 2) % N) * N + ((x + 2) % N)] - D[i]) * (d < 15 ? 13 : 2); mask[i] = Math.min(255, Math.max(0, (d - 3) * 70)); flag[i] = Math.max(20, Math.min(250, 48 + e * (72 + T[i] * 44) + (e > 0.2 ? g : 0) + (dirt[i * 4] - 122) * 0.35)); }
  const out = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { out[i * 4] = dirt[i * 4]; out[i * 4 + 1] = grass[i * 4]; out[i * 4 + 2] = flag[i]; out[i * 4 + 3] = mask[i]; }
  return (tex = wrap(out));
}
// 지역의 결: R 바람에 쓸린 눈, G 갈라진 바위, B 바위 틈
let wild; export function wildTex() {
  if (wild) return wild; const R = rng(47);
  const snow = sheet(gray(120), (put) => {
    for (let i = 0; i < 420; i++) { const w = 40 + R() * 80, h = 5 + R() * 9, t = 0.35 + (R() - 0.5) * 0.35, v = R(); put(R() * N, R() * N, w * 1.3, (c) => { c.rotate(t); for (const [y, k, a] of [[h * 0.7, 70, 0.1 + v * 0.1], [0, 200, 0.12 + v * 0.14]]) { c.fillStyle = gray(k, a); c.beginPath(); c.moveTo(-w, y); c.quadraticCurveTo(0, y - h * 1.6, w, y); c.quadraticCurveTo(0, y + h * 0.5, -w, y); c.fill(); } }); }
    for (let i = 0; i < 90; i++) { const r = 2 + R() * 5; put(R() * N, R() * N, 16, (c) => { c.fillStyle = gray(60, 0.3); c.beginPath(); c.ellipse(0, 0, r, r * 0.6, 0.4, 0, 7); c.fill(); c.fillStyle = gray(225, 0.4); c.beginPath(); c.ellipse(r * 0.4, r * 0.6, r, r * 0.4, 0.4, 0, 7); c.fill(); }); }
  });
  const K = 7, pts = Array.from({ length: K * K }, () => [R(), R(), R()]), out = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const w = groundTex().image.data[(y * N + x) * 4], u = (x / N) * K, v = (y / N) * K, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9, t = 0, dx = 0, dy = 0; for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const c = pts[((i + p + K) % K) + ((j + q + K) % K) * K], X = i + p + c[0] - u, Y = j + q + c[1] - v, d = Math.hypot(X, Y); if (d < a) { b = a; a = d; t = c[2]; dx = X; dy = Y; } else if (d < b) b = d; }
    const e = b - a + (w - 122) * 0.0007, k = Math.min(1, Math.max(0, (e - 0.03) / 0.1)), o = (y * N + x) * 4; out[o] = snow[o]; out[o + 1] = Math.max(0, Math.min(255, 26 + k * (78 + t * 46 + (dx + dy) * 46) + (w - 122) * 0.45)); out[o + 2] = Math.min(255, Math.max(0, 1 - e / 0.055) * 255); out[o + 3] = 255;
  }
  return (wild = wrap(out));
}
// ── 옷감·쇠 ── 몸에 고정된 좌표로 결을 얹어 움직여도 미끄러지지 않는다
export function painted(m) {
  const metal = m.metalness > 0; m.onBeforeCompile = (s) => {
    s.uniforms.uNoise = U.uNoise; s.vertexShader = 'varying vec3 vBP;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBP = position;');
    s.fragmentShader = 'uniform sampler2D uNoise; varying vec3 vBP;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec4 a = texture2D(uNoise, vBP.xy * vec2(0.55, 0.4) + vBP.z * 0.31), b = texture2D(uNoise, vBP.zy * vec2(1.5, 0.9) + vBP.x * 0.8);
      ${metal ? `float sc = smoothstep(0.62, 0.9, b.g); diffuseColor.rgb *= 0.72 + 0.5 * a.r; diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.45, sc * 0.75);`
    : `float sat = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)) - min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)); float skin = smoothstep(0.42, 0.62, diffuseColor.r); float w = 1.0 - skin * 0.85; diffuseColor.rgb *= mix(1.0, 0.7 + 0.62 * a.r, w); diffuseColor.rgb *= mix(1.0, 0.86 + 0.3 * b.g, w); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.35 + 0.012, smoothstep(0.62, 0.95, b.r) * w * 0.6);`} }`)
      .replace('#include <opaque_fragment>', `${metal ? `{ vec3 nn = normalize(normal); vec3 vv = normalize(vViewPosition); vec3 rr = reflect(-vv, nn); float up = dot(rr, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)); outgoingLight += diffuseColor.rgb * (smoothstep(0.05, 0.3, up) * 0.55 - smoothstep(0.0, -0.5, up) * 0.1) + vec3(1.0, 0.95, 0.85) * smoothstep(0.86, 0.97, up) * 0.22; }` : ''}\n#include <opaque_fragment>`);
  }; m.customProgramCacheKey = () => 'paint' + metal; return m;
}
// ── 망토 ── 테두리 금실, 가운데 문장, 해진 밑단
const hex = (c, k = 1) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString(THREE.SRGBColorSpace);
const EMBLEM = {
  warrior(c) { c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 58, 0, 7); c.stroke(); for (let i = 0; i < 12; i++) { c.rotate(Math.PI / 6); c.beginPath(); c.moveTo(-9, -70); c.lineTo(0, i % 2 ? -92 : -108); c.lineTo(9, -70); c.fill(); } c.beginPath(); c.moveTo(0, -44); c.lineTo(9, -30); c.lineTo(9, 12); c.lineTo(26, 12); c.lineTo(26, 22); c.lineTo(7, 22); c.lineTo(7, 42); c.lineTo(-7, 42); c.lineTo(-7, 22); c.lineTo(-26, 22); c.lineTo(-26, 12); c.lineTo(-9, 12); c.lineTo(-9, -30); c.fill(); },
  ranger(c) { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { c.save(); c.translate(s * 5, 52 - i * 36); c.rotate(s * 0.75); c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(26, -26, 0, -64 + i * 5); c.quadraticCurveTo(-26, -26, 0, 0); c.fill(); c.restore(); } c.fillRect(-4, -96, 8, 190); c.beginPath(); c.moveTo(0, -128); c.lineTo(20, -88); c.lineTo(-20, -88); c.fill(); },
  mage(c) { c.beginPath(); c.arc(0, 0, 74, 0.7, 5.6); c.quadraticCurveTo(-34, 0, 74 * Math.cos(0.7), 74 * Math.sin(0.7)); c.fill(); const star = (x, y, r) => { c.beginPath(); for (let i = 0; i < 8; i++) { const q = i % 2 ? r * 0.36 : r, a = i * 0.7854 - 1.5708; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.fill(); }; star(34, 0, 38); for (const [x, y, r] of [[-120, -90, 12], [110, -110, 14], [-100, 110, 13], [118, 90, 11], [0, -130, 12], [10, 140, 14]]) star(x, y, r); },
};
const capes = {}; // 장비를 바꿀 때마다 다시 그리지 않는다
export function capeTex(cls, color, trim) {
  if (capes[cls]) return capes[cls];
  const W = 512, H = 768, cv = document.createElement('canvas'), c = cv.getContext('2d'), R = rng(5); cv.width = W; cv.height = H; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, hex(color, 0.8)); g.addColorStop(0.35, hex(color, 1.5)); g.addColorStop(0.75, hex(color, 1.15)); g.addColorStop(1, hex(color, 0.42)); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 150; i++) { const x = R() * W, y = R() * H, h = 160 + R() * 380; c.strokeStyle = R() < 0.5 ? `rgba(0,0,0,${0.03 + R() * 0.04})` : `rgba(255,220,190,${0.015 + R() * 0.02})`; c.lineWidth = 12 + R() * 34; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + (R() - 0.5) * 22, y + h / 2, x + (R() - 0.5) * 14, y + h); c.stroke(); }
  c.strokeStyle = c.fillStyle = trim; c.globalAlpha = 0.95; c.lineWidth = 13; c.strokeRect(26, -30, W - 52, H - 26); c.lineWidth = 4; c.strokeRect(46, -30, W - 92, H - 50); for (let x = 62; x < W - 50; x += 32) { c.beginPath(); c.moveTo(x, H - 92); c.lineTo(x + 9, H - 78); c.lineTo(x, H - 64); c.lineTo(x - 9, H - 78); c.fill(); }
  c.save(); c.translate(W / 2, H * 0.42); c.scale(1.55, 1.5); EMBLEM[cls]?.(c); c.restore(); c.globalAlpha = 1;
  for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(28,18,12,${R() * 0.22})`; c.beginPath(); c.ellipse(R() * W, H - R() * R() * 190, 5 + R() * 20, 3 + R() * 8, 0, 0, 7); c.fill(); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (capes[cls] = t);
}
