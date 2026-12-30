// Who lives on the map: the animals of the wild area, a few that stay by the road and answer a tap, and short scenes
// that happen now and then. They are the game's own beasts, moving as any of their species does and all in the wild coat,
// so nothing here says what anybody is. Some have a coat of their own that no personality has, to tell them apart and nothing more.
// They keep off the water and the holes where they can, and where one has to cross water it wades.
import { Actor } from './actor.js';
import { bodyOf } from '../body/index.js';
import { gallop } from '../body/gaits.js';
import { TAU } from '../core/math.js';

const KIND = { bison: 'restless', dog: 'nimble', bird: 'finisher' };
const PLAIN = { get: () => false };
const SIZE = { bison: 0.62, dog: 0.66, bird: 0.62 };
const rnd = (a, b) => a + Math.random() * (b - a);
const FOOT = 28, WADE = 0.2;      // how far below its place it stands, and how deep it goes in water
// coats that are no personality's. undefined is the one all wild ones share
export const COATS = {
  bison: [{ coat: '#77726e', mane: '#38332f', leg: '#2d2926' }, { coat: '#eadfc6', mane: '#b3a07c', leg: '#97855f' }, { coat: '#453a42', mane: '#1d171c', leg: '#171216' }],
  dog: [{ coat: '#f0e4c8', belly: '#fffaf0', dark: '#bfa97e' }, { coat: '#85868c', belly: '#e8e5de', dark: '#515258' }],
  bird: [{ dark: '#32405f', light: '#4d5d85', skin: '#e0607a', ruff: '#e8eeff', beak: '#e9c450' }, { dark: '#34503f', light: '#517360', skin: '#e8862c', ruff: '#f4f0e0', beak: '#e9c450' }],
};
const anyCoat = species => (Math.random() < 0.6 ? undefined : COATS[species][Math.floor(Math.random() * COATS[species].length)]);

// clear(x, y): nothing is in the way there    wet(x, y): there is water
export function createLife({ play, clear = () => true, wet = () => false }) {
  let all = [], bits = [], next = 6, turn = 0, now = 0;

  // --- one animal. It follows a script: a number waits that many milliseconds, a function runs until it says it is done ---
  function make(species, x, y, script, { size = 1, scene = false, coat = anyCoat(species) } = {}) {
    const a = new Actor({ key: species + all.length, kind: KIND[species], side: 1, x, y });
    const c = { a, species, size: SIZE[species] * size, scene, task: 0, gone: false, loud: 0, home: { x, y } };
    if (coat) a.look = coat;
    a.threat = x + (Math.random() < 0.5 ? -1e4 : 1e4); a.face = a.flip = a.threat > x ? 1 : -1; a.air = false;
    c.gen = script(c); all.push(c);
    return c;
  }
  const gaits = species => bodyOf(KIND[species], false).shown.gaits;
  const RUN = { bison: { stride: 130, beats: [], step: {}, pose: (p, ph) => { gallop(p, ph); p.head = 0.25; } } };
  const walk = (c, x, y, speed, run = false) => {
    const g = (run && (RUN[c.species] || gaits(c.species).charge)) || gaits(c.species).walk;
    const gait = { ...g, stride: g.stride * c.size };
    return dt => {
      const dx = x - c.a.x, dy = y - c.a.y, far = Math.hypot(dx, dy), step = speed * dt / 1000;
      c.a.turnTo(x);
      if (far <= step) { c.a.x = x; c.a.y = y; c.a.gait = null; return true; }
      c.a.gait = gait; c.a.state = null; c.a.x += dx / far * step; c.a.y += dy / far * step;
      return false;
    };
  };
  const tween = (ms, f) => { let t = 0; return dt => { t += dt; f(Math.min(1, t / ms)); return t >= ms; }; };
  const clip = (c, name) => { const k = bodyOf(c.a.kind, false).shown.clips[name]; if (k) c.a.start(k); return k?.ms ?? 300; };
  const dirt = (c, n = 8) => { for (let i = 0; i < n; i++) bits.push({ x: c.a.x + rnd(-24, 24) * c.size, y: c.a.y + 14, vx: rnd(-60, 60), vy: rnd(-90, -20), r: rnd(3, 7), life: rnd(0.4, 0.8), t: 0, color: '#b8862c', fall: 220 }); };
  const sink = (c, to, ms = 200) => { let from = null; return tween(ms, k => { from ??= c.a.sink; c.a.sink = from + (to - from) * k; }); };

  // what an actor says while it moves. Only those somebody is meant to hear make a sound
  function mark(a, m) {
    const c = all.find(o => o.a === a); if (!c) return;
    if (m.sound && now < c.loud) play(m.sound, { power: m.power ?? 0.6, x: c.pan ?? 0 });
    const head = { x: a.x + 34 * a.face * c.size, y: a.y - 46 * c.size - a.z * c.size };
    if (m.fx === 'dust' || m.fx === 'steam') for (let i = 0; i < (m.n || 3); i++) {
      const steam = m.fx === 'steam';
      bits.push({ x: steam ? head.x : a.x - 30 * a.face * c.size + rnd(-12, 12), y: steam ? head.y : a.y + 14, vx: rnd(-30, 30) + (steam ? a.face * 30 : 0), vy: rnd(-45, -10), r: rnd(4, 9) * c.size, life: rnd(0.4, 0.9), t: 0, color: steam ? '#ffffff' : '#d9b56a', fall: 0 });
    }
    if (m.fx === 'waves' || m.fx === 'ring') bits.push({ x: head.x, y: head.y, ring: 60 * c.size, life: 0.8, t: 0, color: '#fff' });
    if (m.fx === 'doze') bits.push({ x: head.x, y: head.y + 10, vx: 10, vy: -26, z: true, life: 1.4, t: 0, color: '#2a150b', fall: 0 });
  }

  // --- where there is room ---
  const open = (x, y) => clear(x, y + FOOT);
  const path = (from, to) => [0.25, 0.5, 0.75, 1].every(k => open(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k));
  // the place asked for, or the closest one with nothing in the way
  function dry(x, y) {
    for (let far = 0; far <= 240; far += 40) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, p = { x: x + Math.cos(a) * far, y: y + Math.sin(a) * far * 0.6 }; if (open(p.x, p.y)) return p; }
    return { x, y };
  }
  // the line across the view with the least in its way, for those that come in and go by
  function lane(v, from, to, spread = 0) {
    let best = 0, fewest = Infinity;
    for (let i = 0; i < 14; i++) {
      const y = v.y0 + (v.y1 - v.y0) * (from + (to - from) * i / 13); let n = Math.random();
      for (let x = v.x0; x <= v.x1; x += 40) for (const dy of spread ? [-spread, 0, spread] : [0]) if (!open(x, y + dy)) n += 1;
      if (n < fewest) { fewest = n; best = y; }
    }
    return best;
  }

  // --- the ones that live somewhere ---
  function* roams(c, far) {
    for (;;) {
      c.a.state = Math.random() < 0.65 ? 'graze' : 'calm';
      yield rnd(2500, 8000);
      const to = { x: c.home.x + rnd(-far, far), y: c.home.y + rnd(-far, far) * 0.5 };
      if (path(c.a, to)) yield walk(c, to.x, to.y, c.species === 'dog' ? 70 : 55);
    }
  }
  function* sleeps(c) { c.a.state = 'asleep'; for (;;) yield 1e6; }
  function* stands(c) { for (;;) { c.a.state = 'calm'; yield rnd(2000, 5000); c.a.turnTo(c.a.x + (Math.random() < 0.5 ? -50 : 50)); } }
  function* circles(c) { c.a.air = true; c.a.z = 74; for (;;) { yield walk(c, c.home.x + rnd(-110, 110), c.home.y + rnd(-50, 50), 45); c.a.gait = null; yield rnd(3000, 7000); } }

  // What each does when it is clicked, and then it goes back to what it was doing
  const REACTS = {
    *bison(c) {
      const asleep = c.a.state === 'asleep';
      c.a.state = null; c.a.gait = null;
      if (asleep) { play('huff'); yield 500; c.a.state = 'calm'; yield 700; yield clip(c, 'cry'); }
      else yield clip(c, 'provoked') + 250;
      c.a.state = 'calm'; yield 1200;
    },
    *dog(c) {
      c.a.state = null; c.a.gait = null;
      yield clip(c, 'yip') + 150;
      dirt(c); play('dig', { power: 0.5 }); yield sink(c, 1, 160);
      yield 900;
      dirt(c, 5); clip(c, 'pop'); yield sink(c, 0.45, 160); yield 900; yield sink(c, 0, 200);
    },
    *bird(c) {
      const flew = c.a.air;
      c.a.state = null; play('cry', { power: 0.7 }); play('flap'); dirt(c, 5);
      c.a.air = true; yield 500;
      yield walk(c, c.home.x + 120 * c.a.face, c.home.y - 40, 150);
      yield 1100;
      yield walk(c, c.home.x, c.home.y, 130);
      if (!flew) { c.a.air = false; yield 500; yield clip(c, 'settle'); }
    },
  };
  function react(c, pan = 0) {
    if (c.busy) return;
    c.busy = true; c.loud = now + 4000; c.pan = pan;
    const before = c.a.state, gen = c.gen;
    c.gen = (function* () { yield* REACTS[c.species](c); c.busy = false; c.a.state = before; c.gen = gen; c.task = 0; })();
    c.task = 0; c.a.sink = 0;
  }

  // --- the scenes. Each gets what is in sight, and comes in from outside of it ---
  const bye = c => { c.gone = true; };
  const SCENES = {
    stampede(v) {
      const y = lane(v, 0.35, 0.85, 45), dir = Math.random() < 0.5 ? 1 : -1, from = dir > 0 ? v.x0 - 120 : v.x1 + 120, to = dir > 0 ? v.x1 + 900 : v.x0 - 900;
      for (let i = 0; i < 7; i++) make('bison', from - dir * (i * 95 + rnd(0, 50)), y + rnd(-45, 45), function* (c) {
        if (i === 0) { c.loud = now + 900; play('bellow'); }
        const speed = rnd(330, 370); c.a.turnTo(to);
        const go = walk(c, to, c.a.y, speed, true); let beat = i * 40;
        yield dt => { beat += dt; if (beat > 180) { beat = 0; mark(c.a, { fx: 'dust', n: 2 }); if (i < 3 && c.a.x > v.x0 && c.a.x < v.x1) play('hoof', { power: 0.5 }); } return go(dt); };
        bye(c);
      }, { scene: true, size: rnd(0.9, 1.05) });
    },
    family(v) {
      const y = lane(v, 0.3, 0.85), stop = dry(v.x0 + (v.x1 - v.x0) * rnd(0.35, 0.65), y).x, coat = anyCoat('dog');
      for (let i = 0; i < 4; i++) make('dog', v.x0 - 60 - i * 46, y, function* (c) {
        yield walk(c, stop - i * 46, y, 95);
        c.a.state = 'calm'; yield 700 + i * 260;
        c.loud = now + 1200; yield clip(c, 'yip') + 900;
        yield walk(c, v.x1 + 500 - i * 46, y, 95); bye(c);
      }, { scene: true, size: i ? 0.55 : 1, coat });
    },
    vultures(v) {
      const { x, y } = dry(v.x0 + (v.x1 - v.x0) * rnd(0.3, 0.7), v.y0 + (v.y1 - v.y0) * rnd(0.5, 0.75));
      for (let i = 0; i < 3; i++) make('bird', v.x1 + 80 + i * 110, y - 60 + i * 40, function* (c) {
        c.a.air = true; c.a.z = 90;
        yield walk(c, x + (i - 1) * 90, y + (i % 2) * 40, 190);
        yield 1800 + i * 300;
        if (i === 1) { c.a.air = false; yield 600; yield clip(c, 'settle'); c.a.state = 'graze'; yield 3500; c.a.state = null; c.a.air = true; play('flap'); yield 600; } else yield 4800;
        yield walk(c, v.x0 - 700, y - 120, 200); bye(c);
      }, { scene: true });
    },
    nap(v) {
      const y = lane(v, 0.35, 0.85, 20), x = dry(v.x0 + (v.x1 - v.x0) * rnd(0.25, 0.7), y).x, coat = anyCoat('bison');
      for (let i = 0; i < 2; i++) make('bison', v.x0 - 100 - i * 90, y + i * 24, function* (c) {
        yield walk(c, x - i * 80, y + i * 24, 90);
        c.a.state = 'graze'; yield 2200 + i * 600;
        c.a.state = 'asleep'; yield 7000 - i * 1500;
        c.a.state = 'calm'; yield 900;
        yield walk(c, v.x1 + 700, y + i * 24, 80); bye(c);
      }, { scene: true, size: i ? 0.55 : 1, coat });
    },
    chase(v) {
      const y = lane(v, 0.35, 0.85), hole = dry(v.x0 + (v.x1 - v.x0) * 0.66, y).x;
      make('dog', v.x0 - 60, y, function* (c) {
        c.loud = now + 900; play('yelp', { power: 0.6 });
        yield walk(c, hole, y, 300, true);
        dirt(c, 12); play('dig'); yield sink(c, 1, 150);
        yield 2600;
        dirt(c, 5); clip(c, 'pop'); yield sink(c, 0.45, 160); yield 1100; yield sink(c, 0, 200);
        c.loud = now + 800; yield clip(c, 'yip') + 300;
        dirt(c); yield sink(c, 1, 150); bye(c);
      }, { scene: true });
      make('bird', v.x0 - 280, y - 10, function* (c) {
        c.a.air = true; c.a.z = 70;
        yield walk(c, hole, y - 10, 270); play('cry', { power: 0.7 });
        yield 1300;
        yield walk(c, v.x1 + 700, y - 160, 180); bye(c);
      }, { scene: true });
    },
  };
  const NAMES = Object.keys(SCENES);

  return {
    // wild: places in the wild area. road: places of the ones that wait by the road
    settle(wild, road) {
      all = []; bits = [];
      // the same coats every time: some of each species have their own
      const seen = {}, own = species => { const n = seen[species] = (seen[species] ?? 0) + 1; return n % 3 ? null : COATS[species][(n / 3 - 1) % COATS[species].length]; };
      for (const [species, x, y, how, size = 1] of wild) { const at = how === 'fly' ? { x, y } : dry(x, y); make(species, at.x, at.y, c => (how === 'sleep' ? sleeps(c) : how === 'fly' ? circles(c) : roams(c, species === 'dog' ? 45 : 70)), { size, coat: own(species) }); }
      for (const [species, x, y, how, size = 1] of road) { const at = dry(x, y); make(species, at.x, at.y, c => (how === 'sleep' ? sleeps(c) : how === 'graze' ? (function* () { c.a.state = 'graze'; for (;;) yield 1e6; })() : stands(c)), { size, coat: own(species) }); }
    },
    scene(view, name) { SCENES[name ?? NAMES[turn++ % NAMES.length]](view); next = now / 1000 + rnd(14, 24); },
    react,
    // who is under this point of the map
    at(x, y) {
      let best = null, near = 1;
      for (const c of all) {
        if (c.a.sink > 0.6) continue;
        const d = Math.hypot(x - c.a.x, (y - (c.a.y + 16 - (c.a.z + 40) * c.size)) * 1.1) / (80 * c.size);
        if (d < near) { near = d; best = c; }
      }
      return best;
    },
    // view: what is in sight, so that a scene comes where it is seen. scenes: whether they may happen by themselves
    update(dt, view, scenes) {
      now += dt;
      if (scenes && now / 1000 > next && !all.some(c => c.scene)) this.scene(view);
      for (const c of all) {
        if (!c.task) { const s = c.gen.next(); if (s.done) { if (c.busy) continue; c.task = 1e6; } else c.task = s.value; }
        else if (typeof c.task === 'number') c.task = Math.max(0, c.task - dt);
        else if (c.task(dt)) c.task = 0;
        c.a.update(dt, PLAIN, mark);
      }
      all = all.filter(c => !c.gone);
      for (const b of bits) { b.t += dt / 1000; if (!b.ring) { b.x += b.vx * dt / 1000; b.y += b.vy * dt / 1000; b.vy += b.fall * dt / 1000; } }
      bits = bits.filter(b => b.t < b.life);
    },
    // each with how far down it is, to be drawn among the other things
    list: () => all,
    // ctx is already in the map's own measure
    draw(ctx, c) {
      const f = c.a.foot();
      ctx.save(); ctx.translate(f.x, f.y); ctx.scale(c.size, c.size); ctx.translate(-f.x, -f.y);
      c.a.drawShadow(ctx); c.a.draw(ctx); ctx.restore();
    },
    drawBits(ctx) {
      for (const b of bits) {
        const q = b.t / b.life;
        ctx.globalAlpha = 1 - q;
        if (b.ring) { ctx.strokeStyle = b.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(b.x, b.y, 8 + q * b.ring, 0, TAU); ctx.stroke(); }
        else if (b.z) { ctx.fillStyle = b.color; ctx.font = `400 ${14 + q * 8}px "Alfa Slab One",serif`; ctx.fillText('z', b.x, b.y); }
        else { ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * (1 + q * 0.6), 0, TAU); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
    },
  };
}
