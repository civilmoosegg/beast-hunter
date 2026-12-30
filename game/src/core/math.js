export const TAU = Math.PI * 2;
export const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, k) => a + (b - a) * k;
// 0 to 1 to 0, as k goes from 0 to 1
export const hump = k => Math.sin(clamp(k) * Math.PI);
// how far k is through the window a..b, smoothed
export const span = (k, a, b) => { const v = clamp((k - a) / (b - a)); return v * v * (3 - 2 * v); };
export const rand = (a, b) => a + Math.random() * (b - a);
// chance that comes out the same every time
export const dice = (seed = 11) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const pick = list => list[Math.floor(Math.random() * list.length)];
export const ease = {
  line: k => k,
  in: k => k * k,
  out: k => 1 - (1 - k) ** 3,
  both: k => k * k * (3 - 2 * k),
};
