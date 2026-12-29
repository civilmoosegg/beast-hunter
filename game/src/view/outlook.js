// Marks on the ground for the beast in hand: where it does best, how far it reaches, and the lines it can charge along.
// It shows what it is told. rules/reach.js says what that is.
import { blob, wide } from './soft.js';

const INK = '#2a150b', PAPER = '#fffaf0', GOOD = '#127a72';

export function createOutlook(world) {
  const { layout } = world;

  // A shape is the same for many frames, so it is only worked out when what it shows changes.
  const memo = make => { let is, shape; return x => { const now = JSON.stringify(x); if (now !== is) { is = now; shape = make(x); } return shape; }; };
  const reached = memo(([rings, bars]) => blob([...rings.map(r => ({ a: layout.spot(r.at), r: wide(r.n) })), ...bars.map(l => ({ a: layout.spot(l[0]), b: layout.spot(l.at(-1)), r: 43 }))]));
  const suited = memo(spots => blob(spots.map(p => ({ a: layout.spot(p), r: 47 })), 24));

  function border(ctx, o, k) {
    const shape = reached([o.rings, o.bars]);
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
  // A line it can charge along. It stops short of whoever stands at the end.
  function line(ctx, from, hexes, k) {
    const foot = p => { const { x, y } = layout.spot(p); return { x, y: y + 10 }; }, end = hexes.at(-1), a = foot(from), b = foot(end), long = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / long, uy = (b.y - a.y) / long;
    const short = [...world.actors.values()].some(x => x.hex === end) ? 44 : 0, h = 17 * k;
    const tip = { x: b.x - ux * short, y: b.y - uy * short }, neck = { x: tip.x - ux * h, y: tip.y - uy * h };
    ctx.save(); ctx.globalAlpha = 0.42; ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 6 * k; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(neck.x, neck.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(neck.x - uy * h * 0.8, neck.y + ux * h * 0.8); ctx.lineTo(neck.x + uy * h * 0.8, neck.y - ux * h * 0.8); ctx.fill();
    ctx.restore();
  }

  return {
    // o: { from, rings, bars, lines, spots }. from: the hex it is on, undefined before it is on the map
    draw(ctx, o, k) {
      if (o.spots.length) good(ctx, o.spots, k);
      if (o.rings.length || o.bars.length) border(ctx, o, k);
      o.lines.forEach(l => line(ctx, o.from, l, k));
    },
  };
}
