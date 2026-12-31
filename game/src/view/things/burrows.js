// Burrows, around their middle. What gives one away is always the same: a dark way down.
import { TAU } from '../../core/math.js';
import { fill, line, oval, tuft, within } from './brush.js';

const ring = (x, y, rx, ry) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, 0, 0, TAU); return p; };
export const hole = (c, x = 0, y = 1, rx = 24, ry = 10) => { oval(c, '#3b1c0a', x, y, rx, ry); within(c, ring(x, y, rx, ry), () => oval(c, '#22100580', x, y + ry * 0.55, rx, ry)); };
// It fell in, and nobody comes out of it any more. The same for all of them: this one does mean something
export function caved(c) {
  oval(c, '#b9731c', 0, 0, 39, 17); oval(c, '#cf8a2c', -4, -3, 33, 12); oval(c, '#7a4214', 0, 1, 24, 10);
  fill(c, '#a5611a', 'M-23 2Q-16-8-4-5 4-12 14-5 23-2 23 3 14 11 0 11-16 10-23 2z'); fill(c, '#c07a24', 'M-19 1Q-13-6-4-4 4-9 11-4 4 2-4 3-14 5-19 1z');
  for (const [x, y, r] of [[13, 4, 4.5], [-9, 6, 3.4], [3, 7, 2.6]]) { oval(c, '#7d4611', x, y + 1, r * 1.3, r); oval(c, '#d09036', x - 0.8, y - 0.6, r, r * 0.7); }
}
export const BURROWS = {
  plain(c) { oval(c, '#b9731c', 0, 0, 39, 17); oval(c, '#cf8a2c', -4, -3, 33, 12); hole(c); },
  // earth thrown out to one side, darker because it is still damp
  fresh(c) {
    fill(c, '#a5611a', 'M-30-10Q-6-22 20-12 40-6 62 6 74 18 52 22 34 30 8 24-22 26-36 14-46 2-30-10z');
    fill(c, '#c07a24', 'M-28-10Q-4-20 18-12 36-6 54 5 62 14 44 16 26 22 4 18-20 20-32 9-42 0-28-10z');
    fill(c, '#8f5215', 'M26-2Q42 0 56 10 48 16 34 12 24 6 26-2z');
    for (const [x, y, r] of [[60, 24, 4], [70, 13, 3], [46, 27, 3.4], [28, 29, 2.6], [77, 22, 2.2], [52, 5, 3]]) { oval(c, '#7d4611', x, y + 1, r * 1.3, r); oval(c, '#b26c1f', x - 0.6, y - 0.4, r, r * 0.7); }
    hole(c, -4, 1, 23, 10);
    line(c, '#d99a3f', 2, 'M-24-6Q-6-13 14-8');
  },
  // a rim built up all around, so the rain stays out. Low, so its way down is where a prairie dog stands
  crater(c) {
    c.translate(0, 11); c.scale(1, 0.72);
    oval(c, '#2a150b30', 5, 14, 52, 14);
    fill(c, '#a9671a', 'M-50 13Q-40-6-26-19 0-30 26-19 42-5 50 13 28 26 0 26-30 26-50 13z');
    fill(c, '#c98529', 'M-50 13Q-40-6-26-19-8-25 4-25-8 0-2 26-32 25-50 13z');
    oval(c, '#dc9d3e', 0, -16, 28, 10.5); hole(c, 0, -15, 21, 7.5);
    line(c, '#8f5215', 2.4, 'M12-2q4 8 3 16M26-6q8 8 10 14M-20 0q-6 8-7 15');
  },
  // it has been there for years
  grassy(c) {
    oval(c, '#a87324', 0, 0, 42, 18); oval(c, '#c48f36', -4, -3, 35, 13);
    for (const [x, y, s] of [[-30, -7, 0.95], [-14, -11, 1.05], [6, -12, 1], [24, -8, 0.95]]) tuft(c, x, y, s, '#6d8a2d');
    hole(c);
    for (const [x, y, s] of [[-37, 8, 1], [-24, 15, 1.1], [33, 11, 1.1], [20, 16, 0.8]]) { tuft(c, x, y, s * 1.1, '#5d7a26'); tuft(c, x - 1, y + 1, s * 0.8, '#86a23a'); }
  },
  // dug under a flat stone, which makes a roof
  stone(c) {
    oval(c, '#b9731c', 2, 2, 44, 18); oval(c, '#cf8a2c', -2, 0, 38, 14); hole(c, 0, 3, 27, 11);
    fill(c, '#5c4a3f', 'M-40-6L-34-20 8-26 40-14 42-4 24 1-22 2z'); fill(c, '#7d6a5c', 'M-40-6L-34-20 8-26 16-6-22-1z'); fill(c, '#a8968a', 'M-34-20L8-26 40-14 12-10-22-10z');
    line(c, '#43342b', 2, 'M-8-21l5 9-3 5'); tuft(c, 42, 8, 0.9, '#6d8a2d');
  },
};
