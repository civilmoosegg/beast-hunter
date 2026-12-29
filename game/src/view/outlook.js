// Marks on the ground for the beast in hand: where it does best, how far it reaches, and the lines it can charge along.
// It shows what it is told. rules/reach.js says what that is.
import { blob, wide } from './soft.js';
import { createLanes } from './lanes.js';

const INK = '#2a150b', PAPER = '#fffaf0', GOOD = '#127a72';

export function createOutlook(world) {
  const { layout } = world, lanes = createLanes(layout, { fill: PAPER, edge: INK, rim: 10, calm: () => world.settings.calm?.() });

  // A shape is the same for many frames, so it is only worked out when what it shows changes.
  const memo = make => { let is, shape; return x => { const now = JSON.stringify(x); if (now !== is) { is = now; shape = make(x); } return shape; }; };
  const reached = memo(rings => blob(rings.map(r => ({ a: layout.spot(r.at), r: wide(r.n) }))));
  const suited = memo(spots => blob(spots.map(p => ({ a: layout.spot(p), r: 47 })), 24));

  function border(ctx, o, k) {
    const shape = reached(o.rings);
    ctx.lineJoin = 'round'; ctx.fillStyle = '#fffaf02e'; ctx.fill(shape);
    ctx.strokeStyle = INK; ctx.lineWidth = 11 * k; ctx.stroke(shape);
    ctx.strokeStyle = PAPER; ctx.lineWidth = 6 * k; ctx.stroke(shape);
  }
  // The places where it does well.
  function good(ctx, spots, k) {
    const shape = suited(spots);
    ctx.fillStyle = '#17a29638'; ctx.fill(shape);
    ctx.strokeStyle = GOOD; ctx.lineWidth = 5 * k; ctx.setLineDash([15, 10]); ctx.stroke(shape); ctx.setLineDash([]);
  }
  return {
    // o: { from, rings, bars, lines, spots }. from: the hex it is on, undefined before it is on the map
    draw(ctx, o, k) {
      if (o.spots.length) good(ctx, o.spots, k);
      if (o.rings.length) border(ctx, o, k);
      lanes(ctx, o.lines.map((path, i) => ({ from: o.from, path, clear: path.length - o.bars[i].length })), performance.now());
    },
  };
}
