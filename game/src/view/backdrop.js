// The picture behind a herd before it is fought. It tells only which species are in it, never what anybody is like:
// prairie dogs have burrows and trees behind them, bison grass and stones, vultures bare trees and rocks.
import { dice } from '../core/math.js';
import { KINDS } from '../rules/index.js';
import { stamp } from './stamp.js';
import { LOOKS } from './things/index.js';
import { TREES } from './things/trees.js';
import { GRASS } from './things/meadow.js';

const HIGH = 92, PATCH = [70, 70, 98, 36];      // the height it is drawn at, whatever the picture's is
const GRASSES = [GRASS.tall(14), GRASS.sweet(5), GRASS.tall(3)], BARE = [TREES.cottonBare, TREES.oakBare];
// ground: from the top down    things: what stands on it, each as [what, how big]
const LANDS = {
  dog: { ground: ['#f7dc94', '#d9a94a'], things: [['burrow', 0.46], ['tree', 0.3], ['burrow', 0.36], ['burrow', 0.42]] },
  bison: { ground: ['#ffe08a', '#e3a93a'], things: [['grass', 0.5], ['boulder', 0.3], ['grass', 0.42], ['grass', 0.55]] },
  vulture: { ground: ['#e9cf9c', '#b39572'], things: [['bare', 0.32], ['boulder', 0.36], ['boulder', 0.26]] },
};

// kinds: who is in it, by kind. seed: the same herd has the same picture
export function backdrop(canvas, kinds, seed = 1) {
  const dpr = Math.min(2, globalThis.devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  canvas.width = w * dpr; canvas.height = h * dpr;
  const g = canvas.getContext('2d'), k = h / HIGH, wide = w / k, rnd = dice(seed), pick = list => list[Math.floor(rnd() * list.length)];
  g.scale(dpr * k, dpr * k);
  const species = [...new Set(kinds.map(kind => KINDS[kind].species))], lands = species.map(s => LANDS[s]).filter(Boolean);
  if (!lands.length) return;
  const sky = g.createLinearGradient(0, 0, 0, HIGH), [top, bottom] = lands[0].ground;
  sky.addColorStop(0.36, top); sky.addColorStop(0.38, bottom); g.fillStyle = sky; g.fillRect(0, 0, wide, HIGH);
  // as much of each species' land as of the others, and the far ones first
  const count = Math.max(6, Math.round(wide / 42)), all = [];
  for (let i = 0; i < count; i++) {
    const land = lands[i % lands.length], [what, size] = land.things[Math.floor(i / lands.length) % land.things.length];
    all.push({ what, size: size * (0.85 + rnd() * 0.3), x: (i + 0.2 + rnd() * 0.6) * wide / count, y: 36 + rnd() * 50 });
  }
  for (const o of all.sort((a, b) => a.y - b.y)) {
    g.save(); g.translate(o.x, o.y); g.scale(o.size, o.size);
    if (o.what === 'grass') stamp(g, pick(GRASSES), PATCH);
    else if (o.what === 'burrow') { const look = pick(LOOKS.burrow); stamp(g, look.body, look.box); }
    else {
      const look = pick(o.what === 'bare' ? BARE : LOOKS[o.what]);
      look.ground(g);
      for (const part of o.what === 'boulder' ? [look.body] : [look.trunk, look.crown]) if (part) stamp(g, part, look.box);
    }
    g.restore();
  }
}
