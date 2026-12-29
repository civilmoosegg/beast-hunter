// Draws the world on a canvas, back to front.
import { TAU } from '../core/math.js';
import { readable } from './layout.js';
import { createOutlook } from './outlook.js';
import { plate, turn, stride, sparks, reticle, frame } from './badges.js';
import { DEEP, GLOW } from './visitor.js';
import { boost } from '../rules/index.js';
import { paintGround, clearing, dice, drawProp, flat, SKY, SOIL } from './scenery.js';
import { patch, blob, wide } from './soft.js';

// ground: true for the whole landscape, 'clearing' for only where they fight, false for nothing
export function createStage(canvas, world, { ground = true } = {}) {
  const ctx = canvas.getContext('2d'), scene = ground === true && paintGround(world.map, world.layout), floor = ground === 'clearing' && clearing(world.map, world.layout, dice()), outlook = createOutlook(world);
  let dpr = 1, w = 1, h = 1;
  // What the screen wants shown on the board. Set by whoever runs the fight.
  // danger: the ways they could charge, each as { from, path }    outlook: what the beast in hand reaches, and where it does best
  // open: choosing the hex under the pointer would do something    no: the hexes nothing can be put next to, since the moment `at`
  // aims: hexes the ship can be pointed at    held: the hex of what it has already taken hold of, while it is choosing where to    beasts: it is after beasts, and not trees
  const board = { aims: null, held: null, beasts: true, lift: null, no: null, danger: null, open: false, hover: -1, cursor: -1, selected: null, outlook: null };

  const fit = () => {
    dpr = Math.min(2, globalThis.devicePixelRatio || 1); w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; world.camera.resize(w, h);
  };
  new ResizeObserver(fit).observe(canvas); fit();

  const tint = (hex, color) => { patch(ctx, world.layout.spot(hex)); ctx.fillStyle = color; ctx.fill(); };
  // The danger moves with the herd, so what it was fades out while what it is fades in.
  let danger = [];
  function drawDanger(now, beat) {
    const list = board.danger?.length ? board.danger : null, { spot } = world.layout, is = list && (list.is ??= JSON.stringify(list));
    if (danger[0]?.is !== is) danger = [{ is, at: now, shape: list && blob(list.map(l => ({ a: spot(l.from), b: spot(l.path.at(-1)), r: 34 }))) }, ...danger.slice(0, 1)];
    danger.forEach(({ shape }, i) => {
      const k = Math.min(1, (now - danger[0].at) / 380), on = i ? 1 - k : k; if (!shape || !on) return;
      ctx.fillStyle = `rgba(232,92,38,${(0.42 + 0.1 * beat) * on})`; ctx.fill(shape); ctx.lineWidth = 7; ctx.strokeStyle = `rgba(232,92,38,${0.34 * on})`; ctx.stroke(shape);
    });
  }
  function drawBoard() {
    const beat = 0.5 + 0.5 * Math.sin(performance.now() / 420);
    drawDanger(performance.now(), beat);
    const gone = board.no ? (performance.now() - board.no.at) / 700 : 1;
    if (gone < 1) { ctx.fillStyle = `rgba(163,31,8,${0.62 * (1 - gone)})`; ctx.fill(board.no.shape ??= blob(board.no.hexes.map(p => ({ a: world.layout.spot(p), r: wide(1) })))); }
    if (board.hover >= 0 && board.open) tint(board.hover, '#fff3c9d0');
    if (board.outlook) outlook.draw(ctx, board.outlook, readable(world.camera.scale, 9, 5));
    if (board.cursor >= 0) { patch(ctx, world.layout.spot(board.cursor), 1.06); ctx.strokeStyle = '#2a150b'; ctx.lineWidth = 5; ctx.stroke(); }
  }
  function ring(a) {
    if (a.sink > 0.5) return;
    const f = a.foot(), mine = a.side === 0, on = board.selected === a.key, pulse = on ? 2 * Math.sin(performance.now() / 180) : 0;
    ctx.beginPath(); ctx.ellipse(f.x - a.ox, f.y - a.oy, 45 + pulse, 19 + pulse * 0.6, 0, 0, TAU);
    ctx.fillStyle = mine ? '#ffffff66' : '#a31f0838'; ctx.fill();
    ctx.lineWidth = on ? 7 : 5; ctx.strokeStyle = mine ? (on ? '#2a150b' : '#fff') : '#a31f08'; ctx.stroke();
  }
  // a beast that isn't really there: a dashed ring, and nothing moves
  function ghost(a) {
    const f = a.foot();
    ctx.save(); ctx.globalAlpha = Math.min(1, a.alpha * 1.8); ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.ellipse(f.x, f.y, 45, 19, 0, 0, TAU); ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.restore();
  }
  function label(a) {
    if (a.sink > 0.5) return;
    const f = a.foot(), text = world.settings.get('words') && a.label, big = readable(world.camera.scale, 17, 12), size = 17 * big, x = f.x - a.ox, y = f.y - a.oy + 21;
    let end = null, start = x;
    if (text) {
      ctx.font = `800 ${size}px Archivo, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      ctx.lineWidth = size * (a.sure ? 0.42 : 0.3); ctx.strokeStyle = a.sure ? DEEP : '#2a150b'; ctx.globalAlpha = Math.min(1, a.alpha * 1.8); ctx.strokeText(text, x, y); ctx.fillStyle = a.sure ? GLOW : '#fff'; ctx.fillText(text, x, y); ctx.globalAlpha = 1;
      end = x + ctx.measureText(text).width / 2; start = 2 * x - end;
    }
    if (a.span) { const k = 0.62 * big; ctx.save(); ctx.translate(end === null ? x : start - 31 * k - 6, y); ctx.scale(k, k); stride(ctx, a.span); ctx.restore(); }
    // how much harder it hits next. Only yours: on a wild one it would say who it is
    if (a.side === 0 && a.worked) {
      const k = 0.6 * big * (a.spends ? 1.5 : 1);
      ctx.save(); ctx.translate(end === null ? x : end + 30 * k + 10, y); ctx.scale(k, k); plate(ctx, '+' + boost(a.kind, a.worked)); ctx.restore();
    }
  }
  // the order they act in, on the first beat and when the round stops
  function number(a) {
    if (!a.turn) return;
    const f = a.foot(), k = readable(world.camera.scale, 17, 13);
    ctx.save(); ctx.translate(f.x, f.y - a.z - a.rig.tall - 8 - 20 * k); ctx.scale(k, k); turn(ctx, a.turn, a.side === 1); ctx.restore();
  }

  return {
    board, fit,
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const horizon = scene ? world.camera.toScreen(0, scene.HORIZON).y * dpr : 0;
      ctx.fillStyle = SOIL; ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (scene) { ctx.fillStyle = SKY; ctx.fillRect(0, 0, canvas.width, Math.max(0, horizon)); }
      world.camera.apply(ctx, dpr);
      if (scene) scene.draw(ctx);
      if (floor) floor(ctx);
      drawBoard();
      const actors = [...world.actors.values()], ghosts = [...world.ghosts.values()];
      world.props.all.filter(flat).forEach(p => drawProp(ctx, p));
      ghosts.forEach(ghost);
      if (board.lift) { const p = world.props.all.find(x => x.kind === board.lift.kind); ctx.save(); ctx.globalAlpha = 0.6; drawProp(ctx, { ...p, ...world.layout.spot(board.lift.hex), jolt: 0, z: 0, fade: 0.6 }); ctx.restore(); }
      if (world.visitor.dusk) { ctx.setTransform(1, 0, 0, 1, 0, 0); world.visitor.drawDusk(ctx, canvas.width, canvas.height); world.camera.apply(ctx, dpr); }
      actors.forEach(a => { ring(a); a.drawShadow(ctx); });
      board.aims?.forEach(p => { const at = world.layout.spot(p); ctx.save(); ctx.translate(at.x, at.y + 14); reticle(ctx, performance.now(), p === board.hover || p === board.cursor, board.held !== null); ctx.restore(); });
      world.fx.draw(ctx, true);
      const things = [...world.props.all.filter(p => !flat(p)).map(p => ({ y: p.y + (p.z > 4 ? 400 : 14), draw: () => drawProp(ctx, p) })), ...[...ghosts, ...actors].map(a => ({ y: a.y + (a.z > 20 ? 400 : 16), draw: () => a.draw(ctx) }))];
      things.sort((a, b) => a.y - b.y).forEach(t => t.draw());
      [...ghosts, ...actors].forEach(label);
      actors.forEach(number);
      world.fx.draw(ctx, false, readable(world.camera.scale, 20, 13), { left: world.camera.toWorld(0, 0).x, right: world.camera.toWorld(w, 0).x });
      actors.forEach(a => { if (a.tazed) { const f = a.foot(); ctx.save(); ctx.translate(f.x, f.y - a.z); sparks(ctx, performance.now(), a.rig.tall); ctx.restore(); } });
      const now = performance.now(), aimed = hex => (board.held === null ? board.aims?.includes(hex) : hex === board.held), over = hex => hex === board.hover || hex === board.cursor || hex === board.held;
      const around = (x, y, hex, tall, wide) => { ctx.save(); ctx.translate(x, y); frame(ctx, now, tall, over(hex), wide); ctx.restore(); };
      actors.forEach(a => { if (board.beasts && aimed(a.hex)) { const f = a.foot(); around(f.x, f.y - (a.z > 20 ? a.z : 0), a.hex, a.rig.tall); } });
      world.props.all.forEach(p => { if (!board.beasts && !flat(p) && aimed(p.hex)) around(p.x, p.y + 20, p.hex, p.kind === 'tree' ? 136 : 92, 68); });
      world.visitor.draw(ctx);
      world.dials.draw(ctx);
    },
    // which hex is under a point of the page
    pick(e) { const r = canvas.getBoundingClientRect(), p = world.camera.toWorld(e.clientX - r.left, e.clientY - r.top); return { hex: world.layout.hexAt(p.x, p.y), ...p }; },
  };
}
