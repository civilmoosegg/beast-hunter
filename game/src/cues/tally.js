// Counts bravery through a performance, step by step, so the bars on top and the dial in the fight always agree.
// The rules send one result per event. Some are seen in steps: a hit and then the wall.
// keeps: in the training and in the match nobody loses anything but the dummy, which is the last one, whatever happens to them
export function createTally(w, hud, { pool, breaks, keeps = false }) {
  const now = [...pool], out = [...breaks];
  const bars = o => hud.bravery([...now], [...out], o);
  const say = (sign, n) => sign + n;

  const tally = {
    now: side => now[side],
    lose(side, at, to, n, o = {}) {
      if (!n || keeps && side < now.length - 1) return;
      const from = now[side]; now[side] = Math.max(0, to);
      w.dials.show(side, at, { from, to: now[side], text: say('−', n), ...o }); bars();
    },
    gain(side, at, to, o = {}) {
      const from = now[side]; if (to <= from) return;                   // already full
      now[side] = to;
      w.dials.show(side, at, { from, to, text: say('+', to - from), ...o }); bars();
    },
    // won, and nobody says so: only the number changes
    quiet(side, to) { now[side] = to; bars({ quiet: true }); },
    // broken: back up to where the rules say this side recovers. The bar on top says it, because it happens to all of them
    burst(side, at, e) { now[side] = e.pool[side]; out[side] = e.breaks[side]; w.dials.burst(side, at, { to: now[side], out: out[side] }); bars(); hud.broke(side); },
    // the rules have the last word
    sync(e) {
      if (now.join() !== e.pool.join() || out.join() !== e.breaks.join()) console.warn(`The cue for ${e.type} counted ${now} (${out}), the rules say ${e.pool} (${e.breaks})`);
      now.splice(0, now.length, ...e.pool); out.splice(0, out.length, ...e.breaks); bars();
    },
  };
  return tally;
}
