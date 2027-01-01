// What only happens in the match against the rival ship: what both ships do at once, the shot of the dummy, and its jump. Everything else that goes on
// in a round is performed as in a fight. It follows what the rules say, in rules/match.js, and never decides or changes any result.
import { hump, mix } from '../core/math.js';
import { match } from '../rules/index.js';
import { coatOf } from '../view/shot.js';

const { TARGET, MATCH } = match, FAR = 18, ASIDE = 74, TURNS = 700;      // how long a shot is, in places, how far from the middle each ship is when both are over the same thing, and how long the dummy takes to turn to somewhere else
const soft = k => k * k * (3 - 2 * k);

// shot: what is drawn of it, see view/shot.js. lost(side, n, k): a team has lost this much of its damage, which is this part of it
export function createDuel(w, shot, { lost }) {
  const { clock, fx } = w, ship = side => (side ? w.rival : w.visitor), dummy = () => w.get(TARGET), ring = (at, side, size = 92) => fx.ring(at.x, at.y, { size, color: coatOf(side), width: 10, life: 600 });
  const team = side => w.side(side), middle = list => ({ x: list.reduce((n, a) => n + a.x, 0) / list.length, y: list.reduce((n, a) => n + a.y, 0) / list.length });
  // the dummy stands in the middle of the three places it takes up: its own, and the two in front of it
  const seat = hex => { const a = w.spot(hex), b = w.spot(hex + w.map.cols); return { x: a.x, y: a.y + (b.y - a.y) * 2 / 3 }; }, body = hex => [hex, w.map.cols + hex - 1 + (Math.floor(hex / w.map.cols) & 1), w.map.cols + hex + (Math.floor(hex / w.map.cols) & 1)];
  const sit = (a, hex) => { w.put(a, hex); Object.assign(a, seat(hex)); a.px = a.x; a.py = a.y; shot.body = body(hex); };
  // a ship goes over something. both: the other one is there too
  const over = (side, at, both) => ship(side).over(both ? { x: at.x + (side ? ASIDE : -ASIDE), y: at.y } : at);
  const falls = (p, power) => { p.jolt = 1.2; w.play(p.kind === 'tree' ? 'crack' : 'boom', p, { power }); w.camera.shake(0.35); fx.dust(p.x, p.y + 24, { n: 11, power: 0.9 }); };

  // --- what each ship does ---
  const tools = {
    async taze(side, _, both) {
      const a = dummy(), v = ship(side), f = a.foot(); over(side, a, both); await clock.wait(480); w.play('charged', a);
      await clock.tween(320, k => v.shine(a, k, { wide: 44 }));
      w.play('taze', a); v.spark(1); a.tazed = true; a.state = 'dazed'; a.flash = 1; w.camera.shake(0.45); w.perform(a, 'hurt', { wait: false }); ring(f, side, 120);
      for (let i = 0; i < 4; i++) { await clock.wait(100); a.flash = i % 2 ? 1 : 0; v.spark(i % 2 ? 1 : 0.4); }
      v.spark(0); v.feel(1); await clock.tween(200, k => v.shine(a, 1 - k, { wide: 44 })); v.shine(a, 0);
    },
    // serving: how many, one after the other.
    async food(side, _, both, serving = 1) {
      const all = team(side), v = ship(side), at = middle(all), falling = all.map(a => ({ x: a.x, y: a.y + 12, z: 190 })); over(side, at, both); await clock.wait(480); w.play('lift', at);
      for (let n = 0; n < serving; n++) {
        falling.forEach(b => { b.z = 190; }); shot.food.push(...falling); await clock.tween(n ? 300 : 420, k => { falling.forEach(b => { b.z = 190 * (1 - k * k); }); v.shine({ ...at, z: 0 }, n ? 1 : Math.min(1, k * 4), { wide: 40 }); });
        await Promise.all(all.map(async (a, i) => { await clock.wait(70 * i + 1); w.play('eureka', a, { power: 0.5 + 0.3 * n }); ring(a.foot(), side, 70 + 30 * n); w.perform(a, 'recover', { wait: false }); a.food++; shot.food.splice(shot.food.indexOf(falling[i]), 1); }));
      }
      v.feel(1); await clock.tween(200, k => v.shine({ ...at, z: 0 }, 1 - k, { wide: 40 })); v.shine(at, 0);
    },
    async haul(side, { from, to }) {
      const p = w.props.at(from), v = ship(side), start = { x: p.x, y: p.y }, end = w.spot(to), under = () => ({ x: p.x, y: p.y, z: 0 }), shine = k => v.shine(under(), k, { wide: 66 }); over(side, p); await clock.wait(480); w.play('lift', p); p.jolt = 0.6;
      await clock.tween(300, k => { p.z = 84 * soft(k); shine(Math.min(1, k * 2)); });
      await clock.tween(240 + Math.hypot(end.x - start.x, end.y - start.y), k => { p.x = mix(start.x, end.x, soft(k)); p.y = mix(start.y, end.y, soft(k)); shine(1); });
      await clock.tween(160, k => { p.z = 84 * (1 - k * k); shine(1); });
      p.z = 0; p.hex = to; Object.assign(p, end); falls(p, 0.7); ring({ x: p.x, y: p.y + 20 }, side, 104); v.feel(1); await clock.tween(180, k => shine(1 - k)); v.shine(p, 0);
    },
  };
  // both pull at the same one: it goes up, neither lets go, and it falls where it was
  async function tug(from) {
    const p = w.props.at(from), x = p.x, shine = k => { for (const side of [0, 1]) ship(side).shine({ x: p.x, y: p.y, z: 0 }, k, { wide: 66 }); }; for (const side of [0, 1]) over(side, p, true); await clock.wait(480); w.play('lift', p);
    await clock.tween(300, k => { p.z = 70 * soft(k); shine(Math.min(1, k * 2)); });
    await clock.tween(900, k => { p.x = x + Math.sin(k * 26) * 26 * hump(k); shine(1); });
    p.x = x; for (const side of [0, 1]) ship(side).feel(-1); await clock.tween(140, k => { p.z = 70 * (1 - k * k); shine(1 - k); }); p.z = 0; shine(0); falls(p, 0.8);
  }
  const back = () => { for (const side of [0, 1]) { ship(side).go(); ship(side).come(); } };

  // --- the dummy ---
  async function shoot(e, tones) {
    const a = dummy(), f = a.foot(); shot.solids = e.solids;
    if (shot.aim(e.shots.map((x, i) => ({ ...x, tone: tones[i] })), e.hits.map(h => h.key))) { w.play('scrape', a); w.play('whoosh', a, { power: 0.6 }); await clock.wait(TURNS); }      // everybody sees it turn
    w.play('charged', a); w.perform(a, 'signal', { wait: false }); await clock.wait(620);
    shot.fire = { far: 0, k: 1 }; a.flash = 1; w.play('taze', a); w.play('boom', a, { power: 0.9 }); w.camera.shake(0.6); fx.ring(f.x, f.y, { size: 130, width: 12 }); w.perform(a, 'hurt', { wait: false });
    await clock.tween(210, k => { shot.fire.far = FAR * k; });
    for (const { key, food } of e.hits) {
      const b = w.get(key), at = b.foot(); b.flash = 1; w.play('thud', b, { power: 0.7 }); w.perform(b, 'hurt', { wait: false }); fx.ring(at.x, at.y - b.z, { size: 72 }); fx.word(at.x, at.y, shot.says, { style: 'cut', size: 1.3, z: b.rig.tall + b.z + 24 });
      if (food) { fx.motes(at, { x: at.x, y: at.y - 130 }, { n: 4 + 3 * food, color: coatOf(0) }); b.food = 0; w.play('puzzled', b, { power: 0.5 }); }
    }
    for (const side of [0, 1]) if (e.lost[side]) { lost(side, e.lost[side], e.hits.filter(h => +h.key[0] === side).length * MATCH.loses); }
    const thrown = Promise.all(e.thrown.map(async ({ from, to }) => {
      const p = w.props.at(from), start = { x: p.x, y: p.y }, end = w.spot(to); w.play('crack', p, { power: 0.9 }); fx.dust(p.x, p.y + 20, { n: 12, power: 1 });
      await clock.tween(560, k => { p.x = mix(start.x, end.x, k); p.y = mix(start.y, end.y, k); p.z = 170 * hump(k); }); p.z = 0; p.hex = to; Object.assign(p, end); falls(p, 0.8);
    }));
    await clock.wait(240); await Promise.all([clock.tween(320, k => { shot.fire.k = 1 - k; }), thrown]);
    shot.clear(); a.tazed = false; a.state = null; await clock.wait(260);
  }
  async function jump(e) {
    const a = dummy(), from = { x: a.x, y: a.y }, to = seat(e.to); a.held = true; w.perform(a, 'stretch', { wait: false }); await clock.wait(330); w.play('whoosh', a); fx.dust(a.foot().x, a.foot().y, { n: 10, power: 0.9 });
    const away = Promise.all(e.aside.map(async m => { const b = w.get(m.key); await w.travel(b, [w.spot(m.to)], 520, { gait: 'charge', by: 'out' }); w.put(b, m.to); }));
    await clock.tween(640, k => { a.x = mix(from.x, to.x, k); a.y = mix(from.y, to.y, k); a.z = 230 * hump(k); });
    a.z = 0; a.held = false; sit(a, e.to); lands(a); await away; await clock.wait(420);
  }
  function lands(a) { const f = a.foot(); w.play('boom', a, { power: 0.9 }); w.camera.shake(0.55); fx.dust(f.x, f.y, { n: 16, power: 1.1 }); fx.ring(f.x, f.y, { size: 130, color: coatOf(0), width: 11, life: 640 }); w.perform(a, 'hurt', { wait: false }); }

  return {
    // the dummy is there, and nothing else has happened yet
    stands(hex) { const a = w.add({ key: TARGET, kind: 'giant', side: 0, hex }); a.side = 2; a.rest = 1e9; a.sure = true; sit(a, hex); return a; },
    // it comes down from the sky
    async bring(hex) {
      const a = dummy() ?? this.stands(hex); a.held = true; a.z = 420; w.play('arrive');
      for (const side of [0, 1]) ship(side).come(); await clock.tween(760, k => { a.z = 420 * (1 - k * k); }); a.z = 0; a.held = false; lands(a); await clock.wait(420);
    },
    // one of the rival's, where its ship puts it
    async drops(a) { const v = w.rival, at = { x: a.x, y: a.y, z: 0 }; v.over(at); await clock.wait(420); w.perform(a, 'arrive', { wait: false }); a.alpha = 1; await clock.tween(260, k => v.shine(at, 1 - k, { wide: 46 })); v.shine(at, 0); v.over(null); },
    async ships(e) { if (e.tug) await tug(e.from); else await Promise.all(e.does.map((act, side) => act && tools[act.type](side, e.moved[side], act.type === 'taze' && e.does[1 - side]?.type === 'taze'))); back(); await clock.wait(200); },
    // the last round begins: both teams eat, as much as it says
    async feast({ n }) { for (const side of [0, 1]) ship(side).come(true); await Promise.all([0, 1].map(side => tools.food(side, null, true, n))); back(); await clock.wait(250); },
    shoot, jump,
  };
}
