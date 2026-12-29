import { TUNE } from '../tuning.js';

// Hovers just off the ground, close enough to every foe to snatch at it and no closer.
// The snatch itself isn't here: it follows whoever drew blood, so it happens in the round, outside this beast's own beat.
export function scavenger(u, R) {
  const far = p => R.foes(u).reduce((n, f) => n + Math.max(0, R.map.dist(p, f.pos) - TUNE.scraps), 0);
  R.walk(u, 3, p => far(p) * 10 - Math.min(R.gap(u, p), TUNE.scraps), 'fly', true);
}
