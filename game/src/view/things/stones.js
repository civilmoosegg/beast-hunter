// What takes the place of the boulder, with the middle of its foot at 0,0. ground: what stays there when the ship lifts it. For the rest, see trees.js
import { dice } from '../../core/math.js';
import { fill, line, oval, shadow, tuft, within } from './brush.js';

// specks and patches that stay inside the stone
const specks = (c, shape, colors, n, seed, box) => within(c, shape, () => { const r = dice(seed); for (let i = 0; i < n; i++) oval(c, colors[i % colors.length], box[0] + r() * box[2], box[1] + r() * box[3], 1 + r() * 1.6, 0.8 + r() * 1.2); });
const lichen = (c, shape, spots) => within(c, shape, () => { for (const [x, y, s, color] of spots) for (const [a, b, r] of [[0, 0, 7], [7, 3, 5], [-6, 4, 4.5], [2, -6, 4]]) oval(c, color, x + a * s, y + b * s, r * s, r * s * 0.78); });
const EGG = 'M-62-4Q-72-36-50-64-24-92 14-88 54-82 66-46 72-16 58-2 24 9-20 7-52 8-62-4z', HALF_L = 'M-66-2Q-76-34-56-62-38-84-14-86L-20-56-12-34-18-8-14 5Q-50 9-66-2z', HALF_R = 'M12 6L6-14 14-38 6-60 16-82Q54-76 68-42 76-14 60 0 38 9 12 6z';
const GREY = ['#a8968a', '#7d6a5c', '#5c4a3f'], PINK = ['#d3b5a8', '#b48f83', '#8c6b63'], SLATE = ['#b3b7b0', '#8b8f8c', '#676c6b'];
// where so many bison have stood to scratch themselves
const trench = c => { oval(c, '#a5611a', 0, 0, 88, 23); oval(c, '#8a4e14', 0, 1, 78, 18); oval(c, '#c07a24', -4, 9, 66, 9); };
export const STONES = {
  plain: { box: [66, 72, 100, 14], tall: 94, half: 62, bits: GREY, load: 'stone', ground: c => shadow(c, 62, 15), body(c) {
    c.translate(-62, -104); fill(c, '#7d6a5c', 'M4 104Q4 74 20 46L56 10l44 20q20 40 20 74Q62 118 4 104z'); fill(c, '#5c4a3f', 'M56 10l44 20q20 40 20 74-22 6-48 7-2-52-16-101z'); fill(c, '#a8968a', 'M20 46L56 10l8 36-28 20z'); line(c, '#43342b', 2.5, 'M36 66l-6 20 8 16M84 48l12 16-4 20');
  } },
  // left behind by the ice, far from where it was made: round, and of a rock there is nowhere else around
  granite: { box: [76, 80, 98, 16], tall: 90, half: 72, bits: PINK, load: 'stonePink', ground: c => shadow(c, 70, 16), body(c) {
    fill(c, '#b48f83', EGG); within(c, EGG, () => { fill(c, '#8c6b63', 'M22-96Q34-56 14-26 4-6 10 14H90V-96z'); fill(c, '#d3b5a8', 'M-70-50Q-50-96 14-96 38-90 30-78-10-76-34-50-52-34-66-34z'); });
    specks(c, EGG, ['#5f4742', '#ead4c8', '#7a5a53'], 74, 7, [-70, -90, 140, 98]); line(c, '#6e5049', 2.2, 'M-34-46q10 14 4 32M36-60q12 12 8 30');
  } },
  // the ice dragged it, and left the marks
  scratched: { box: [82, 86, 80, 16], tall: 74, half: 76, bits: SLATE, load: 'stoneSlate', ground: c => shadow(c, 78, 16), body(c) {
    const s = 'M-72-2Q-76-28-58-44L-6-66Q44-70 70-34 78-12 66 0 20 8-30 6-64 6-72-2z'; fill(c, '#8b8f8c', s);
    within(c, s, () => { fill(c, '#676c6b', 'M30-80Q36-40 16-18 6-4 10 12H90V-80z'); fill(c, '#b3b7b0', 'M-76-40L-6-72Q30-72 34-58L-52-22z'); c.lineWidth = 2.2; for (let i = 0; i < 7; i++) { c.strokeStyle = i % 2 ? '#d3d6cd' : '#565b5b'; c.beginPath(); c.moveTo(-66 + i * 9, -20 + i * 3.4); c.lineTo(8 + i * 9, -58 + i * 3.4); c.stroke(); } });
  } },
  // bison have scratched themselves on it for thousands of years: shiny, with a trench worn all around
  rubbing: { box: [66, 72, 98, 18], tall: 90, half: 72, bits: GREY, load: 'stone', ground: c => trench(c), body(c) {
    const s = 'M-52 0Q-58-38-38-66-16-92 18-86 48-78 54-40 58-12 50 2 20 11-18 9-46 9-52 0z'; fill(c, '#7a6457', s);
    within(c, s, () => { fill(c, '#584439', 'M22-94Q32-50 14-20 6 0 12 14H70V-94z'); fill(c, '#a08876', 'M-60-46Q-40-94 18-94 34-88 28-76-6-74-28-46-44-30-56-26z'); fill(c, '#d9c6b0', 'M-36-56Q-20-80 6-80 12-78 8-74-14-70-28-50-34-46-36-56z'); fill(c, '#5a4539', 'M-60 4Q-10-5 60 0V14H-60z'); });
    line(c, '#4a2a18', 2.4, 'M48-34q9 3 7 12M50-28q8 5 4 13M-52-22q-8 4-5 12'); line(c, '#6b3f22', 2, 'M46-24q8 6 5 14');
  } },
  // frost got into it, and now there is grass in the middle
  split: { box: [80, 82, 96, 16], tall: 88, half: 76, bits: GREY, load: 'stone', ground: c => shadow(c, 74, 16), body(c) {
    fill(c, '#3a2a22', 'M-18-60L12-60 14 2H-18z');
    tuft(c, -3, 2, 1.9, '#5d7a26'); tuft(c, -2, 4, 1.4, '#8aa63c');
    fill(c, '#9d9187', HALF_L); within(c, HALF_L, () => { fill(c, '#c5bab0', 'M-76-40Q-56-90-10-90L-22-74Q-46-62-58-30z'); fill(c, '#71665e', 'M-22-90L-30-54-22-32-28-6-24 10H0V-90z'); });
    fill(c, '#85796f', HALF_R); within(c, HALF_R, () => { fill(c, '#5f554e', 'M44-80Q48-40 34-18 26 0 30 12H80V-80z'); fill(c, '#b3a79d', 'M10-90Q50-82 60-58 34-66 14-58z'); });
    specks(c, HALF_L, ['#5f554e', '#ddd3ca'], 26, 3, [-74, -86, 60, 90]); specks(c, HALF_R, ['#4c433d', '#cbc0b6'], 24, 9, [6, -82, 66, 88]);
  } },
  // the ice melted, and set it down on top of the others
  perched: { box: [70, 70, 104, 16], tall: 98, half: 68, bits: PINK, load: 'stonePink', ground: c => shadow(c, 58, 14), body(c) {
    for (const [d, a, b, l] of [['M-46 2L-44-16-30-24-14-18-10 4z', '#7d6a5c', 'M-26 4L-24-22-14-18-10 4z', 'M-44-16L-30-24-20-20-30-14z'], ['M8 5L12-16 28-24 44-14 46 3z', '#7d6a5c', 'M28 6L32-22 44-14 46 3z', 'M12-16L28-24 36-19 24-14z']]) { fill(c, a, d); fill(c, '#5c4a3f', b); fill(c, '#a8968a', l); }
    c.translate(0, 5); const s = 'M-60-42Q-66-66-44-86-10-106 34-94 62-82 62-56 58-32 34-24-4-16-38-22-56-28-60-42z'; fill(c, '#a98a7c', s); within(c, s, () => { fill(c, '#7d6157', 'M20-108Q40-70 8-40-20-26-40-20L60-10 70-100z'); fill(c, '#cdb1a3', 'M-66-56Q-50-104 20-104 40-98 30-90-14-88-36-64-50-52-60-46z'); }); specks(c, s, ['#5d463e', '#e6cfc2'], 46, 13, [-62, -100, 124, 82]);
  } },
  // flat layers, and the only pink there is on the plains
  quartzite: { box: [76, 80, 84, 14], tall: 82, half: 74, bits: PINK, load: 'stonePink', ground: c => shadow(c, 74, 15), body(c) {
    for (const [d, a, b, l] of [['M-70 2L-66-20 58-24 70-4 60 5-40 7z', '#b77a6c', 'M22 6L26-23 58-24 70-4 60 5z', 'M-66-20L-40-28 50-31 58-24z'], ['M-56-22L-58-44 40-50 52-32 46-23z', '#c48a7a', 'M14-23L16-48 40-50 52-32 46-23z', 'M-58-44L-30-53 32-57 40-50z'], ['M-34-48L-30-70 22-74 30-60 26-50z', '#b77a6c', 'M2-49L6-73 22-74 30-60 26-50z', 'M-30-70L-12-78 14-79 22-74z']]) { fill(c, a, d); fill(c, '#8f584e', b); fill(c, '#e0b1a0', l); }
    line(c, '#8f584e', 1.8, 'M-62-10L16-13M-50-34L10-37M-28-60L2-62');
  } },
  mossy: { box: [66, 70, 86, 14], tall: 80, half: 66, bits: GREY, load: 'stone', ground: c => shadow(c, 64, 15), body(c) {
    const s = 'M-58 0Q-62-30-42-50L-4-76 40-56Q60-24 58 0 20 8-24 7-50 7-58 0z'; fill(c, '#7d6a5c', s); within(c, s, () => { fill(c, '#5c4a3f', 'M-4-80L46-60 70 20H0Q6-30-4-80z'); fill(c, '#a8968a', 'M-46-46L-4-80 6-44-26-22z'); });
    lichen(c, s, [[-24, -44, 1.3, '#e08a2c'], [-40, -14, 1, '#b9bd6a'], [22, -48, 1.2, '#a3aa58'], [34, -14, 1.3, '#c97320'], [2, -18, 0.9, '#b9bd6a'], [-4, -66, 1, '#b9bd6a']]); line(c, '#43342b', 2.4, 'M-2-42l8 16-4 18');
  } },
};
