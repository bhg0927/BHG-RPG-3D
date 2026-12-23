export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
// 움직이는 목표(p0→p1)를 부드럽게 따라간다. 화면 갱신 간격이 들쭉날쭉해도 따라가는 거리가 일정하다
export const chase = (a, p0, p1, k, dt) => { if (dt <= 0) return a; const lag = (p1 - p0) / dt / k; return p1 - lag + (a - p0 + lag) * Math.exp(-k * dt); };
export const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
export const turnTo = (a, b, max) => a + clamp(angDiff(a, b), -max, max);
export const dist2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const rand = (a = 1, b) => (b === undefined ? Math.random() * a : a + Math.random() * (b - a));
// 맵을 항상 같은 모양으로 만들기 위한 시드 난수
export function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
