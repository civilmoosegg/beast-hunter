import { TUNE } from '../tuning.js';

// Lives in the burrows, and all of them are its own. Whoever stands next to one gets bitten: it comes out right there.
// While nobody does, it works itself up, and the next bite spends that. Something standing on a burrow plugs it.
// A taunt draws it out of its burrow.
export function territorial(u, R) {
  const { s, map } = R, worked = s.worked[u.key] || 0, home = map.burrows.includes(u.pos), foes = R.foes(u);
  const near = p => foes.filter(f => map.dist(p, f.pos) === 1);
  const bite = (t, o) => { s.worked[u.key] = 0; R.strike(u, t, TUNE.bite + worked, 'nip', { hits: 2 }, { worked: 0, ...o }); };

  const lure = u.taunted && R.prey(u);
  if (near(u.pos).length) return bite(near(u.pos).find(f => f === lure) ?? near(u.pos)[0]);
  if (lure) return R.walk(u, 2, p => map.dist(p, lure.pos));
  if (!home) return R.walk(u, 2, p => Math.min(...map.burrows.filter(b => b === p || R.free(b)).map(b => map.dist(p, b))));
  const out = map.burrows.filter(b => R.free(b) && near(b).length).sort((a, b) => map.dist(u.pos, a) - map.dist(u.pos, b))[0];
  if (out !== undefined) { const from = u.pos; u.pos = out; return bite(near(out)[0], { from, out }); }
  s.worked[u.key] = Math.min(TUNE.worked, worked + 1);
  R.log(u, 'chatter', { worked: s.worked[u.key] });
}
