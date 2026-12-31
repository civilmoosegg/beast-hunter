// Marks on the ground for the beast in hand: where it does best and how far it reaches. The lines it can charge along are in lanes.js.
// It shows what it is told. rules/reach.js says what that is.
import { blob, wide, shade } from './soft.js';

const PAPER = '#fffaf0', GOOD = '#127a72';

export function createOutlook(world) {
  const { layout } = world;

  // A shape is the same for many frames, so it is only worked out when what it shows changes.
  const memo = make => { let is, shape; return x => { const now = JSON.stringify(x); if (now !== is) { is = now; shape = make(x); } return shape; }; };
  const reached = memo(rings => blob(rings.map(r => ({ a: layout.spot(r.at), r: wide(r.n) }))));
  const suited = memo(spots => blob(spots.map(p => ({ a: layout.spot(p), r: 47 })), 24));

  function border(ctx, o, k) {
    const shape = reached(o.rings);
    ctx.save(); ctx.lineJoin = 'round'; ctx.fillStyle = '#fffaf02e'; ctx.fill(shape);
    shade(ctx); ctx.strokeStyle = PAPER; ctx.lineWidth = 7 * k; ctx.stroke(shape); ctx.restore();
  }
  // The places where it does well.
  function good(ctx, spots, k) {
    const shape = suited(spots);
    ctx.fillStyle = '#17a29638'; ctx.fill(shape);
    ctx.strokeStyle = GOOD; ctx.lineWidth = 5 * k; ctx.setLineDash([15, 10]); ctx.stroke(shape); ctx.setLineDash([]);
  }
  return {
    // o: { rings, spots }
    draw(ctx, o, k) {
      if (o.spots.length) good(ctx, o.spots, k);
      if (o.rings.length) border(ctx, o, k);
    },
  };
}
