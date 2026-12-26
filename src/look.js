// 화면의 분위기: 하늘, 안개, 색 보정, 빛 번짐, 땅·불꽃 재질. 지역별 색은 world.js 의 MOOD 에서 정한다
import * as THREE from 'three';
import { rng } from './util.js';

export const SUN = new THREE.Vector3(25, 31, 21); // 햇빛이 오는 방향
const S = SUN.clone().normalize(), v3 = (v) => `vec3(${v.x.toFixed(4)}, ${v.y.toFixed(4)}, ${v.z.toFixed(4)})`, C = THREE.ShaderChunk;

// ── 이어 붙여도 티가 안 나는 잡음 그림 ── R 큰 얼룩, G 잔 얼룩, B 갈라진 금, A 고운 알갱이
function noiseTexture() {
  const N = 256, R = rng(7), out = new Uint8Array(N * N * 4), sm = (t) => t * t * (3 - 2 * t);
  const layer = (n) => { const g = Array.from({ length: n * n }, () => R()); return (x, y) => { const u = (x / N) * n, v = (y / N) * n, i = Math.floor(u), j = Math.floor(v), a = sm(u - i), b = sm(v - j), q = (p, r) => g[(p % n) + (r % n) * n]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }; };
  const fbm = (n) => { const l = [layer(n), layer(n * 2), layer(n * 4), layer(n * 8)]; return (x, y) => (l[0](x, y) * 8 + l[1](x, y) * 4 + l[2](x, y) * 2 + l[3](x, y)) / 15; }, big = fbm(4), fine = fbm(16);
  const K = 9, pts = Array.from({ length: K * K }, () => [R(), R()]);
  const crack = (x, y) => { const u = (x / N) * K, v = (y / N) * K, i = Math.floor(u), j = Math.floor(v); let a = 9, b = 9; for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) { const c = pts[((i + p + K) % K) + ((j + q + K) % K) * K], d = Math.hypot(i + p + c[0] - u, j + q + c[1] - v); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return Math.min(1, (b - a) * 1.6); };
  const wide = (v) => Math.max(0, Math.min(1, (v - 0.5) * 1.7 + 0.5)) * 255;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++) { out[i++] = wide(big(x, y)); out[i++] = wide(fine(x, y)); out[i++] = crack(x, y) * 255; out[i++] = R() * 255; }
  const t = new THREE.DataTexture(out, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
// 여러 재질이 함께 쓰는 값
export const U = { uTime: { value: 0 }, uNoise: { value: noiseTexture() }, uFoot: { value: new THREE.Vector3() }, uHor: { value: new THREE.Color() }, uTop: { value: new THREE.Color() }, uSunC: { value: new THREE.Color() }, uCloud: { value: 1 }, uRidge: { value: 1 }, uGlow: { value: 1 }, uNight: { value: 0 } };
// 둥근 점: 눈·불티·별가루가 네모로 보이지 않게 한다
let dotT; export const dot = () => { if (dotT) return dotT; const N = 32, a = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { const d = Math.hypot((i % N) - 15.5, Math.floor(i / N) - 15.5) / 15.5, k = Math.max(0, 1 - d); a.set([255, 255, 255, Math.min(1, k * 1.8) * 255], i * 4); } dotT = new THREE.DataTexture(a, N, N); dotT.magFilter = dotT.minFilter = THREE.LinearFilter; dotT.needsUpdate = true; return dotT; };

export const pointMat = (color, size, opacity) => { const m = new THREE.PointsMaterial({ color, map: dot(), size, transparent: true, opacity, depthWrite: false }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <logdepthbuf_vertex>', 'gl_PointSize = min(gl_PointSize, scale * 0.02);\n#include <logdepthbuf_vertex>'); }; m.customProgramCacheKey = () => 'dot'; return m; }; // 눈앞을 지나는 알갱이가 커지지 않게 크기를 묶는다

// ── 엔진 셰이더 고치기 ── 모든 재질에 적용되므로 재질을 만들기 전에 실행된다
const HAZE = `vec3 sunHaze(vec3 c, vec3 d) { float s = max(0.0, dot(normalize(d * vec3(1.0, 0.45, 1.0)), normalize(${v3(S)} * vec3(1.0, 0.3, 1.0)))); return c * (1.0 + vec3(0.34, 0.17, -0.02) * s * s * s); }\n`;
C.fog_pars_vertex = '#ifdef USE_FOG\n varying float vFogDepth; varying vec3 vFogW;\n#endif';
C.fog_vertex = '#ifdef USE_FOG\n vFogDepth = -mvPosition.z; vFogW = (vec4(mvPosition.xyz, 0.0) * viewMatrix).xyz;\n#endif';
C.fog_pars_fragment = `#ifdef USE_FOG\n uniform vec3 fogColor; varying float vFogDepth; varying vec3 vFogW; uniform float fogNear; uniform float fogFar;\n ${HAZE} float fogAmount() { float k = smoothstep(fogNear, fogFar, vFogDepth); return mix(k * k, k, 0.3); }\n#endif`;
// 안개를 색 보정보다 먼저 섞어야 하늘과 먼 산의 색이 맞는다
const FOG = `#ifdef USE_FOG\n { vec3 fc = fogColor;\n #ifdef TONE_MAPPING\n fc = sRGBTransferEOTF(vec4(fc, 1.0)).rgb;\n #endif\n gl_FragColor.rgb = mix(gl_FragColor.rgb, sunHaze(fc, vFogW), fogAmount()); }\n#endif\n`;
C.tonemapping_fragment = FOG + C.tonemapping_fragment; C.fog_fragment = '';
// 색 보정: 밝은 곳은 따뜻하게, 어두운 곳은 푸르게, 채도는 조금 높게
C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  vec3 x = max(color, 0.0) * toneMappingExposure * 0.8; x = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
  float l = dot(x, vec3(0.2126, 0.7152, 0.0722)); x = pow(mix(vec3(l), x, 0.86), vec3(1.1)); float gr = max(0.0, x.g - max(x.r, x.b)); x += vec3(0.16, -0.34, 0.1) * gr; /* 형광빛 초록을 올리브색으로 가라앉힌다 */ x += mix(vec3(0.0, 0.002, 0.008), vec3(0.01, 0.003, -0.01), smoothstep(0.08, 0.7, l));
  return clamp(x, 0.0, 1.0); }`);
// 인물 가장자리를 하늘빛으로 살짝 밝혀 배경에서 떠 보이게 한다(RIM 표시가 있는 재질만)
C.opaque_fragment = `#ifdef RIM\n { float rim = 1.0 - max(0.0, dot(normal, normalize(vViewPosition))); outgoingLight += (diffuseColor.rgb * 0.75 + 0.05) * smoothstep(0.5, 1.0, rim) * 0.75 * smoothstep(-0.5, 0.7, normal.y); }\n#endif\n` + C.opaque_fragment;
export const rim = (m) => { m.defines = { ...m.defines, RIM: '' }; };

// ── 하늘 ── 카메라를 둘러싼 돔 하나에 해, 구름, 먼 산줄기, 별을 그린다
export function buildSky(root, mobile) {
  const m = new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, defines: mobile ? { LITE: '' } : {},
    vertexShader: 'varying vec3 vDir; void main() { vDir = position; vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position * 40.0, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `varying vec3 vDir; uniform vec3 uHor, uTop, uSunC; uniform float uTime, uCloud, uRidge, uGlow, uNight; uniform sampler2D uNoise; ${HAZE}
    float cloud(vec2 p) { float a = texture2D(uNoise, p).r * 0.68 + texture2D(uNoise, p * 2.7 + 0.31).g * 0.24;
      #ifndef LITE
      a += texture2D(uNoise, p * 7.3 - uTime * 0.0006).g * 0.1;
      #endif
      return a; }
    void main() {
      vec3 d = normalize(vDir), hor = sunHaze(uHor, d), c = mix(hor, uTop, 1.0 - pow(1.0 - clamp(d.y * 1.12, 0.0, 1.0), 2.6)); float s = max(0.0, dot(d, ${v3(S)}));
      if (uNight > 0.01 && d.y > -0.6) { vec2 q = vec2(atan(d.x, d.z) * 0.318, d.y); float n = texture2D(uNoise, q * vec2(1.0, 0.8) + 0.2).r, b = texture2D(uNoise, q * vec2(2.0, 1.3) + n * 0.2).r, w = exp(-pow((d.y - 0.32 - 0.3 * sin(q.x * 3.14 + 0.6)) * 3.0, 2.0));
        c += uNight * (vec3(0.20, 0.08, 0.36) * smoothstep(0.4, 0.95, n) * 0.55 + mix(vec3(0.34, 0.16, 0.62), vec3(0.12, 0.38, 0.62), b) * w * smoothstep(0.25, 0.9, b) * 0.75); }
      c += uSunC * uGlow * (smoothstep(0.9988, 0.9994, s) * 3.0 + pow(s, 350.0) * 0.8 + pow(s, 24.0) * 0.16);
      if (uCloud > 0.01 && d.y > 0.015) { vec2 p = d.xz / (d.y + 0.16) * 0.085 + vec2(uTime * 0.0011, 0.0); float n = cloud(p), k = smoothstep(0.5, 0.66, n), lit = clamp((n - cloud(p + ${v3(S)}.xz * 0.016)) * 5.0 + 0.62, 0.0, 1.0);
        vec3 w = mix(mix(uTop, hor, 0.62) * 0.92, uSunC * 0.72 + hor * 0.42, lit); w += uSunC * pow(s, 10.0) * 0.3 * (1.0 - k * 0.7); c = mix(c, w, k * uCloud * smoothstep(0.015, 0.16, d.y)); }
      if (uRidge > 0.01) { float a = atan(d.x, d.z) * 0.15915; for (int i = 0; i < 2; i++) { float f = float(i), h = 0.035 + (texture2D(uNoise, vec2(a * (2.0 + f), 0.13 + f * 0.37)).r * 0.75 + texture2D(uNoise, vec2(a * 6.0, 0.6 + f * 0.2)).g * 0.25) * (0.19 - f * 0.06); c = mix(c, mix(hor, uTop * 0.62, (0.26 + f * 0.12) * smoothstep(h * 0.35, h, d.y)), smoothstep(h + 0.003, h - 0.003, d.y) * uRidge); } }
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  });
  const sky = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), m); sky.frustumCulled = false; sky.renderOrder = -10; root.add(sky); return sky;
}

// ── 땅 ── 꼭짓점 색 위에 얼룩과 손그림 결(paint.js)을 얹는다. road 가 있으면 길 가장자리를 삐뚤빼뚤하게 그린다. wild: 'SNOW' 눈결, 'FIRE' 갈라진 바위
import { groundTex, wildTex } from './paint.js';
const LITE = matchMedia('(pointer: coarse)').matches || /[?&]touch/.test(location.search);
export function groundMat(mat, road, wild) {
  mat.defines = { ...mat.defines, ...(road ? { ROAD: '' } : {}), ...(wild ? { [wild]: '' } : {}), ...(LITE ? { LITE: '' } : {}) }; // 휴대폰은 가까이서만 보이는 결을 생략한다
  mat.onBeforeCompile = (s) => {
    s.uniforms.uNoise = U.uNoise; s.uniforms.uPaint = { value: groundTex() }; if (wild) s.uniforms.uWild = { value: wildTex() };
    s.vertexShader = 'varying vec3 vWP; varying vec3 vWN;\n#ifdef ROAD\n attribute vec3 aRoadC; attribute float aRoad; varying vec3 vRoadC; varying float vRoad;\n#endif\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = (modelMatrix * vec4(position, 1.0)).xyz; vWN = normal;\n#ifdef ROAD\n vRoadC = aRoadC; vRoad = aRoad;\n#endif');
    s.fragmentShader = 'uniform sampler2D uNoise, uPaint, uWild; varying vec3 vWP; varying vec3 vWN;\n#ifdef ROAD\n varying vec3 vRoadC; varying float vRoad;\n#endif\n' + s.fragmentShader.replace('#include <color_fragment>', `
      vec3 g = vColor; vec4 n1 = texture2D(uNoise, vWP.xz * 0.011), n2 = texture2D(uNoise, vWP.xz * 0.047 + 0.3); vec2 pw = vWP.xz + (n2.rg - 0.5) * 1.2; vec4 pa = texture2D(uPaint, pw * 0.2);
      #ifdef LITE
      vec4 n3 = vec4(pa.g); // 휴대폰은 손그림 결을 잔 얼룩으로도 써서 그림을 한 번 덜 읽는다
      #else
      vec4 n3 = texture2D(uNoise, vWP.xz * 0.19);
      #endif
      float green = clamp((g.g - max(g.r, g.b)) * 9.0, 0.0, 1.0);
      g *= 0.8 + 0.4 * n2.r; g = mix(g, g * vec3(1.2, 1.06, 0.7), smoothstep(0.42, 0.8, n1.r) * 0.6 * green); g = mix(g, g * vec3(0.72, 0.9, 0.86), smoothstep(0.5, 0.2, n1.r) * 0.6 * green); g *= 0.86 + 0.28 * n3.g;
      float turf = pa.g, soil = pa.r;
      #ifndef LITE
      { vec4 pb = texture2D(uPaint, mat2(0.8, 0.6, -0.6, 0.8) * pw * 0.145 + 0.37); float q = smoothstep(0.35, 0.65, n1.g); turf = mix(turf, pb.g, q); soil = mix(soil, pb.r, q); } // 크기와 방향이 다른 결을 섞어 되풀이되는 무늬를 감춘다
      #endif
      float bald = smoothstep(0.62, 0.8, n2.g * 0.6 + n1.g * 0.5) * green * 0.75, bed = 0.45 + 1.15 * soil; vec3 gg = g * (0.26 + 1.55 * turf); gg = mix(gg, gg * vec3(1.16, 1.06, 0.72), smoothstep(0.55, 0.85, turf) * green);
      #if defined(SNOW) || defined(FIRE)
        vec4 wd = texture2D(uWild, pw * 0.13); float in3 = smoothstep(135.0, 160.0, abs(vWP.x)); // 고갯길에서는 들판의 결과 이어지게 서서히 바꾼다
      #endif
      #ifdef SNOW
        bed = mix(bed, 0.62 + 0.76 * wd.r, in3);
      #endif
      #ifdef FIRE
        bed = mix(bed, 0.2 + 1.5 * wd.g, in3);
      #endif
      g = mix(g * bed, gg, green); g = mix(g, vec3(dot(g, vec3(0.4))) * vec3(1.35, 1.02, 0.66) * (0.5 + 1.1 * soil), bald); float open = 1.0;
      #ifdef ROAD
        float rd = vRoad + (n2.g - 0.5) * 1.5 + (n3.g - 0.5) * 0.9 + (turf - 0.45) * 1.1, k = 1.0 - smoothstep(1.95, 2.3, rd); vec3 rc = vRoadC * (0.82 + 0.3 * n2.r) * (0.9 + 0.2 * n3.g); rc *= 1.0 - 0.26 * smoothstep(0.55, 0.2, abs(abs(vRoad) - 0.95)); rc *= (0.12 + 1.76 * soil) * mix(vec3(0.8, 0.74, 0.7), vec3(1.12, 1.06, 0.98), n2.r);
        { float w = n1.g * 0.55 + n2.r * 0.3 + 0.1, pave = smoothstep(0.4, 0.5, w - vRoad * 0.04); rc = mix(rc, vec3(dot(vRoadC, vec3(0.42))) * vec3(1.2, 1.02, 0.78) * (0.12 + 1.62 * pa.b), pave * pa.a); rc = mix(rc, g * 0.9, (1.0 - pa.a) * pave * 0.6); } // 판석이 남은 자리와 그 틈의 풀
        open = 1.0 - k;
        g *= 1.0 - 0.22 * (1.0 - smoothstep(2.3, 3.0, rd)); g = mix(g, rc, k);
      #endif
      float steep = 1.0 - smoothstep(0.74, 0.88, normalize(vWN).y + (n3.g - 0.5) * 0.12); vec3 stone = vec3(dot(g, vec3(0.34))) * vec3(1.08, 1.02, 0.98) * (0.75 + 0.5 * n3.g); g = mix(g, stone, steep * 0.8);
      #ifndef LITE
      g += smoothstep(0.55, 0.75, min(g.r, g.b)) * smoothstep(0.985, 1.0, texture2D(uNoise, vWP.xz * 0.8).a) * 1.2 * smoothstep(18.0, 6.0, length(vViewPosition));
      #endif
      #ifdef FIRE
      totalEmissiveRadiance += vec3(1.0, 0.24, 0.04) * wd.b * in3 * open * smoothstep(0.56, 0.78, n1.r) * (1.0 - steep) * 0.9; // 달아오른 틈
      #endif
      diffuseColor.rgb *= g;`);
  };
  mat.customProgramCacheKey = () => 'ground' + !!road + (wild || ''); return mat;
}

// ── 불꽃 ── 늘 카메라를 보는 판 하나에 불꽃과 둘레의 빛무리를 함께 그린다
const fires = new Map(), fireGeo = new THREE.PlaneGeometry(4, 4).translate(0, 0.55, 0);
export function fireMesh(color, count) {
  if (!fires.has(color)) fires.set(color, new THREE.ShaderMaterial({
    uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uTime: U.uTime, uNoise: U.uNoise, uC: { value: new THREE.Color(color) } }, fog: true, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: `#include <fog_pars_vertex>
      varying vec2 vQ; varying float vSeed; void main() { mat4 M = modelMatrix;
      #ifdef USE_INSTANCING
      M = modelMatrix * instanceMatrix;
      #endif
      vQ = position.xy; vSeed = fract(M[3].x * 0.37 + M[3].z * 0.23); vec3 c = M[3].xyz, r = vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]); vec4 mvPosition = viewMatrix * vec4(c + normalize(r) * position.x * length(M[0].xyz) + normalize(vec3(viewMatrix[0][1], viewMatrix[1][1] + 0.8, viewMatrix[2][1])) * position.y * length(M[1].xyz), 1.0); mvPosition.xyz *= 1.0 - 0.25 / length(mvPosition.xyz); gl_Position = projectionMatrix * mvPosition;
      #include <fog_vertex>
    }`,
    fragmentShader: `#include <fog_pars_fragment>
      varying vec2 vQ; varying float vSeed; uniform float uTime; uniform sampler2D uNoise; uniform vec3 uC;
      void main() { float y = clamp(vQ.y / 1.5, 0.0, 1.0), t = uTime + vSeed * 40.0, n = texture2D(uNoise, vec2(vQ.x * 0.16 + vSeed, vQ.y * 0.17 - t * 0.33)).r, m = texture2D(uNoise, vec2(vQ.x * 0.33 - vSeed, vQ.y * 0.24 - t * 0.55)).g;
      float x = abs(vQ.x + (n - 0.5) * 0.75 * y + sin(t * 5.0 + vQ.y * 4.0) * 0.05 * y), w = 0.52 * pow(1.0 - y, 0.75) * smoothstep(-0.12, 0.28, vQ.y) + 0.03, e = 1.0 - x / w - (m - 0.35) * 1.1 * y; e *= step(0.0, vQ.y + 0.1) * step(vQ.y, 1.5);
      float a = smoothstep(0.0, 0.1, e), b = smoothstep(0.3, 0.42, e - y * 0.22), c = smoothstep(0.56, 0.68, e - y * 0.42); vec3 hot = mix(uC, vec3(1.0, 0.93, 0.72), 0.45), f = mix(mix(uC * vec3(1.0, 0.72, 0.8) * 1.7, hot * 2.0, b), vec3(1.0, 0.97, 0.9) * 2.6, c);
      float h = max(0.0, 1.0 - length((vQ - vec2(0.0, 0.55)) * 0.5)); h = h * h * h * (0.3 + 0.05 * sin(t * 11.0)); vec3 q = vec3(0.0); for (int i = 0; i < 3; i++) { float k = float(i), u = fract(t * (0.35 + k * 0.08) + k * 0.37); vec2 p = vec2(sin(t * 1.3 + k * 2.4) * 0.35 * u + (k - 1.0) * 0.14, 0.5 + u * 1.8); q += uC * 2.4 * smoothstep(0.045, 0.02, length(vQ - p)) * (1.0 - u); }
      float z = 1.0; 
      #ifdef USE_FOG
      z = 1.0 - fogAmount();
      #endif
      gl_FragColor = vec4((f * a + uC * h * (1.0 - a) + q) * z, a * 0.96 * z);
      #ifdef TONE_MAPPING
      gl_FragColor.rgb = max(vec3(0.0), toneMapping(gl_FragColor.rgb) - toneMapping(vec3(0.0))); // 빛이 없는 곳에 네모난 판이 비치지 않게
      #endif
      #include <colorspace_fragment>
    }`,
  }));
  return count ? new THREE.InstancedMesh(fireGeo, fires.get(color), count) : new THREE.Mesh(fireGeo, fires.get(color));
}

// ── 빛 번짐 ── 화면을 밝기 제한 없이 그린 뒤 밝은 곳만 퍼뜨려 더한다. 휴대폰·낮은 화질에서는 끈다
export class Post {
  constructor(r) {
    this.r = r; this.on = false; this.can = !!(r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float'));
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
    this.quad = new THREE.Mesh(g); this.quad.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.quad);
    const mk = (u, f, o = {}) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(u.map((k) => [k, { value: null }])), vertexShader: 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'varying vec2 vUv; uniform sampler2D tA;\n' + f, depthTest: false, depthWrite: false, ...o });
    const four = 'uniform vec2 px; vec3 four(float k) { return (texture2D(tA, vUv + px * vec2(-k, -k)).rgb + texture2D(tA, vUv + px * vec2(k, -k)).rgb + texture2D(tA, vUv + px * vec2(-k, k)).rgb + texture2D(tA, vUv + px * vec2(k, k)).rgb) * 0.25; }\n';
    this.pick = mk(['tA', 'px'], four + 'void main() { vec3 c = min(four(1.0), vec3(6.0)); float b = max(c.r, max(c.g, c.b)); gl_FragColor = vec4(c * smoothstep(0.95, 1.9, b), 1.0); }');
    this.down = mk(['tA', 'px'], four + 'void main() { gl_FragColor = vec4(texture2D(tA, vUv).rgb * 0.4 + four(1.0) * 0.6, 1.0); }');
    this.up = mk(['tA', 'px'], four + 'void main() { gl_FragColor = vec4((four(0.5) + four(1.2)) * 0.5, 1.0); }', { blending: THREE.AdditiveBlending, transparent: true });
    this.out = mk(['tA', 'tB'], `uniform sampler2D tB; void main() { vec2 q = vUv - 0.5; vec3 c = texture2D(tA, vUv).rgb + texture2D(tB, vUv).rgb * 0.2; c *= 1.0 - dot(q, q) * 0.42; gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`);
  }
  size(w, h) {
    if (this.w === w && this.h === h) return; this.dispose(); this.w = w; this.h = h; const o = { type: THREE.HalfFloatType, depthBuffer: false };
    this.main = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: w * h > 3e6 ? 2 : 4 }); this.mips = []; for (let i = 1; i <= 5; i++) this.mips.push(new THREE.WebGLRenderTarget(Math.max(2, w >> i), Math.max(2, h >> i), o));
  }
  dispose() { this.main?.dispose(); this.mips?.forEach((t) => t.dispose()); this.w = 0; }
  pass(mat, from, to) { const u = mat.uniforms; u.tA.value = from.texture; if (u.px) (u.px.value ||= new THREE.Vector2()).set(1 / from.width, 1 / from.height); this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.sc, this.cam); }
  render(scene, cam) {
    const r = this.r; if (!this.on || !this.can) return r.render(scene, cam); this.size(r.domElement.width, r.domElement.height); const M = this.mips;
    r.setRenderTarget(this.main); r.render(scene, cam); const auto = r.autoClear; r.autoClear = false;
    this.pass(this.pick, this.main, M[0]); for (let i = 1; i < M.length; i++) this.pass(this.down, M[i - 1], M[i]); for (let i = M.length - 1; i > 0; i--) this.pass(this.up, M[i], M[i - 1]);
    this.out.uniforms.tB.value = M[0].texture; this.pass(this.out, this.main, null); r.autoClear = auto;
  }
}
