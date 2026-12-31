// The wild area: many beasts that look alike, in hidden groups, each with its own habits. The same rules as a fight, see table() in round.js,
// but nobody wins or loses, there is nobody of the player's in it, and it never stops. It is played one beat at a time.
import { TUNE } from './tuning.js';
import { KINDS } from './kinds.js';
import { mapOf } from './map.js';
import { table } from './round.js';

export const WILDS = {
  herd: 27,                       // how many beasts there are, of every species
  least: 3, most: 4, known: 2,    // of each kind there is to catch, and of each one that has been caught
  more: { 6: 5, 7: 6, 8: 8 },     // and with this many kinds caught, up to this many of each one that is left, so it doesn't get lost among the known
  wander: 0.3, every: 30,         // this share of them wanders off, every so many beats, and others come
  groups: 4,                      // friends are the ones in the same group. Nothing says who is with whom
  awake: 0.09,                    // the share of them that is up to something, in turns. The rest are idle, so it isn't a battle
  near: 3,                        // and these many around the one the player observes always are, like the one itself
  graze: 0.22,                    // how often one that is eating takes a step
  startled: 3,                    // beats that somebody who was idle and got hurt stays standing
  nerve: 2, flee: 3, spare: 4,    // hurt this many times it has had enough: it runs this far, and is left alone for this many beats
  nap: 3,                         // beats that a tazed one stays out
  recharge: 16,                   // beats until the ship can do it again
  away: 8,                        // beats before one that ran away can come back
  tokens: 3, right: 2,            // how many the player bets, and how many have to be right
  squad: TUNE.bring,              // kinds it takes to break a herd
};

// What the idle ones do, how many beats for, and how often. The same for every kind of a species, so it says nothing about any of them
const IDLE = {
  eat: { long: [3, 7], often: 0.34 },
  sleep: { long: [6, 13], often: 0.24 },
  stand: { long: [2, 4], often: 0.14 },
  wander: { long: [3, 6], often: 0.28, roam: 6 },      // roam: how far off the place it goes to can be
  hide: { long: [4, 8], often: 0.3, roam: 4, who: 'dog' },
};
const LOOKS = { eat: 'graze', sleep: 'asleep', stand: 'calm', wander: 'calm', hide: 'calm' };

const shuffle = (list, rand) => { list = [...list]; return Array.from({ length: list.length }, () => list.splice(Math.floor(rand() * list.length), 1)[0]); };
export const kindsOf = species => Object.keys(KINDS).filter(k => KINDS[k].species === species);

// of each kind there is to catch, at most
const most = caught => WILDS.more[Object.keys(KINDS).filter(k => caught.includes(k)).length] ?? WILDS.most;
// Who has to come so the field is as it should be: [{ kind, side }]. have: who is there, or on their way back, as [{ kind, side }]
export function missing(caught, have, rand) {
  const out = [], all = () => [...have, ...out], kinds = Object.keys(KINDS), fresh = k => !caught.includes(k), done = !kinds.some(fresh), count = k => all().filter(h => h.kind === k).length;
  // to the smallest group, and better if it has none of that kind
  const add = kind => { const same = side => all().filter(h => h.side === side && h.kind === kind).length, size = side => all().filter(h => h.side === side).length; out.push({ kind, side: Array.from({ length: WILDS.groups }, (_, i) => i).sort((a, b) => same(a) - same(b) || size(a) - size(b))[0] }); };
  for (const k of kinds) while (count(k) < (done || fresh(k) ? WILDS.least : WILDS.known)) add(k);
  // and the rest, one more of those there are to catch, and then of any
  const fewest = list => shuffle(list, rand).sort((a, b) => count(a) - count(b))[0];
  while (all().length < WILDS.herd) add(fewest(kinds.filter(k => fresh(k) && count(k) < most(caught))) ?? fewest(kinds));
  return shuffle(out, rand);      // or whoever comes in together would be alike
}
// A field that was left full of known ones has no room for the rest: who of those makes way for them, by key. Only with many caught,
// only of the kind there is most of, and never one with something registered. have: [{ key, kind, seen }]
export function surplus(caught, have) {
  if (!WILDS.more[Object.keys(KINDS).filter(k => caught.includes(k)).length]) return [];
  const count = new Map(Object.keys(KINDS).map(k => [k, have.filter(h => h.kind === k).length])), gone = [];
  let over = [...count].reduce((n, [k, c]) => n + (caught.includes(k) ? 0 : Math.max(0, most(caught) - c)), have.length - WILDS.herd);
  for (; over > 0; over--) {
    const spare = have.filter(h => caught.includes(h.kind) && !h.seen.length && !gone.includes(h.key) && count.get(h.kind) > WILDS.known).sort((a, b) => count.get(b.kind) - count.get(a.kind))[0];
    if (!spare) break;
    gone.push(spare.key); count.set(spare.kind, count.get(spare.kind) - 1);
  }
  return gone;
}
// Now and then some of them have been there long enough. stays(h): whether one can't go
export const wanderers = (have, stays, rand) => shuffle(have.filter(h => !stays(h)), rand).slice(0, Math.round(have.length * WILDS.wander)).map(h => h.key);

// herd: [{ key, kind, side }]. rand: chance comes from outside, so the same one always gives the same field
export function createField(herd, { area = 'wilds', rand }) {
  const map = mapOf(area), { dist, next } = map, zeros = () => Array(WILDS.groups).fill(0), cells = [...Array(map.cells).keys()];
  const s = { area, open: true, pool: zeros().map(() => TUNE.start[0]), breaks: zeros(), worked: {}, raging: {}, names: {}, known: {}, span: {}, solids: [...map.solids] };
  let here = [], t = null, beat = 0, up = new Set(), close = new Set(), out = new Map(), ready = 0;
  const nerve = new Map(), spared = new Map();      // times each one has been hurt, and until when those that ran away are left alone
  const moods = new Map(), down = new Set(), after = new Map();        // what each idle one is doing: { what, until, to, under }. The birds that have landed. And who is after whom
  const any = list => list[Math.floor(rand() * list.length)], open = p => p >= 0 && !map.solid(p) && !map.burrows.includes(p) && !here.some(h => h.pos === p);
  const alone = p => Math.min(9, ...here.map(h => dist(h.pos, p)));

  // each group starts in its own part of the field, near enough to the others to meet them
  const home = side => { const c = side % 2 ? map.cols * 0.72 : map.cols * 0.28, r = side > 1 ? map.rows * 0.72 : map.rows * 0.28; return Math.floor(r) * map.cols + Math.floor(c); };
  for (const h of herd) {
    const free = cells.filter(open), roomy = free.filter(p => alone(p) >= 2 && dist(p, home(h.side)) <= 4), room = roomy.length ? roomy : free.filter(p => alone(p) >= 2);
    here.push({ ...h, pos: any(room.length ? room : free) });
  }
  const under = key => !!moods.get(key)?.under, resting = key => under(key) || moods.get(key)?.what === 'sleep', active = key => up.has(key) || close.has(key);
  const sync = () => { for (const h of here) h.pos = t.R.get(h.key).pos; };

  function begin() {
    const were = t && new Map(t.units.map(u => [u.key, u.air]));
    t = table(s, here);
    up = new Set(here.filter(() => rand() < WILDS.awake).map(h => h.key));
    for (const u of t.units) {
      if (out.get(u.key) > beat) { u.air = false; u.out = u.dazed = true; }            // still out, so still on the ground
      else if (down.has(u.key)) u.air = false;
      else if (were && u.air && !were.get(u.key) && !active(u.key)) { u.air = false; down.add(u.key); }
      else if (were && u.air && !were.get(u.key)) t.R.log(u, 'up');
    }
  }
  // it, and the closest ones it has something to do with, from other groups. One of them attacks from up close and has eyes for nobody else,
  // or there would be nothing to answer or to stop
  const around = key => {
    const a = here.find(h => h.key === key); if (!a) return [];
    const close = here.filter(h => h !== a).sort((x, y) => dist(x.pos, a.pos) - dist(y.pos, a.pos)), foes = close.filter(h => h.side !== a.side), bites = foes.find(h => !KINDS[h.kind].supports && !KINDS[h.kind].charges);
    if (bites && !flier(a)) after.set(bites.key, key);
    return [...new Set([a, ...(bites ? [bites] : []), ...foes])].slice(0, WILDS.near + 1).map(h => h.key);
  };
  // --- the idle ones ---
  const flier = u => !!(KINDS[u.kind].flies || KINDS[u.kind].hovers), still = (u, what, long = IDLE[what].long) => { const m = { what, until: beat + long[0] + Math.floor(rand() * (long[1] - long[0] + 1)) }; moods.set(u.key, m); return m; };
  function mood(u) {
    const was = moods.get(u.key)?.what, list = Object.entries(IDLE).filter(([what, o]) => what !== was && (!o.who || o.who === KINDS[u.kind].species));
    let left = rand() * list.reduce((n, [, o]) => n + o.often, 0); return still(u, (list.find(([, o]) => (left -= o.often) < 0) ?? list[0])[0]);
  }
  // goes there, a few steps at a time. Returns whether it has arrived
  function head(u, to, n, type) {
    const way = [...t.R.within(u, u.pos, n)].sort((a, b) => dist(a[0], to) - dist(b[0], to) || a[1].length - b[1].length).find(([p]) => p === to || !map.burrows.includes(p)), from = u.pos;
    if (way?.[1].length) { u.pos = way[0]; t.R.log(u, type, { from, path: way[1] }); }
    return u.pos === to;
  }
  // The birds come down to where there is room
  function perch(u) {
    const from = u.pos, to = cells.filter(p => t.R.free(p, u) && !map.burrows.includes(p)).sort((a, b) => dist(a, from) - dist(b, from))[0];
    u.air = false; u.pos = to; down.add(u.key); t.R.log(u, 'perch', { from, path: to === from ? [] : [to] });
  }
  function idle(u) {
    u.grazed = true;
    if (flier(u) && !down.has(u.key)) return perch(u);
    let m = moods.get(u.key);
    if (!m || m.until <= beat) { if (m?.under) { emerge(u); return still(u, 'stand'); } m = mood(u); }
    if (m.what === 'eat' && rand() < WILDS.graze) { const to = any(next[u.pos].filter(p => t.R.free(p) && !map.burrows.includes(p))); if (to !== undefined) head(u, to, 1, 'stroll'); }
    if (m.what === 'wander') { m.to ??= any(cells.filter(p => open(p) && dist(p, u.pos) <= IDLE.wander.roam && dist(p, u.pos) > 1)) ?? u.pos; if (head(u, m.to, 1 + (rand() < 0.5), 'stroll')) m.until = beat; }
    if (m.what === 'hide' && !m.under) {
      m.to ??= map.burrows.filter(p => t.R.free(p) && dist(p, u.pos) <= IDLE.hide.roam).sort((a, b) => dist(a, u.pos) - dist(b, u.pos))[0];
      if (m.to === undefined) still(u, 'eat'); else if (head(u, m.to, 2, 'stroll')) { m.under = true; t.R.log(u, 'hide'); }
    }
  }
  // out of the same burrow, or of another one
  function emerge(u) {
    const from = u.pos, far = map.burrows.filter(p => t.R.free(p) && dist(p, from) <= 7), to = rand() < 0.5 && any(far) || from;
    moods.delete(u.key); u.pos = to; t.R.log(u, 'emerge', { from, out: to });
  }
  // Something is about to happen to it, or it is about to do something. Returns whether that takes it the whole beat
  function rouse(u) {
    if (under(u.key)) { emerge(u); return true; }
    moods.delete(u.key);
    if (!down.delete(u.key)) return false;
    u.air = !!KINDS[u.kind].flies; t.R.log(u, 'up'); return true;
  }

  // Had enough: it runs away from everybody, whatever it is
  function flee(u) {
    const path = [...t.R.within(u, u.pos, WILDS.flee)].filter(([p]) => p !== u.pos && !map.burrows.includes(p)).map(([p, way]) => ({ way, far: t.R.gap(u, p) })).sort((a, b) => b.far - a.far || a.way.length - b.way.length)[0]?.way;
    nerve.delete(u.key); spared.set(u.key, beat + WILDS.spare); u.spared = true; u.taunted = null; u.dazed = false; startle(u.key);
    if (!path) return;
    const from = u.pos; u.pos = path.at(-1); t.R.log(u, 'flee', { from, path });
  }
  // Whoever has been hurt enough is left alone from that moment, and runs off in its next turn. Whoever hurts somebody is fair game again
  const worn = key => nerve.get(key) >= WILDS.nerve;
  function tire(key) { nerve.set(key, (nerve.get(key) || 0) + 1); if (worn(key)) t.R.get(key).spared = true; }
  // whoever is hurt, or has to get out of the way, forgets what it was doing
  const startle = key => { still(t.R.get(key), 'stand', [WILDS.startled, WILDS.startled]); };
  function mind(e) {
    for (const x of e.slips ?? []) startle(x.key);
    if (e.dmg) startle(e.target);
    if (e.dmg) { if (!e.again) tire(e.target); if (!worn(e.key)) { spared.delete(e.key); t.R.get(e.key).spared = false; } } else if (e.guard === 'held') tire(e.key);
  }

  const field = {
    s, map,
    get beat() { return beat; },
    get here() { return here; },
    has: key => here.some(h => h.key === key),
    air: key => { const k = KINDS[here.find(h => h.key === key).kind]; return !down.has(key) && !!(k.hovers || (t ? t.R.get(key).air : k.flies)); },
    under,
    // how one stands between beats, as the name of a state in its body language, or null. sure(key): whether the player knows what one is.
    // Without that, nobody shows who it was that mocked it
    stance(key, sure = () => true) { const u = t?.R.get(key); return !u || u.air && !u.loaded ? null : u.out || u.dazed ? 'dazed' : u.taunted && sure(u.taunted.key) ? 'provoked' : u.quiet ? 'shaken' : active(key) ? null : LOOKS[moods.get(key)?.what] ?? 'calm'; },
    // what it is up to, for whoever measures it: one of IDLE, or nothing
    idle: key => active(key) ? null : moods.get(key)?.what ?? 'stand',
    raging: key => !!s.raging[key],
    // One beat, and what happened in it. one: whoever the player observes, by its key. It and some of the ones around it are up to something.
    // others: more that are
    step(one, ...others) {
      after.clear(); close = new Set([...around(one), ...others]);
      if (!t || t.R.beat >= TUNE.beats) begin();
      const { R, events, queue } = t;
      for (const u of queue) u.after = after.get(u.key);
      for (const u of queue) u.spared = spared.get(u.key) > beat || !active(u.key) && resting(u.key);      // nobody goes for one that sleeps, or that nobody can see
      let minded = events.length; const catchUp = () => { while (minded < events.length) mind(events[minded++]); };
      for (const u of [...queue]) {
        if (out.get(u.key) > beat) { u.out = true; u.grazed = true; continue; }
        if (u.out) { u.out = u.dazed = false; out.delete(u.key); }
        if (worn(u.key) && !u.air) flee(u);
        else if (active(u.key) || u.taunted || u.dazed || u.loaded) { if (!rouse(u)) t.act(u); } else idle(u);
        catchUp();
      }
      R.beat++; beat++;
      if (R.beat >= TUNE.beats) t.close();      // and no group gets its bravery back for it, or with so little going on they would never lose it
      catchUp(); sync();
      return events.splice(0).map(e => (e.type === 'walk' ? { ...e, home: map.burrows.includes(e.path.at(-1)) } : e));
    },
    // The ship keeps one still for a while. Returns what happened, or nothing if it isn't ready
    taze(key) {
      if (beat < ready || !field.has(key)) return null;
      if (!t) begin();
      const u = t.R.get(key);
      ready = beat + WILDS.recharge; out.set(key, beat + WILDS.nap + 1); u.out = u.dazed = true; u.taunted = null;
      if (u.air) t.R.settle(u); else if (under(key)) t.R.log(u, 'emerge', { from: u.pos, out: u.pos }); else if (flier(u) && !down.has(key)) perch(u);
      moods.delete(key);
      sync();
      return t.events.splice(0);
    },
    get charge() { return Math.min(1, 1 - (ready - beat) / WILDS.recharge); },
    out: key => out.get(key) > beat,
    leave(keys) { for (const key of keys) { t?.leave(key); for (const m of [out, nerve, spared, moods, down]) m.delete(key); } here = here.filter(h => !keys.includes(h.key)); },
    // They come in from the edge, but not over the horizon, as far as they can from everybody. Returns where
    arrive(list) {
      const edge = cells.filter(p => p % map.cols === 0 || p % map.cols === map.cols - 1 || p >= map.cells - map.cols);
      return list.map(h => { const room = edge.filter(open), far = Math.max(...room.map(alone)), o = { ...h, pos: any(room.filter(p => alone(p) >= Math.min(far, 3))) }; here.push(o); t?.enter(o); return o; });
    },
  };
  return field;
}
