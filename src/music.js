// 배경음악: 음원 파일 없이 화음 진행과 간단한 악기로 실시간 연주한다
import { audioContext } from './audio.js';
const N = (m) => 440 * 2 ** ((m - 69) / 12);
// bpm, 화음(미디 음), 가락(화음 구성음 번호, -는 쉼), 악기 성격
const SONGS = {
  village: { bpm: 84, ch: [[60, 64, 67, 71], [57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 67]], mel: '0-2-3-2-1-2-0---', lead: 'triangle', pad: 0.05, vol: 0.9 },
  field: { bpm: 96, ch: [[62, 65, 69, 72], [58, 62, 65, 70], [53, 57, 60, 65], [60, 64, 67, 70]], mel: '0-12-3--2-1-0-1-', lead: 'triangle', pad: 0.05, bass: 1, vol: 0.85 },
  crypt: { bpm: 62, ch: [[50, 53, 57, 60], [49, 53, 56, 60], [46, 50, 53, 58], [45, 49, 52, 57]], mel: '3-----1---2-----', lead: 'sine', pad: 0.1, vol: 0.95 },
  snow: { bpm: 74, ch: [[64, 67, 71, 74], [60, 64, 67, 71], [55, 59, 62, 67], [62, 66, 69, 73]], mel: '3---2-1---0-2---', lead: 'sine', pad: 0.075, vol: 1 },
  fire: { bpm: 88, ch: [[52, 55, 59, 64], [53, 57, 60, 65], [52, 55, 59, 62], [50, 53, 57, 60]], mel: '0--1-0--3--2-1--', lead: 'triangle', pad: 0.07, bass: 1, vol: 0.95 },
  star: { bpm: 70, ch: [[57, 60, 64, 71], [53, 57, 60, 67], [60, 64, 67, 74], [55, 59, 62, 69]], mel: '3-2---0-1---3---', lead: 'sine', pad: 0.085, vol: 1 },
  boss: { bpm: 138, ch: [[50, 53, 57, 62], [50, 53, 58, 62], [48, 52, 55, 60], [49, 52, 57, 61]], mel: '0-0-3-0-2-0-1-0-', lead: 'sawtooth', pad: 0.05, bass: 2, drum: 1, vol: 0.8 },
};
export const music = { vol: 1, want: '', cur: '' };
let out, step = 0, next = 0, noise, bar = 0;
function note(ctx, type, f, t, d, v, cut = 3000, att = 0.01) { const o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createBiquadFilter(); o.type = type; o.frequency.value = f; l.type = 'lowpass'; l.frequency.value = cut; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(0.0006, t + d); o.connect(l); l.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.02); }
function hit(ctx, t, f, d, v) { const s = ctx.createBufferSource(), g = ctx.createGain(), l = ctx.createBiquadFilter(); s.buffer = noise; l.type = f > 3000 ? 'highpass' : 'lowpass'; l.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); s.connect(l); l.connect(g); g.connect(out); s.start(t); s.stop(t + d); }
function tick() {
  const ctx = audioContext(); if (!ctx || ctx.state !== 'running') return;
  if (!out) { out = ctx.createGain(); out.gain.value = 0; const dl = ctx.createDelay(1), fb = ctx.createGain(), wet = ctx.createGain(); dl.delayTime.value = 0.33; fb.gain.value = 0.35; wet.gain.value = 0.28; out.connect(ctx.destination); out.connect(dl); dl.connect(fb); fb.connect(dl); dl.connect(wet); wet.connect(ctx.destination); noise = ctx.createBuffer(1, ctx.sampleRate / 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  const now = ctx.currentTime, quiet = !music.vol || !music.want || document.hidden;
  if (music.cur !== music.want || quiet) { out.gain.setTargetAtTime(0, now, 0.25); if (quiet) { next = 0; music.cur = ''; return; } if (out.gain.value < 0.004 || !music.cur) { music.cur = music.want; step = bar = 0; next = now + 0.05; } else return; }
  const s = SONGS[music.cur]; out.gain.setTargetAtTime(0.2 * s.vol * music.vol, now, 0.4); if (next < now - 0.5) next = now + 0.05; const len = 60 / s.bpm / 2;
  while (next < now + 0.35) {
    const i = step % 16, c = s.ch[bar % 4]; if (i === 0) for (const m of c) { note(ctx, 'sawtooth', N(m - 12) * 1.003, next, len * 17, s.pad, 700, 0.6); note(ctx, 'triangle', N(m), next, len * 17, s.pad, 1200, 0.8); }
    const k = s.mel[(i + (bar % 8 > 3 ? 4 : 0)) % 16]; if (k !== '-' && (bar % 8 !== 7 || i < 8)) note(ctx, s.lead, N(c[k] + 12), next, len * (s.lead === 'sawtooth' ? 1.4 : 5), s.lead === 'sawtooth' ? 0.1 : 0.24, s.lead === 'sawtooth' ? 1800 : 4000);
    if (s.bass && i % (4 / s.bass) === 0) note(ctx, 'triangle', N(c[0] - 24), next, len * 2.4, 0.42, 500); if (!s.bass && i === 0) note(ctx, 'sine', N(c[0] - 24), next, len * 12, 0.34, 400, 0.2);
    if (s.drum) { if (i % 4 === 0) { note(ctx, 'sine', 62, next, 0.22, 0.9, 300); hit(ctx, next, 500, 0.08, 0.5); } if (i % 8 === 4) hit(ctx, next, 2400, 0.16, 0.45); if (i % 2) hit(ctx, next, 7000, 0.04, 0.12); }
    next += len; if (++step % 16 === 0) bar++;
  }
}
setInterval(tick, 110);
