// The wild area: many beasts that look alike, in hidden groups, each with its own habits. The same rules as a fight, see table() in round.js,
// but nobody wins or loses, there is nobody of the player's in it, and it never stops. It is played one beat at a time.
import { TUNE } from './tuning.js';
import { KINDS } from './kinds.js';
import { mapOf } from './map.js';
import { table } from './round.js';

export const WILDS = {
  species: 2, each: 10,           // how many species at a time, and beasts of each
  groups: 4,                      // friends are the ones in the same group. Nothing says who is with whom
  awake: 0.4,                     // the share of them that is up to something, in turns. The rest graze, so it isn't a battle
  near: 6,                        // and these many around the one the player observes always are, like the one itself
  graze: 0.22,                    // how often one that grazes takes a step
  nerve: 2, flee: 3, spare: 4,    // hurt this many times it has had enough: it runs this far, and is left alone for this many beats
  nap: 3,                         // beats that a tazed one stays out
  recharge: 16,                   // beats until the ship can do it again
  away: 8,                        // beats before those that ran away come back
  tokens: 3, right: 2,            // how many the player bets, and how many have to be right
  squad: TUNE.bring,              // kinds it takes to break a herd
};

const shuffle = (list, rand) => { list = [...list]; return Array.from({ length: list.length }, () => list.splice(Math.floor(rand() * list.length), 1)[0]); };
const ALL = [...new Set(Object.values(KINDS).map(k => k.species))].sort((a, b) => order(a) - order(b));
function order(species) { return Object.values(KINDS).findIndex(k => k.species === species); }
export const kindsOf = species => Object.keys(KINDS).filter(k => KINDS[k].species === species);

// The species that live there now: the first ones that still have something to catch. Once there is nothing left, any of them.
export function species(caught) {
  const open = ALL.filter(s => kindsOf(s).some(k => !caught.includes(k)));
  return [...open, ...ALL.filter(s => !open.includes(s))].slice(0, WILDS.species);
}
// Who has to come so the field is as it should be: [{ kind, side }]. have: who is there, or on their way back, as [{ kind, side }]
export function missing(caught, have, rand) {
  const out = [], size = Array.from({ length: WILDS.groups }, (_, side) => have.filter(h => h.side === side).length);
  for (const s of species(caught)) {
    const kinds = kindsOf(s), base = Math.floor(WILDS.each / kinds.length);
    // three or four of each. The spare one goes to a kind that already has it, or to whoever is least known
    const count = k => have.filter(h => h.kind === k).length, spare = kinds.find(k => count(k) > base) ?? shuffle(kinds.filter(k => !caught.includes(k)), rand)[0] ?? kinds[0];
    for (const k of kinds) for (let n = count(k); n < base + (k === spare ? WILDS.each - base * kinds.length : 0); n++) {
      // to the smallest group, and better if it has none of that kind
      const same = side => [...have, ...out].filter(h => h.side === side && h.kind === k).length, side = size.map((_, i) => i).sort((a, b) => same(a) - same(b) || size[a] - size[b])[0];
      size[side]++; out.push({ kind: k, side });
    }
  }
  return out;
}

// herd: [{ key, kind, side }]. rand: chance comes from outside, so the same one always gives the same field
export function createField(herd, { area = 'wilds', rand }) {
  const map = mapOf(area), { dist, next } = map, zeros = () => Array(WILDS.groups).fill(0), cells = [...Array(map.cells).keys()];
  const s = { area, open: true, pool: zeros().map(() => TUNE.start[0]), breaks: zeros(), roar: zeros(), worked: {}, raging: {}, names: {}, known: {}, span: {}, solids: [...map.solids] };
  let here = [], t = null, beat = 0, up = new Set(), close = new Set(), out = new Map(), ready = 0;
  const nerve = new Map(), spared = new Map();      // times each one has been hurt, and until when those that ran away are left alone
  const any = list => list[Math.floor(rand() * list.length)], open = p => p >= 0 && !map.solid(p) && !map.burrows.includes(p) && !here.some(h => h.pos === p);
  const alone = p => Math.min(9, ...here.map(h => dist(h.pos, p)));

  // each group starts in its own part of the field, near enough to the others to meet them
  const home = side => { const c = side % 2 ? map.cols * 0.72 : map.cols * 0.28, r = side > 1 ? map.rows * 0.72 : map.rows * 0.28; return Math.floor(r) * map.cols + Math.floor(c); };
  for (const h of herd) {
    const free = cells.filter(open), roomy = free.filter(p => alone(p) >= 2 && dist(p, home(h.side)) <= 4), room = roomy.length ? roomy : free.filter(p => alone(p) >= 2);
    here.push({ ...h, pos: any(room.length ? room : free) });
  }
  const sync = () => { for (const h of here) h.pos = t.R.get(h.key).pos; };

  function begin() {
    const were = t && new Map(t.units.map(u => [u.key, u.air]));
    t = table(s, here);
    up = new Set(here.filter(() => rand() < WILDS.awake).map(h => h.key));
    for (const u of t.units) {
      u.spared = spared.get(u.key) > beat;
      if (out.get(u.key) > beat) { u.air = false; u.out = u.dazed = true; }            // still out, so still on the ground
      else if (were && u.air && !were.get(u.key)) t.R.log(u, 'up');
    }
  }
  const around = key => { const a = here.find(h => h.key === key); return a ? [...here].sort((x, y) => dist(x.pos, a.pos) - dist(y.pos, a.pos)).slice(0, WILDS.near + 1).map(h => h.key) : []; };
  // one that grazes: now and then a step, the same for every kind
  function graze(u) {
    u.grazed = true;
    if (u.air || KINDS[u.kind].hovers || rand() >= WILDS.graze) return;
    const to = any(next[u.pos].filter(p => t.R.free(p) && !map.burrows.includes(p)));
    if (to !== undefined) { const from = u.pos; u.pos = to; t.R.log(u, 'graze', { from, path: [to] }); }
  }

  // Had enough: it runs away from everybody, whatever it is
  function flee(u) {
    const path = [...t.R.within(u, u.pos, WILDS.flee)].filter(([p]) => p !== u.pos && !map.burrows.includes(p)).map(([p, way]) => ({ way, far: t.R.gap(u, p) })).sort((a, b) => b.far - a.far || a.way.length - b.way.length)[0]?.way;
    nerve.delete(u.key); spared.set(u.key, beat + WILDS.spare); u.spared = true; u.taunted = null; u.dazed = false;
    if (!path) return;
    const from = u.pos; u.pos = path.at(-1); t.R.log(u, 'flee', { from, path });
  }
  // Whoever has been hurt enough is left alone from that moment, and runs off in its next turn. Whoever hurts somebody is fair game again
  const worn = key => nerve.get(key) >= WILDS.nerve;
  function tire(key) { nerve.set(key, (nerve.get(key) || 0) + 1); if (worn(key)) t.R.get(key).spared = true; }
  function mind(e) {
    if (e.dmg) { tire(e.target); if (!worn(e.key)) { spared.delete(e.key); t.R.get(e.key).spared = false; } } else if (e.guard === 'held') tire(e.key);
  }

  const field = {
    s, map,
    get beat() { return beat; },
    get here() { return here; },
    has: key => here.some(h => h.key === key),
    air: key => t ? t.R.get(key).air : !!KINDS[here.find(h => h.key === key).kind].flies,
    // how one stands between beats, as the name of a state in its body language, or null
    stance(key) { const u = t?.R.get(key); return !u || u.air && !u.loaded ? null : u.out || u.dazed ? 'dazed' : u.taunted ? 'provoked' : u.quiet ? 'shaken' : u.grazed && !up.has(key) && !close.has(key) ? 'graze' : null; },
    raging: key => !!s.raging[key],
    // One beat, and what happened in it. watched: whoever the player is looking at, as keys. They and the ones around them are up to something
    step(...watched) {
      if (!t || t.R.beat >= TUNE.beats) begin();
      const { R, events, queue } = t, all = new Set([...up, ...close = new Set(watched.flatMap(around))]);
      let minded = events.length; const catchUp = () => { while (minded < events.length) mind(events[minded++]); };
      for (const u of [...queue]) {
        if (out.get(u.key) > beat) { u.out = true; u.grazed = true; continue; }
        if (u.out) { u.out = u.dazed = false; out.delete(u.key); }
        if (u.spared && spared.get(u.key) <= beat) u.spared = false;
        if (worn(u.key) && !u.air) flee(u);
        else if (all.has(u.key) || u.taunted || u.dazed || u.loaded) t.act(u); else graze(u);
        catchUp();
      }
      R.beat++; beat++;
      if (R.beat >= TUNE.beats) { t.close(); for (let i = 0; i < s.pool.length; i++) R.gain(i, TUNE.breath[0]); }
      catchUp(); sync();
      return events.splice(0).map(e => (e.type === 'walk' ? { ...e, home: map.burrows.includes(e.path.at(-1)) } : e));
    },
    // The ship keeps one still for a while. Returns what happened, or nothing if it isn't ready
    taze(key) {
      if (beat < ready || !field.has(key)) return null;
      if (!t) begin();
      const u = t.R.get(key);
      ready = beat + WILDS.recharge; out.set(key, beat + WILDS.nap + 1); u.out = u.dazed = true; u.taunted = null;
      if (u.air) t.R.settle(u);
      sync();
      return t.events.splice(0);
    },
    get charge() { return Math.min(1, 1 - (ready - beat) / WILDS.recharge); },
    out: key => out.get(key) > beat,
    leave(keys) { for (const key of keys) { t?.leave(key); for (const m of [out, nerve, spared]) m.delete(key); } here = here.filter(h => !keys.includes(h.key)); },
    // They come in from the edge, as far as they can from everybody. Returns where
    arrive(list) {
      const edge = cells.filter(p => p % map.cols === 0 || p % map.cols === map.cols - 1 || p < map.cols || p >= map.cells - map.cols);
      return list.map(h => { const room = edge.filter(open), far = Math.max(...room.map(alone)), o = { ...h, pos: any(room.filter(p => alone(p) >= Math.min(far, 3))) }; here.push(o); t?.enter(o); return o; });
    },
  };
  return field;
}
