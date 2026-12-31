// The picture behind a herd before it is fought: the ground it is fought on, with what stands there and nothing else, see lands.js.
import { dice } from '../core/math.js';
import { stamp } from './stamp.js';
import { LANDS, looksOf } from './lands.js';
import { GRASS } from './things/meadow.js';
import { BRAMBLES } from './things/brambles.js';

const HIGH = 92, PATCH = [70, 70, 98, 36];      // the height it is drawn at, whatever the picture's is
const GRASSES = [GRASS.tall(14), GRASS.sweet(5), GRASS.tall(3)];

// area: where it is fought. Without one nothing is drawn. seed: the same fight has the same picture
export function backdrop(canvas, area, seed = 1) {
  const land = LANDS[area]; if (!land) return;
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const g = canvas.getContext('2d'), k = h / HIGH, wide = w / k, rnd = dice(seed), pick = list => list[Math.floor(rnd() * list.length)];
  g.scale(dpr * k, dpr * k);
  const sky = g.createLinearGradient(0, 0, 0, HIGH), [top, bottom] = land.ground;
  sky.addColorStop(0.36, top); sky.addColorStop(0.38, bottom); g.fillStyle = sky; g.fillRect(0, 0, wide, HIGH);
  // the far ones first
  const count = Math.max(6, Math.round(wide / 42)), all = [];
  for (let i = 0; i < count; i++) {
    const [what, size] = land.things[i % land.things.length];
    all.push({ what, size: size * (0.85 + rnd() * 0.3), x: (i + 0.2 + rnd() * 0.6) * wide / count, y: 36 + rnd() * 50 });
  }
  for (const o of all.sort((a, b) => a.y - b.y)) {
    g.save(); g.translate(o.x, o.y); g.scale(o.size, o.size);
    if (o.what === 'grass') stamp(g, pick(GRASSES), PATCH);
    else if (o.what === 'bramble') stamp(g, BRAMBLES[0].draw, BRAMBLES[0].box);
    else if (o.what === 'burrow') { const look = pick(looksOf('burrow', area)); stamp(g, look.body, look.box); }
    else {
      const look = pick(looksOf(o.what, area));
      look.ground(g);
      for (const part of o.what === 'boulder' ? [look.body] : [look.trunk, look.crown]) if (part) stamp(g, part, look.box);
    }
    g.restore();
  }
}
