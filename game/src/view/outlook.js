// Marks on the ground for the beast in hand: where it does best, how far it reaches, and the lines it can charge along.
// It shows what it is told. rules/reach.js says what that is.
import { CORNERS, ACROSS } from './layout.js';
import { trace } from './scenery.js';

const INK = '#2a150b', PAPER = '#fffaf0', GOOD = '#127a72';

export function createOutlook(world) {
  const { map, layout } = world;

  // The border runs along every edge between a hex inside and one outside.
  function border(ctx, hexes, k) {
    const inside = new Set(hexes);
    ctx.beginPath();
    for (const p of inside) {
      const { x, y } = layout.spot(p);
      CORNERS.forEach(([cx, cy], i) => {
        if (inside.has(map.next[p][ACROSS[i]])) return;
        const [nx, ny] = CORNERS[(i + 1) % 6];
        ctx.moveTo(x + cx, y + cy); ctx.lineTo(x + nx, y + ny);
      });
    }
    ctx.lineCap = 'round';
    ctx.strokeStyle = INK; ctx.lineWidth = 11 * k; ctx.stroke();
    ctx.strokeStyle = PAPER; ctx.lineWidth = 6 * k; ctx.stroke();
  }
  // A place where it does well: a smaller hex inside the hex.
  function good(ctx, p, k) {
    trace(ctx, layout.spot(p), 0.72);
    ctx.fillStyle = '#17a2963d'; ctx.fill();
    ctx.strokeStyle = GOOD; ctx.lineWidth = 5 * k; ctx.setLineDash([15, 9]); ctx.stroke(); ctx.setLineDash([]);
  }
  // A line it can charge along. It stops short of whoever stands at the end.
  function line(ctx, from, hexes, k) {
    const end = hexes.at(-1), a = layout.spot(from), b = layout.spot(end), long = Math.hypot(b.x - a.x, b.y - a.y), ux = (b.x - a.x) / long, uy = (b.y - a.y) / long;
    const short = [...world.actors.values()].some(x => x.hex === end) ? 44 : 0, h = 17 * k;
    const tip = { x: b.x - ux * short, y: b.y - uy * short }, neck = { x: tip.x - ux * h, y: tip.y - uy * h };
    ctx.save(); ctx.globalAlpha = 0.42; ctx.strokeStyle = ctx.fillStyle = INK; ctx.lineWidth = 6 * k; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(neck.x, neck.y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y); ctx.lineTo(neck.x - uy * h * 0.8, neck.y + ux * h * 0.8); ctx.lineTo(neck.x + uy * h * 0.8, neck.y - ux * h * 0.8); ctx.fill();
    ctx.restore();
  }

  return {
    // o: { from, range, lines, spots }. from: the hex it is on, undefined before it is on the map
    draw(ctx, o, k) {
      o.spots.forEach(p => good(ctx, p, k));
      if (o.range.length) border(ctx, o.range, k);
      o.lines.forEach(l => line(ctx, o.from, l, k));
    },
  };
}
