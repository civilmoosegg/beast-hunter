// The ways a beast can charge, as a wide arrow on the ground: one ">" for each place along them, pointing where it goes.
// They are solid where it can hit somebody, and faint where it can't, like right beside it, because a charge needs a run-up.
import { mix, clamp } from '../core/math.js';
import { SLANT } from './layout.js';

const LOW = 10, FAINT = 0.26;      // how far below the middle of a place its beast stands, and how much is seen of the places it can't hit
// a ">" as seen from above, pointing right: [along, across]
const SHAPE = [[30, 0], [4, 36], [-18, 36], [8, 0], [-18, -36], [4, -36]];

// Remembers what it has drawn, so a way that changes fades from the old one into the new one.
export function createLanes(layout, { fill, edge, rim = 7, calm = () => false }) {
  const marks = new Map(); let last = 0;
  const angle = (from, to) => { const a = layout.spot(from), b = layout.spot(to); return Math.atan2((b.y - a.y) / SLANT, b.x - a.x); };
  function trace(ctx, { x, y, cos, sin }, k) { SHAPE.forEach(([u, v], i) => ctx[i ? 'lineTo' : 'moveTo'](x + (u * cos - v * sin) * k, y + LOW + (u * sin + v * cos) * SLANT * k)); ctx.closePath(); }

  // list: each way as { from, path, clear }. clear: how many places of the path it can't hit anybody on
  return (ctx, list, now) => {
    const dt = Math.min(80, now - last), goal = new Map(); last = now;
    for (const { from, path, clear } of list) {
      const way = angle(from, path[0]);
      path.forEach((p, i) => { const id = p + ' ' + way.toFixed(2), on = i < clear ? FAINT : 1; if (!((goal.get(id)?.on ?? 0) >= on)) goal.set(id, { on, i, way, p }); });
    }
    for (const [id, g] of goal) { const m = marks.get(id) ?? { ...layout.spot(g.p), cos: Math.cos(g.way), sin: Math.sin(g.way), on: 0 }; m.i = g.i; marks.set(id, m); }
    for (const [id, m] of marks) { m.on = mix(m.on, goal.get(id)?.on ?? 0, 1 - Math.exp(-dt / 110)); if (m.on < 0.02 && !goal.has(id)) marks.delete(id); }
    ctx.save(); ctx.lineJoin = 'round';
    // the faint ones go below. Each one is cut out from whatever it crosses, so two ways never melt into a star
    for (const m of [...marks.values()].sort((a, b) => a.on - b.on)) {
      // a glint runs along it, the way the charge would go
      const glint = calm() ? 0 : Math.max(0, Math.cos(now / 210 - m.i * 1.05)) ** 3, sure = clamp((m.on - FAINT) / (1 - FAINT));
      ctx.beginPath(); trace(ctx, m, 1 + 0.08 * glint);
      if (sure) { ctx.globalAlpha = sure; ctx.strokeStyle = edge; ctx.lineWidth = rim; ctx.stroke(); }
      ctx.globalAlpha = m.on; ctx.fillStyle = fill; ctx.fill();
    }
    ctx.restore();
  };
}
