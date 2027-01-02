// The performance of the wild area. In a fight anything that matters gets the stage to itself. Here everything in a beat happens at once, and each
// beast waits only for whoever it is dealing with. The cues are the same, in a world that says nothing of what the player shouldn't know:
// no bravery, no breaks, no plates, and nothing that tells who is with whom.
import { CUES, certain } from './handlers.js';
import { crossed, room } from './room.js';
import { rand } from '../core/math.js';
import { TUNE, KINDS } from '../rules/index.js';
import { bodyOf } from '../body/index.js';
import { text } from '../text/index.js';

const PEEK = 0.5;      // how much of one in a burrow is still inside while it looks out
export const COMES = { lead: 1000, walk: 1900 };      // how long an arrow says where one comes in before it does, and how long it takes
const SPREAD = 420, OUTSIDE = 230;      // how far apart things begin in a beat, and how far outside the field they come from
const nothing = () => {};

const along = async (w, a, points, ms, gait) => { a.state = null; await w.travel(a, points, ms, { gait, by: 'line' }); };
// it flies off, or bolts
const bolt = (w, a, n) => { const gait = KINDS[a.kind].species === 'vulture' ? 'walk' : 'charge'; return { gait, ms: bodyOf(a.kind, w.settings.get('body')).shown.pace[gait](n) }; };

const WILD = {
  ...CUES,
  // who it encourages is nobody's business
  async bellow(w, e) { const a = w.get(e.key); if (a.state === 'brace') a.state = null; w.say(a, text.SAY[certain(a) ? 'rally' : 'bellow']); await w.perform(a, 'cry'); },
  async up(w, e) { const a = w.get(e.key); a.state = null; a.air = !!KINDS[a.kind].flies; w.play('flap', a, { power: 0.7 }); await w.perform(a, 'rise'); },
  // --- what the idle ones do, the same whatever they are ---
  async stroll(w, e) { const a = w.get(e.key); await along(w, a, e.path.map(w.spot), 900 * e.path.length, 'walk'); w.put(a, e.path.at(-1)); a.state = 'calm'; },
  // down a burrow, and then only its head is seen
  async hide(w, e) { const a = w.get(e.key); a.state = 'calm'; dig(w, a); await sink(w, a, 1, 170); await w.clock.wait(500); await sink(w, a, PEEK, 260); },
  async emerge(w, e) {
    const a = w.get(e.key); a.state = null;
    if (e.out !== e.from) { await sink(w, a, 1, 150); w.put(a, e.out); w.props.at(e.out).stir = 420; w.play('rustle', a, { power: 0.5 }); await w.clock.wait(300); }
    dig(w, a); w.perform(a, 'pop', { wait: false }); await sink(w, a, 0, 170);
  },
  // the birds come down
  async perch(w, e) { const a = w.get(e.key); a.state = null; if (e.path.length) await along(w, a, e.path.map(w.spot), 700, 'walk'); w.put(a, e.path.at(-1) ?? e.from); a.air = false; await w.perform(a, 'settle'); a.state = 'calm'; },
  async flee(w, e) { const a = w.get(e.key), { gait, ms } = bolt(w, a, e.path.length); await along(w, a, e.path.map(w.spot), ms, gait); w.put(a, e.path.at(-1)); },
  // in from outside, and out for good
  async enter(w, e) { const a = w.get(e.key), to = w.spot(e.path[0]); Object.assign(a, outside(w, to)); a.px = a.x; a.py = a.y; a.alpha = 0; await w.clock.wait(COMES.lead); a.alpha = 1; await along(w, a, [to], COMES.walk, 'walk'); w.put(a, e.path[0]); a.state = 'calm'; },
  // calm: it had been there long enough. Otherwise something scared it
  async exit(w, e) {
    const a = w.get(e.key), to = outside(w, a), far = Math.hypot(to.x - a.x, to.y - a.y) / 100, bird = KINDS[a.kind].species === 'vulture', { gait, ms } = bolt(w, a, 1 + far);
    a.load = null; a.state = null; if (bird && !a.air && KINDS[a.kind].flies) await WILD.up(w, e);
    if (e.calm) await along(w, a, [to], Math.min(9000, far * (bird ? 420 : 760)), 'walk'); else await along(w, a, [to], Math.min(2600, ms), gait);
    w.remove(e.key);
  },
};
const sink = (w, a, to, ms) => { const from = a.sink; return w.clock.tween(ms, k => { a.sink = from + (to - from) * k; }); };
const dig = (w, a) => { const f = a.foot(); w.fx.dirt(f.x, f.y, { n: 7, power: 0.5, z: 4 }); w.play('dig', a, { power: 0.4 }); };
// the nearest place outside the field
export function outside({ layout }, { x, y }) {
  const { width, height } = layout, ways = [{ x: -OUTSIDE, y }, { x: width + OUTSIDE, y }, { x, y: height + OUTSIDE }];      // not over the horizon
  return ways.sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))[0];
}

// watched(): the key of the one the player is looking at. Only that one says what it does
export function createRoam(world, { watched }) {
  const { clock } = world, busy = new Map(), hud = { tell: nothing, judge: nothing }, tally = { now: () => 1000, lose: nothing, gain: nothing, burst: nothing, sync: nothing };
  const w = Object.create(world, Object.fromEntries(Object.entries({
    clock: { wait: ms => clock.wait(ms), tween: (ms, f) => clock.tween(ms, f), freeze: nothing, slow: nothing, get speed() { return clock.speed; } },
    camera: { look: nothing, relax: nothing, shake: nothing }, power: nothing, fury: nothing,
    say: (at, ...o) => { if (at.key === watched()) world.say(at, ...o); },
  }).map(([k, value]) => [k, { value }])));
  // the same event, without what it says about its group
  const plain = e => ({ ...e, side: 1, pool: [...TUNE.max], breaks: [0, 0], might: null, broke: false, gain: 0, shows: undefined });
  const who = e => [e.key, e.target, ...(e.slips || []).map(x => x.key), ...(e.aside || []).map(x => x.key)].filter(Boolean);

  return {
    // everything that was going on is forgotten, with the world it was going on in
    clear() { busy.clear(); },
    // whether it has nothing left to do
    free: key => !busy.has(key),
    // Everything in a beat. Whoever is still busy with the one before starts when it ends. began(e): something starts to be seen
    async play(events, began = nothing) {
      const begun = [];
      await Promise.all(events.map((e, i) => {
        const all = who(e), before = [...all.map(k => busy.get(k)), ...begun.filter((_, n) => crossed(events[n], e))].filter(Boolean);
        const going = (async () => {
          if (before.length) await Promise.all(before); else await clock.wait(rand(0, SPREAD));
          if (e.type !== 'enter') await room(world, e);
          if (!all.every(k => world.get(k))) return;
          const cast = new Map(all.map(k => [k, world.get(k)]));      // even if the ship takes one of them away in the middle of it
          if (e.type !== 'emerge') await Promise.all([...cast.values()].filter(a => a.sink > 0).map(a => sink(world, a, 0, 110)));      // nothing else happens to one that is in a burrow
          began(e);
          await (WILD[e.type] || nothing)(Object.create(w, { get: { value: k => world.get(k) ?? cast.get(k) } }), plain(e), hud, tally);
          if (e.worked !== undefined && world.get(e.key)) world.get(e.key).worked = e.worked;
        })();
        begun[i] = going; for (const k of all) busy.set(k, going);
        going.then(() => { for (const k of all) if (busy.get(k) === going) busy.delete(k); });
        return going;
      }));
    },
  };
}
