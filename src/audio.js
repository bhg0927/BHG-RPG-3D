// 효과음은 파일 없이 WebAudio로 합성한다
let ctx, out, noise; export const audio = { vol: 1 };
export const audioContext = () => ctx;
export function unlock() {
  try {
    if (!ctx) { ctx = new (window.AudioContext || window.webkitAudioContext)(); out = ctx.createGain(); out.gain.value = 0.35; out.connect(ctx.destination); noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (ctx.state === 'suspended') ctx.resume();
  } catch { ctx = null; }
}
const env = (v, d, t) => { const g = ctx.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); g.connect(out); return g; };
function tone(type, f, f2, d, v, delay = 0) { const t = ctx.currentTime + delay, o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + d); o.connect(env(v, d, t)); o.start(t); o.stop(t + d); }
function hiss(type, f, f2, d, v) { const t = ctx.currentTime, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(); s.buffer = noise; b.type = type; b.Q.value = 1.2; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + d); s.connect(b); b.connect(env(v, d, t)); s.start(t, Math.random() * 0.4, d); }
const S = {
  swing: () => hiss('bandpass', 700, 2600, 0.16, 0.5), hit: () => { hiss('lowpass', 2600, 300, 0.13, 0.9); tone('square', 190, 60, 0.1, 0.25); }, crit: () => { hiss('lowpass', 4000, 200, 0.22, 1); tone('square', 150, 40, 0.2, 0.4); },
  hurt: () => { tone('sawtooth', 210, 80, 0.2, 0.35); hiss('lowpass', 900, 200, 0.16, 0.6); }, dodge: () => hiss('bandpass', 400, 1200, 0.22, 0.35), bone: () => [0, 0.06, 0.13, 0.17].forEach((d, i) => tone('triangle', 900 - i * 130, 500 - i * 60, 0.05, 0.4, d)),
  spin: () => hiss('bandpass', 500, 3000, 0.5, 0.7), wave: () => { tone('sawtooth', 300, 1200, 0.3, 0.2); hiss('bandpass', 1000, 4000, 0.35, 0.5); }, shot: () => { tone('triangle', 700, 200, 0.12, 0.4); hiss('highpass', 2000, 3000, 0.08, 0.3); },
  boom: () => { tone('sine', 120, 32, 0.5, 0.9); hiss('lowpass', 1200, 80, 0.5, 0.9); }, cast: () => tone('sawtooth', 110, 260, 0.6, 0.18), heal: () => [523, 659, 784].forEach((f, i) => tone('sine', f, f, 0.3, 0.35, i * 0.08)),
  squish: () => { tone('sine', 320, 70, 0.22, 0.35); hiss('lowpass', 900, 200, 0.18, 0.4); }, step: () => hiss('lowpass', 420, 160, 0.07, 0.16), fire: () => { tone('sawtooth', 420, 140, 0.18, 0.18); hiss('bandpass', 900, 300, 0.2, 0.4); }, ice: () => [1400, 1900, 2500].forEach((f, i) => tone('triangle', f, f * 0.7, 0.12, 0.2, i * 0.03)),
  level: () => [392, 523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.4, 0.4, i * 0.09)), quest: () => [587, 880].forEach((f, i) => tone('triangle', f, f, 0.35, 0.35, i * 0.12)), perfect: () => { [880, 1320, 1760].forEach((f, i) => tone('sine', f, f * 0.98, 0.5, 0.25, i * 0.05)); hiss('bandpass', 3000, 400, 0.5, 0.35); }, ui: () => tone('sine', 600, 800, 0.06, 0.25),
};
export function sfx(n) { if (ctx && audio.vol && !document.hidden) try { out.gain.value = 0.35 * audio.vol; S[n](); } catch { /* 소리는 게임 진행에 영향 없음 */ } }
