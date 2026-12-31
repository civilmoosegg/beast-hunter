// The race: draws what rules.js says happened, and turns taps into lures and lifts.
import { createRace, createPilot, WIDE } from './rules.js';
import { SLANT, TAU, ME, FOE, mix, clamp } from './scene.js';

const LONG = 5200, SIDES = [ME, FOE];

export function createRaceCourse({ scene, cfg, runners, rnd, on }) {
  let race, pilot, beasts, press = null, wants = null, running = false, t = 0;
  const propOf = solid => scene.props.find(p => p.of.id === solid.id);

  const see = {
    lure: e => { scene.play(e.side ? 'coin' : 'blip', e.x, e.side ? 0.5 : 1); scene.fx.ring(e.x, e.y * SLANT, { color: SIDES[e.side].glow, size: 46 }); },
    lift: e => { scene.play('lift', e.solid.x, e.side ? 0.4 : 0.9); scene.fx.leaves(e.solid.x, e.solid.y * SLANT, { n: 6 }); },
    drop: e => { const p = propOf(e.solid); p.jolt = 1; scene.play('thud', p.x, 0.6); scene.fx.dust(p.x, p.y + 24, { n: 7, power: 0.7 }); },
    heavy: e => { const p = propOf(e.solid); p.jolt = 0.7; if (!e.side) scene.play('puzzled', p.x, 0.5); },
    windup: (e, a) => { a.turnTo(e.x); scene.perform(a, 'windup', e.t * 1000); },
    charge: (e, a) => { scene.play('whoosh', a.x, 0.4); },
    stop: (e, a) => scene.perform(a, 'recover'),
    horn: (e, a) => { a.turnTo(e.solid.x); scene.perform(a, 'horn', 600); propOf(e.solid).jolt = 0.8; },
    brace: (e, a) => scene.perform(a, 'brace'),
    taken: e => { scene.fx.ring(e.x, e.y * SLANT, { color: '#fff', size: 70 }); scene.fx.chips(e.x, e.y * SLANT, { n: 4, z: 20 }); scene.play('note', e.x, e.side ? 0.2 : 0.6); },
    crash: (e, a) => { const p = propOf(e.solid), f = a.foot(); p.jolt = 1; p.dir = a.face; if (p.kind === 'tree') { p.felled = true; scene.fx.leaves(p.x, p.y, { n: 14, z: 70 }); } else scene.fx.chips(p.x, p.y, { n: 9 }); scene.fx.dust(f.x, f.y, { n: 7, power: 0.8 }); scene.play(p.kind === 'tree' ? 'crack' : 'boom', a.x, e.side ? 0.5 : 1); if (!e.side) scene.shake(0.55); a.flash = 1; },
    dazed: (e, a) => { a.raging = false; scene.perform(a, 'stagger', Math.min(1100, e.t * 800)); if (e.why !== 'crash') { a.flash = 1; scene.play('grunt', a.x, 0.7); } },
    bump: (e, a) => { const [p, q] = beasts; scene.play('thud', a.x, 0.9); scene.fx.dust((p.x + q.x) / 2, (p.y + q.y) / 2 + 10, { n: 8, power: 0.8 }); scene.shake(0.3); },
    won: e => { scene.play(e.side ? 'lost' : 'won'); scene.ships.forEach((s, i) => { s.mood = i === e.side ? 1 : -1; }); on.won(e.side); },
  };

  function treeAt(p) {      // the tree under the finger, by what is drawn and not by where it stands
    const at = scene.toScreen(p.x, p.y); let best = null, far = Infinity;
    for (const o of scene.props) {
      if (o.felled || o.z > 20) continue;
      const c = scene.toScreen(o.x, o.of.y, o.kind === 'tree' ? 34 : 24), k = scene.cam.scale, dx = Math.abs(at.x - c.x) / Math.max(24, 50 * k), dy = Math.abs(at.y - c.y) / Math.max(27, 62 * k), d = Math.hypot(dx, dy);
      if (d < 1 && d < far) { far = d; best = o; }
    }
    return best;
  }
  const spot = e => scene.toWorld(e.x, e.y);

  // where the charge would go if the lure were there
  function lane(ctx, to, look, part, faint = 1) {
    const b = race.beasts[0], from = race.next(b), { dir, far } = race.aim(from, to), { hit, far: got } = race.trace(from, dir, far, 0.5), shown = far * part, end = Math.min(shown, got);
    const at = d => [from.x + dir.x * d, clamp(from.y + dir.y * d, 0, WIDE) * SLANT + 14];
    ctx.save(); ctx.globalAlpha = 0.62 * faint; ctx.lineCap = 'round'; ctx.strokeStyle = look.main; ctx.lineWidth = 30;
    ctx.beginPath(); ctx.moveTo(...at(34)); ctx.lineTo(...at(Math.max(36, end))); ctx.stroke();
    ctx.globalAlpha = 0.9 * faint; ctx.strokeStyle = look.glow; ctx.lineWidth = 5; ctx.setLineDash([16, 16]); ctx.lineDashOffset = -t / 22; ctx.stroke(); ctx.setLineDash([]);
    if (hit && got <= shown) { const [x, y] = at(got); ctx.globalAlpha = faint; ctx.fillStyle = '#dd3516'; ctx.beginPath(); ctx.arc(x, y, 22, 0, TAU); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 7; ctx.beginPath(); for (const s of [-1, 1]) { ctx.moveTo(x - 8, y - 8 * s); ctx.lineTo(x + 8, y + 8 * s); } ctx.stroke(); }
    else if (part >= 1) { const [x, y] = at(far), r = Math.atan2(dir.y * SLANT, dir.x); ctx.globalAlpha = faint; ctx.translate(x, y); ctx.rotate(r); ctx.fillStyle = look.glow; ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(-10, -20); ctx.lineTo(-10, 20); ctx.fill(); }
    ctx.restore();
  }
  function orb(ctx, { x, y }, look, faint = 1) {
    const f = y * SLANT, beat = 0.5 + 0.5 * Math.sin(t / 130);
    ctx.save(); ctx.globalAlpha = faint; ctx.fillStyle = look.main + '66'; ctx.strokeStyle = look.glow; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(x, f + 14, 34 + beat * 5, 14 + beat * 2, 0, 0, TAU); ctx.fill(); ctx.stroke();
    const z = 24 + beat * 7; ctx.fillStyle = look.main; ctx.beginPath(); ctx.arc(x, f - z + 14, 17, 0, TAU); ctx.fill(); ctx.lineWidth = 4; ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - 5, f - z + 8, 5, 0, TAU); ctx.fill(); ctx.restore();
  }

  return {
    get race() { return race; },
    start(seedling) {
      race = createRace({ runners, cfg, long: LONG, rnd: seedling, on: e => see[e.is]?.(e, beasts[e.side ?? 0]) }); pilot = createPilot(race, 1, cfg, rnd);
      scene.course({
        long: LONG, solids: race.solids,
        ground(ctx) {
          if (press && !press.tree) { lane(ctx, press.to, ME, cfg.line); orb(ctx, press.to, ME, 0.6); }
          else if (wants || race.ships[0].lure) lane(ctx, wants || race.ships[0].lure, ME, cfg.line, 0.55);
          race.ships.forEach((s, i) => s.lure && orb(ctx, s.lure, SIDES[i])); if (wants) orb(ctx, wants, ME, 0.6);
          if (press?.tree) { const o = press.tree; ctx.strokeStyle = ME.glow; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(o.x, o.y + 26, 52, 20, 0, 0, TAU); ctx.stroke(); }
        },
        top(ctx) {      // where the rival is, if it is out of the window
          const b = race.beasts[1], p = scene.toScreen(b.x, b.y, 30), w = scene.view.w; if (p.x > -30 && p.x < w + 30) return;
          const x = p.x < 0 ? 34 : w - 34, s = p.x < 0 ? -1 : 1; ctx.fillStyle = FOE.main; ctx.beginPath(); ctx.arc(x, p.y, 17, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + s * 28, p.y); ctx.lineTo(x + s * 13, p.y - 12); ctx.lineTo(x + s * 13, p.y + 12); ctx.fill();
          ctx.fillStyle = '#fff'; ctx.font = '800 13px Archivo, system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(Math.round(Math.abs(b.x - race.beasts[0].x) / 100), x, p.y + 1);
        },
      });
      beasts = race.beasts.map((b, i) => scene.add(b.kind, i, b.x, b.y));
      scene.ships.forEach((s, i) => { s.here = true; s.x = beasts[i].x - 40 * i; }); press = wants = null; running = false;
    },
    go() { running = true; },
    down(e) { const p = spot(e); press = { at: e, e, to: p, tree: treeAt(p) }; },
    move(e) { if (!press) return; press.e = e; if (press.tree && Math.hypot(e.x - press.at.x, e.y - press.at.y) > 34) press.tree = null; },      // from a tree to the ground: it was a lure after all
    up() {
      const p = press; press = null; if (!p || !running || race.winner !== null) return;
      if (p.tree) { if (!race.lift(0, race.solids.find(s => s.id === p.tree.of.id))) scene.play('tap', p.tree.x, 0.5); } else wants = spot(p.e);
    },
    cancel() { press = null; },
    update(ms) {
      const dt = ms / 1000; t += ms;
      if (running) { pilot(dt); race.step(dt); }
      if (press) { const q = spot(press.e); press.to = { x: Math.max(0, q.x), y: clamp(q.y, 12, WIDE - 12) }; }
      if (wants && race.lure(0, wants.x, wants.y)) wants = null;      // tapped too soon: it drops as soon as it can
      race.beasts.forEach((b, i) => {
        const a = beasts[i], runs = b.phase === 'charge' || b.phase === 'done' && b.left > 4;
        scene.put(a, b.x, b.y); scene.gait(a, runs ? 'charge' : null); a.state = b.phase === 'dazed' ? 'dazed' : b.phase === 'brace' ? 'brace' : null;
        if (runs && Math.abs(b.dir.x) > 0.15) a.face = b.phase === 'done' || b.dir.x > 0 ? 1 : -1; a.threat = b.x + 100;
        const ship = scene.ships[i], own = race.ships[i], held = own.held && own.held.up > 0 && own.held.up < 1e6 && own.held;
        ship.eye = own.lure ? { x: own.lure.x } : { x: b.x + (i ? -50 : 50) }; ship.beam = held ? { x: held.x, y: held.y * SLANT + 24 } : null; ship.load = own.load / cfg.reload;
      });
      for (const p of scene.props) {
        const s = race.solids.find(q => q.id === p.of.id); if (s.up > 1e6) continue;
        const goal = s.up > 0.28 ? 165 : 0; p.z = mix(p.z, goal, 1 - Math.exp(-ms / (goal ? 90 : 60))); if (s.up > 0.28 && s.up < 1) p.jolt = Math.max(p.jolt, 0.35);      // it shakes before it comes down
      }
      scene.follow(race.beasts[0].x + (race.beasts[0].phase === 'charge' ? 60 : 0), ms);
      on.places(race.beasts.map(b => clamp(b.x / LONG)));
    },
  };
}
