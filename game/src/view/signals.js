// What the ship draws over the wild area: how long a beast has been held, the mark that closes on a new behavior, the tokens, and the light that
// takes them away. All of it in the ship's own colors. It draws what it is told, and decides nothing.
import { TAU, clamp, ease, mix } from '../core/math.js';
import { readable } from './layout.js';
import { emblem, reticle } from './badges.js';
import { DEEP, GLOW, VIOLET, WRONG } from './visitor.js';
import { shade, bare, NIGHT } from './soft.js';

const R = 24, LEAST = 23;      // the mark and the tokens, on the ground's scale, and never smaller than this many pixels
const eye = () => new Path2D('M-12 0Q0-13 12 0Q0 13-12 0z'); let lid;

export function createSignals(world) {
  const s = {
    hold: null,       // { a, level, on }: how much of it the player has, and whether it is being observed
    next: null,       // { a, k }: whoever is being held by mistake, or not, and how close it is to taking the other one's place
    last: null,       // the one that ran out, so the player finds it again
    coming: [],       // [{ x, y, turn, from }]: where somebody comes in, which way, and since when
    mark: null,       // { a, k, hit }: closes as k goes to 1. hit: the moment it was tapped
    spots: null,      // { all, k }: those a token can go on, shown while k goes to 1
    tokens: [],       // [{ a, spin, was }]: was is 'right' or 'wrong' once it has answered
    kind: null,       // what the tokens say they are
    aim: false,       // the taze is in hand
    rising: [],       // whoever the ship is taking, each in its own light
    ask: null,        // whoever asks to be held, when the player doesn't seem to know
    cross: false,     // the middle of the window, for whoever plays with the keyboard
  };
  const size = () => readable(world.camera.scale, R, LEAST), head = (a, up) => { const f = a.foot(); return { x: f.x, y: f.y - Math.min(a.z, 90) - a.rig.tall - up }; };
  const place = a => head(a, 16 + R * size());

  function hold(ctx, { a, level, on }) {
    const f = a.foot(), k = readable(world.camera.scale, 46, 26), arc = (to, w, c) => { ctx.beginPath(); ctx.ellipse(0, 0, 56 * k, 25 * k, 0, -Math.PI / 2, -Math.PI / 2 + TAU * to); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); };
    ctx.save(); ctx.translate(f.x, f.y); ctx.lineCap = 'round';
    arc(1, 13, '#22124f99'); arc(Math.max(0.001, level), on ? 9 : 7, GLOW);
    ctx.restore();
  }
  // The one that ran out: a violet shadow at its feet, that breathes
  function trace(ctx, a) {
    const f = a.foot(), k = readable(world.camera.scale, 46, 26), t = 0.5 + 0.5 * Math.sin(performance.now() / 420), wide = (74 + 7 * t) * k;
    ctx.save(); ctx.translate(f.x, f.y); ctx.scale(1, 0.46);
    const g = ctx.createRadialGradient(0, 0, wide * 0.12, 0, 0, wide); g.addColorStop(0, VIOLET + 'f2'); g.addColorStop(0.58, VIOLET + 'd0'); g.addColorStop(1, VIOLET + '00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, wide, 0, TAU); ctx.fill(); ctx.restore();
  }
  // Whatever is out of the free part of the window gets an arrow at its edge. Where it goes, in pixels, and where it points
  function edge({ x, y }) {
    const { camera } = world, { view } = camera, p = camera.toScreen(x, y), side = 34, box = { left: view.left + side, right: view.w - view.right - side, top: view.top + side, bottom: view.h - view.bottom - side };
    const at = { x: clamp(p.x, box.left, box.right), y: clamp(p.y, box.top, box.bottom) }, far = Math.max(view.left - p.x, p.x - view.w + view.right, view.top - p.y, p.y - view.h + view.bottom);
    return { ...at, out: far > 6, turn: Math.atan2(p.y - at.y, p.x - at.x) };
  }
  // big: how much of it is there, 0 to 1
  function arrow(ctx, at, { fill, line, big = 1 }) {
    const p = world.camera.toWorld(at.x, at.y), k = big / world.camera.scale, nudge = 3 * Math.sin(performance.now() / 210);
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(k, k); ctx.rotate(at.turn); ctx.translate(nudge, 0); ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(24, 0); ctx.lineTo(-10, -19); ctx.lineTo(-3, 0); ctx.lineTo(-10, 19); ctx.closePath();
    shade(ctx, { ink: NIGHT }); ctx.lineWidth = 8; ctx.strokeStyle = line; ctx.stroke(); bare(ctx); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
  }
  // Somebody is coming: an arrow on the border of the field, that points the way in. If that is out of the window, at its edge, and it points there
  const COMING = { fill: GLOW, line: DEEP };
  function way(ctx, c) {
    const at = edge(c), t = world.clock.now - c.from, big = Math.min(1, t / 180, Math.max(0, c.life - t) / 260);
    if (big > 0) arrow(ctx, at.out ? at : { ...at, turn: c.turn }, { ...COMING, big: big * (at.out ? 1 : 1.35) });
  }
  // thin, so it is never taken for the one the player has
  function next(ctx, { a, k }) {
    const f = a.foot(), big = readable(world.camera.scale, 46, 26); ctx.save(); ctx.translate(f.x, f.y); ctx.lineCap = 'round';
    for (const [w, c] of [[8, '#22124f99'], [4, '#fff']]) { ctx.beginPath(); ctx.ellipse(0, 0, 50 * big, 22 * big, 0, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.001, k)); ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); }
    ctx.restore();
  }
  function mark(ctx, { a, k, hit }) {
    const at = place(a), big = size(), gone = hit ? clamp((performance.now() - hit) / 320) : 0, last = clamp((1 - k) * 8);
    ctx.save(); ctx.translate(at.x, at.y); ctx.scale(big, big); ctx.globalAlpha = hit ? 1 - gone : Math.min(1, last, k * 14);
    const r = R * (hit ? 1 + 0.9 * ease.out(gone) : 1);
    ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); shade(ctx, { ink: NIGHT }); ctx.fillStyle = hit ? GLOW : DEEP; ctx.fill(); bare(ctx); ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke();
    if (!hit) {
      const out = R * mix(2.7, 1.05, k);
      ctx.beginPath(); ctx.arc(0, 0, out, 0, TAU); ctx.lineWidth = 10; ctx.strokeStyle = '#22124fb0'; ctx.stroke(); ctx.lineWidth = 6; ctx.strokeStyle = GLOW; ctx.stroke();
      ctx.fillStyle = GLOW; ctx.fill(lid ??= eye()); ctx.fillStyle = DEEP; ctx.beginPath(); ctx.arc(0, 0, 4.4, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  // a token can go here: a dotted ring around it, that turns
  function spot(ctx, a, k) {
    const f = a.foot(), r = Math.max(a.rig.tall * 0.45 + 28, 30 / world.camera.scale), dots = 16, each = TAU * r / dots, w = Math.min(each * 0.5, Math.max(11, 7 / world.camera.scale));
    ctx.save(); ctx.translate(f.x, f.y - a.z - a.rig.tall * 0.45); ctx.rotate(performance.now() / 1100); const big = mix(1.55, 1, ease.out(clamp(k * 6))); ctx.scale(big, big);
    ctx.globalAlpha = Math.min(1, k * 9, (1 - k) * 5); ctx.lineCap = 'round'; ctx.setLineDash([0.01, each - 0.01]); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU);
    ctx.lineWidth = w * 1.65; ctx.strokeStyle = DEEP; ctx.stroke(); ctx.lineWidth = w; ctx.strokeStyle = GLOW; ctx.stroke(); ctx.restore();
  }
  // a token, like a casino chip, spinning while it makes up its mind
  function token(ctx, { a, spin = 0, was }) {
    const at = place(a), big = size() * (was === 'right' ? 1.2 : 1), turn = Math.cos(spin * TAU), wide = Math.max(0.12, Math.abs(turn)), bob = was || spin ? 0 : Math.sin(performance.now() / 300 + a.x) * 2;
    ctx.save(); ctx.translate(at.x, at.y + bob); ctx.scale(big * wide, big);
    ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); shade(ctx, { ink: NIGHT }); ctx.fillStyle = was === 'wrong' ? '#5b4a78' : VIOLET; ctx.fill(); bare(ctx);
    ctx.setLineDash([8.2, 6.9]); ctx.lineWidth = 7; ctx.strokeStyle = was === 'wrong' ? WRONG : GLOW; ctx.beginPath(); ctx.arc(0, 0, R - 3.5, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = DEEP; ctx.beginPath(); ctx.arc(0, 0, R - 8, 0, TAU); ctx.fill();
    if (was === 'wrong') { ctx.strokeStyle = WRONG; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); for (const d of [-1, 1]) { ctx.moveTo(-8, -8 * d); ctx.lineTo(8, 8 * d); } ctx.stroke(); }
    else if (turn > 0 || was) { ctx.scale(0.82, 0.82); emblem(ctx, { sign: s.kind, sure: true }); }
    ctx.restore();
  }
  function column(ctx, a) {
    const f = a.foot(), k = a.lift ?? 0, top = f.y - 900, wide = 52, g = ctx.createLinearGradient(0, top, 0, f.y);
    g.addColorStop(0, '#74f1ff00'); g.addColorStop(0.5, '#74f1ff70'); g.addColorStop(1, '#74f1ffa0');
    ctx.save(); ctx.globalAlpha = Math.min(1, k * 6, (1 - k) * 4); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(f.x - wide * 0.4, top); ctx.lineTo(f.x + wide * 0.4, top); ctx.lineTo(f.x + wide, f.y); ctx.ellipse(f.x, f.y, wide, wide * 0.42, 0, 0, Math.PI); ctx.closePath(); ctx.fill();
    ctx.lineWidth = 5; ctx.strokeStyle = GLOW; ctx.beginPath(); ctx.ellipse(f.x, f.y, wide, wide * 0.42, 0, 0, TAU); ctx.stroke(); ctx.restore();
  }
  // press here and stay: a ring that fills over and over, unless it already has its own
  function ask(ctx, a) {
    const f = a.foot(), t = performance.now() / 1000 % 2.2 / 2.2, k = size();
    if (s.hold?.a !== a) hold(ctx, { a, level: clamp(t * 1.25), on: false });
    ctx.save(); ctx.translate(f.x, f.y - a.rig.tall * 0.45 - a.z); ctx.scale(k, k); ctx.globalAlpha = clamp((1 - t) * 5) * clamp(t * 8);
    ctx.beginPath(); ctx.arc(0, 0, 15 + 13 * (1 - clamp(t * 6)), 0, TAU); shade(ctx, { ink: NIGHT }); ctx.fillStyle = '#74f1ffb0'; ctx.fill(); bare(ctx); ctx.lineWidth = 5; ctx.strokeStyle = '#fff'; ctx.stroke(); ctx.restore();
  }

  return Object.assign(s, {
    clear() { Object.assign(s, { hold: null, next: null, last: null, coming: [], mark: null, spots: null, tokens: [], kind: null, aim: false, rising: [], ask: null, cross: false }); },
    // where the arrow at a point of the window points to, if there is one
    arrowAt({ x, y }) { return [s.last, ...s.coming].filter(Boolean).find(o => { const at = edge(o); return at.out && Math.hypot(at.x - x, at.y - y) < 34; }) ?? null; },
    ground(ctx) { if (s.last) trace(ctx, s.last); },
    // whether a point of the ground is on the mark
    near(p) { if (!s.mark || s.mark.hit) return false; const at = place(s.mark.a); return Math.hypot(p.x - at.x, p.y - at.y) < R * size() * 1.9; },
    draw(ctx) {
      s.rising.forEach(a => column(ctx, a));
      if (s.ask) ask(ctx, s.ask);
      if (s.hold) hold(ctx, s.hold);
      if (s.next) next(ctx, s.next);
      if (s.aim) for (const a of world.actors.values()) if (world.camera.sees(a.x, a.y, 60)) { const f = a.foot(); ctx.save(); ctx.translate(f.x, f.y); reticle(ctx, performance.now()); ctx.restore(); }
      s.coming.forEach(c => way(ctx, c));
      if (s.last) { const at = edge(s.last); if (at.out) arrow(ctx, at, { fill: VIOLET, line: '#fff' }); }
      s.spots?.all.forEach(a => spot(ctx, a, s.spots.k));
      s.tokens.forEach(t => token(ctx, t));
      if (s.mark) mark(ctx, s.mark);
      if (s.cross) { const { view } = world.camera, at = world.camera.toWorld(view.left + (view.w - view.left - view.right) / 2, view.top + (view.h - view.top - view.bottom) / 2), k = 1 / world.camera.scale; ctx.save(); ctx.translate(at.x, at.y); ctx.scale(k, k); shade(ctx, { ink: NIGHT }); ctx.lineWidth = 4; ctx.strokeStyle = GLOW; ctx.beginPath(); ctx.arc(0, 0, 20, 0, TAU); ctx.moveTo(-30, 0); ctx.lineTo(-10, 0); ctx.moveTo(10, 0); ctx.lineTo(30, 0); ctx.stroke(); ctx.restore(); }
    },
  });
}
