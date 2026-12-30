// Cottonwoods and bur oaks, with the middle of their foot at 0,0. The trunk and the crown are apart, so the wind and the blows move one more than the other.
//   ground   what stays on the ground when the ship lifts it        trunk, crown   the rest. A bare one is all trunk
//   box      how much room it takes: left, right, up and down       pivot          what the crown turns around
//   tall     how high it is     half   how far it goes to each side     high   where its leaves are
//   bits     the colors of what falls off it when it is hit         load           what a vulture takes from it, in loads.js
import { TAU, dice } from '../../core/math.js';
import { fill, line, oval, shadow, within } from './brush.js';

// A crown made of clumps: { x, y, rx, ry, up }. up: it catches the light. The dark tone is left showing below each one.
function crown(c, clumps, [dark, middle, light], drop = 9) {
  const all = new Path2D(); for (const [x, y, rx, ry] of clumps) { all.moveTo(x + rx, y); all.ellipse(x, y, rx, ry, 0, 0, TAU); }
  fill(c, dark, all);
  within(c, all, () => { for (const [x, y, rx, ry] of clumps) oval(c, middle, x - 2, y - drop, rx, ry * 0.98); for (const [x, y, rx, ry, up] of clumps) if (up) for (const [a, b, k] of [[-0.42, -0.34, 0.4], [0, -0.56, 0.5], [0.36, -0.42, 0.32]]) oval(c, light, x - 2 + rx * a, y + ry * b - drop * 0.35, rx * k, ry * k * 0.82); });
}
// Bare branches that keep splitting, the same ones every time. bend: how crooked they are
function limb(c, rnd, color, x, y, a, long, w, depth, bend = 0.5) {
  const tx = x + Math.cos(a) * long, ty = y + Math.sin(a) * long, k = (rnd() - 0.5) * bend * long * 0.7;
  c.strokeStyle = color; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + tx) / 2 - Math.sin(a) * k, (y + ty) / 2 + Math.cos(a) * k, tx, ty); c.stroke();
  if (depth) for (const side of [-1, 1]) limb(c, rnd, color, tx, ty, a + side * (0.3 + rnd() * bend * 0.8), long * (0.62 + rnd() * 0.18), w * 0.62, depth - 1, bend);
}
const COTTON = { dark: '#7f6b57', bark: '#a8937b', light: '#c9b79d', groove: '#6b5947' }, OAK = { dark: '#3d2a1f', bark: '#5d4535', light: '#7b5f49', groove: '#2e1f16' };
const poplar = c => {
  fill(c, COTTON.bark, 'M-19 3Q-10-6-11-36-14-62-42-104L-35-109Q-12-80-3-62L-4-124H6L7-66Q18-88 34-112L41-107Q18-70 13-40 11-8 22 3 2 8-19 3z');
  fill(c, COTTON.dark, 'M2 5Q8-30 7-66 18-88 34-112L41-107Q18-70 13-40 11-8 22 3 14 6 2 5z');
  fill(c, COTTON.light, 'M-19 3Q-10-6-11-36-14-62-42-104L-39-106Q-12-70-6-46-5-14-10 4z');
  line(c, COTTON.groove, 2, 'M-3-4q3-16 0-30M4-22q2-12-1-24M-9-2q3-6 3-14M11-2q-3-9-2-18');
};
const TALL = [[-60, -96, 21, 14], [62, -98, 22, 15], [-44, -122, 31, 22, 1], [44, -126, 31, 22, 1], [4, -118, 32, 18], [-22, -146, 31, 22], [26, -150, 30, 21, 1], [-1, -166, 30, 20, 1]];
// three-cornered leaves around the edge, which is what gives a cottonwood away
const leaves = (c, colors, spots) => spots.forEach(([x, y, a], i) => { c.save(); c.translate(x, y); c.rotate(a); fill(c, colors[i % colors.length], 'M0-7Q8-3 7 3 3 6 0 5-3 6-7 3-8-3 0-7z'); c.restore(); });
const EDGE = [[-80, -92, 0.6], [-72, -112, -0.4], [-56, -146, 0.4], [-28, -172, -0.3], [24, -178, 0.5], [54, -158, 0.2], [78, -120, -0.5], [84, -94, 0.4], [-40, -88, 0.8], [40, -94, -0.6], [2, -98, 0.2]];
const fluff = (c, spots) => { for (const [x, y, r] of spots) { oval(c, '#fffdf4', x, y, r, r * 0.85); oval(c, '#fffdf4', x + r * 0.8, y + r * 0.3, r * 0.65, r * 0.6); } };
// short, thick and crooked, wider than it is tall
const gnarled = c => {
  fill(c, OAK.bark, 'M-27 4Q-14-4-15-26-18-40-46-48-66-54-82-66L-78-73Q-54-60-34-59-16-58-9-50-12-72-22-88L-13-92Q0-74 4-54 16-66 38-68 60-72 74-84L80-78Q64-60 42-56 20-50 17-30 15-6 30 4 2 10-27 4z');
  fill(c, OAK.dark, 'M5 7Q10-26 4-54 16-66 38-68 60-72 74-84L80-78Q64-60 42-56 20-50 17-30 15-6 30 4 18 7 5 7z');
  fill(c, OAK.light, 'M-27 4Q-14-4-15-26-18-40-46-48L-44-51Q-14-44-8-26-7-6-15 6z');
  line(c, OAK.groove, 2.4, 'M-2-2q3-14 0-26M7-10q1-10-2-20M-10 0q3-6 2-12M16 0q-4-6-4-14'); oval(c, OAK.groove, 0, -40, 4, 5.5, 0.2);
};
const BROAD = [[-84, -72, 25, 17], [84, -78, 25, 17], [-58, -92, 33, 22, 1], [58, -96, 33, 22, 1], [-2, -88, 38, 18], [-28, -112, 35, 23, 1], [30, -114, 34, 23], [2, -124, 32, 20, 1]];
const GREEN = { cotton: ['#5d8a2c', '#86b33f', '#b0d162'], oak: ['#2c4a28', '#456a35', '#648947'], gold: ['#b36c10', '#e8a81c', '#fbd84c'], rust: ['#6b3418', '#9a5226', '#c67a3a'] };
const acorn = (c, x, y, s = 1) => { oval(c, '#c79a52', x, y + 3 * s, 3.6 * s, 5 * s); oval(c, '#7a5630', x, y - 0.5 * s, 5 * s, 3.8 * s); };
const cotton = { trunk: poplar, box: [96, 106, 202, 14], pivot: [0, -100], tall: 186, half: 84, high: 118 }, oak = { trunk: gnarled, box: [126, 134, 156, 14], pivot: [0, -64], tall: 144, half: 108, high: 86 };
const wide = c => shadow(c, 46, 12), broad = c => shadow(c, 62, 14);
const LEAVES = { cotton: ['#86b33f', '#5d8a2c', '#b0d162'], fluff: ['#86b33f', '#fffdf4', '#fffdf4'], gold: ['#e8a81c', '#b36c10', '#fbd84c'], oak: ['#456a35', '#2c4a28', '#648947'], rust: ['#9a5226', '#6b3418', '#c67a3a'], pale: [COTTON.bark, COTTON.dark], dark: [OAK.bark, OAK.light] };
export const TREES = {
  cottonwood: { ...cotton, ground: wide, bits: LEAVES.cotton, load: 'branch', crown(c) { crown(c, TALL, GREEN.cotton); leaves(c, LEAVES.cotton, EDGE); } },
  // in early summer they let go of their cotton
  cottonInWind: { ...cotton, bits: LEAVES.fluff, load: 'branch', ground(c) { wide(c); fluff(c, [[-10, 6, 3], [24, 8, 3.6], [48, 3, 2.8]]); }, crown(c) { crown(c, TALL, GREEN.cotton); leaves(c, LEAVES.cotton, EDGE); fluff(c, [[-50, -118, 4], [-20, -150, 4.5], [30, -136, 4], [52, -112, 4], [6, -122, 4], [-34, -96, 3.4], [16, -170, 3.6], [68, -140, 3], [92, -124, 3.4], [98, -96, 2.6], [84, -62, 3.2]]); } },
  cottonAutumn: { ...cotton, bits: LEAVES.gold, load: 'branchGold', ground(c) { wide(c); leaves(c, LEAVES.gold, [[-30, 2, 1.4], [28, 6, 2], [46, -2, 0.9]]); }, crown(c) { crown(c, TALL, GREEN.gold); leaves(c, LEAVES.gold, EDGE); } },
  cottonYoung: { box: [50, 56, 126, 10], pivot: [0, -62], tall: 120, half: 46, high: 84, bits: LEAVES.cotton, load: 'branch', ground: c => shadow(c, 24, 7), trunk(c) { fill(c, COTTON.bark, 'M-6 2Q-3-30-4-72H4Q4-30 8 2z'); fill(c, COTTON.dark, 'M1 3Q3-30 1-72H4Q4-30 8 2z'); line(c, COTTON.bark, 4, 'M0-40Q-10-52-18-62M1-46Q10-58 18-70'); }, crown(c) { crown(c, [[-20, -70, 17, 13], [20, -78, 17, 13, 1], [-6, -90, 20, 16, 1], [6, -106, 14, 13, 1]], GREEN.cotton, 6); leaves(c, ['#86b33f', '#5d8a2c'], [[-37, -66, 0.5], [-22, -98, -0.4], [22, -110, 0.4], [38, -74, -0.3]]); } },
  cottonBare: { ...cotton, tall: 194, bits: LEAVES.pale, load: 'branchPale', ground: wide, trunk(c) { poplar(c); const r = dice(21); for (const [x, y, a, l, w] of [[-38, -106, -2.15, 26, 7], [1, -122, -1.6, 28, 8], [37, -109, -0.95, 26, 7]]) limb(c, r, COTTON.bark, x, y, a, l, w, 3, 0.55); limb(c, r, COTTON.dark, 11, -52, -0.35, 26, 5, 2, 0.5); } },
  oak: { ...oak, bits: LEAVES.oak, load: 'branchOak', ground: broad, crown(c) { crown(c, BROAD, GREEN.oak); for (const [x, y] of [[-70, -68], [-30, -82], [34, -84], [74, -74], [6, -76]]) acorn(c, x, y); } },
  oakAutumn: { ...oak, bits: LEAVES.rust, load: 'branchRust', ground(c) { broad(c); for (const [x, y] of [[-34, 6], [38, 5], [50, -1]]) acorn(c, x, y - 4); }, crown: c => crown(c, BROAD, GREEN.rust) },
  // the wind never stops on the plains, and it grew that way
  oakLeaning: { box: [60, 136, 126, 12], pivot: [52, -66], tall: 120, half: 92, high: 76, bits: LEAVES.oak, load: 'branchOak', ground: c => shadow(c, 52, 13, 14),
    trunk(c) { fill(c, OAK.bark, 'M-24 4Q-10-6-6-28 2-48 28-62L50-86 58-80 44-56Q74-58 92-68L95-61Q70-44 38-42 20-32 16-14 16-2 26 4 2 9-24 4z'); fill(c, OAK.dark, 'M4 7Q6-22 24-42 40-52 58-80L44-56Q74-58 92-68L95-61Q70-44 38-42 20-32 16-14 16-2 26 4 16 7 4 7z'); line(c, OAK.groove, 2.4, 'M-6-2q4-14 10-24M8-6q1-8 5-16'); },
    crown(c) { crown(c, [[106, -72, 22, 14], [26, -84, 24, 17, 1], [84, -88, 30, 19, 1], [52, -98, 34, 21, 1]], GREEN.oak); } },
  oakBare: { ...oak, tall: 154, bits: LEAVES.dark, load: 'branchBare', ground: broad, trunk(c) { gnarled(c); const r = dice(5); for (const [x, y, a, l, w] of [[-79, -69, -2.6, 18, 6], [-46, -57, -1.9, 22, 6], [-17, -88, -1.9, 26, 8], [77, -80, -0.5, 18, 6], [42, -64, -1.2, 24, 6], [10, -58, -1.25, 30, 6]]) limb(c, r, OAK.bark, x, y, a, l, w, 3, 0.95); } },
};
