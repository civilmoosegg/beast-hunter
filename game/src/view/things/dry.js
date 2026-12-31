// What lies on bare stone: a dry log and a pile of broken rock, with the middle of their foot at 0,0. As in things/stones.js
import { fill, line, oval, shadow, within } from './brush.js';

const WOOD = { dark: '#5f4530', bark: '#8b6a4a', light: '#b28f66', pale: '#d8bc8c', ring: '#a67c4e' };
const TRUNK = 'M-60-6Q-62-34-44-38Q0-46 58-36Q70-32 68-14Q66 4 52 6Q0 10-46 6Q-58 4-60-6Z';
const chunk = (c, [dark, mid, light], x, y, w, h, lean = 0) => {
  c.save(); c.translate(x, y); c.rotate(lean);
  fill(c, dark, new Path2D(`M${-w} 0L${-w * 0.86} ${-h * 0.62}L${-w * 0.3} ${-h}L${w * 0.45} ${-h * 0.9}L${w} ${-h * 0.4}L${w * 0.9} 0Z`));
  fill(c, mid, new Path2D(`M${-w} 0L${-w * 0.86} ${-h * 0.62}L${-w * 0.3} ${-h}L${w * 0.45} ${-h * 0.9}L${w * 0.2} ${-h * 0.5}L${w * 0.32} 0Z`));
  fill(c, light, new Path2D(`M${-w * 0.86} ${-h * 0.62}L${-w * 0.3} ${-h}L${w * 0.45} ${-h * 0.9}L${w * 0.2} ${-h * 0.5}L${-w * 0.5} ${-h * 0.44}Z`)); c.restore();
};
const pile = tones => ({
  box: [66, 70, 74, 14], tall: 64, ground: c => shadow(c, 58, 14), body(c) {
    for (const [x, y, w, h, lean] of [[-14, -24, 24, 28, -0.1], [22, -20, 22, 24, 0.14], [2, -38, 18, 22, 0.05], [-38, 0, 22, 26, -0.05], [40, 1, 20, 22, 0.08], [2, 5, 28, 30, 0]]) chunk(c, tones, x, y, w, h, lean);
    for (const [x, y] of [[-60, 5], [62, 6], [-20, 9]]) oval(c, tones[1], x, y, 5, 3.4);
  },
});
export const LOGS = [
  { box: [82, 88, 78, 16], tall: 50, ground: c => shadow(c, 74, 15), body(c) {
    line(c, WOOD.dark, 11, 'M18-36Q26-52 40-62M-18-38Q-26-54-22-66'); line(c, WOOD.bark, 6, 'M17-38Q25-53 39-63M-19-40Q-27-54-23-66'); line(c, WOOD.bark, 4, 'M29-54Q38-54 46-50');
    fill(c, WOOD.dark, TRUNK);
    within(c, TRUNK, () => { fill(c, WOOD.bark, 'M-70-60H80V-10Q10 0-70-8Z'); fill(c, WOOD.light, 'M-70-60H80V-28Q10-36-70-26Z'); line(c, WOOD.dark, 2.4, 'M-20-28Q8-32 36-27M-34-14Q0-18 22-13M10-4Q34-6 54-8M34-18Q46-20 60-18'); });
    oval(c, WOOD.dark, -52, -16, 16, 23); oval(c, WOOD.pale, -53, -16, 12.5, 19);
    c.lineWidth = 2; c.strokeStyle = WOOD.ring; for (const k of [0.72, 0.42, 0.14]) { c.beginPath(); c.ellipse(-53, -16, 12.5 * k, 19 * k, 0, 0, 7); c.stroke(); }
  } },
];
export const PILES = [pile(['#6d655c', '#958b7e', '#b9ae9e']), pile(['#80503f', '#ab7159', '#cf9a7d'])];
