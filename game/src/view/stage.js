// Draws the world on a canvas, back to front.
import { TAU, dice, mix } from '../core/math.js';
import { readable } from './layout.js';
import { createOutlook } from './outlook.js';
import { plate, stride, differs, differsWide, sparks, reticle, frame, emblem, fed } from './badges.js';
import { boost, gives } from '../rules/index.js';
import { LANDS } from './lands.js';
import { paintGround, clearing, drawProp, flat, SOIL } from './scenery.js';
import { patch, shade } from './soft.js';
import { createLanes } from './lanes.js';
import { screen } from '../core/screen.js';

// ground: true for the whole landscape, 'clearing' for only where they fight, false for nothing
// green: the landscape is the wild area's    rings: whether each beast stands on the color of its side    over: draws something else on top of everything    under: and on the ground, at the feet of the beasts
// lit: what is drawn on the ground too, and keeps its own colors when everything turns violet
// known: nobody is a mystery, so nothing stands out for being certain, and everybody shows all there is to know
export function createStage(canvas, world, { ground = true, green = false, rings = true, known = false, lit = null, over: above = null, under: below = null } = {}) {
  const ctx = canvas.getContext('2d'), floor = ground === 'clearing' && clearing(world.map, world.layout, dice()), outlook = createOutlook(world);
  let dpr = 1, w = 1, h = 1, scene = null;
  // the landscape is painted once, and again when the next fight is on another kind of ground
  const paint = () => { const coat = green ? 'green' : LANDS[world.area]?.coat ?? 'dry'; if (scene?.name !== coat) scene = paintGround(world.map, world.layout, coat); };
  if (ground === true) paint();
  // What the screen wants shown on the board. Set by whoever runs the fight.
  // danger: the ways they could charge, each as { from, path, kind, hit }, see lanes.js    outlook: what the beast in hand reaches, and where it does best. moves: its shadow does, even where the camera is still
  // open: choosing the hex under the pointer would do something
  // aims: hexes the ship can be pointed at    held: the hex of what it has already taken hold of, while it is choosing where to    after: what it is looking for, 'wild', 'mine' or 'things'
  const board = { aims: null, held: null, after: null, lift: null, danger: null, open: false, hover: -1, cursor: -1, selected: null, outlook: null };

  const fit = () => {
    dpr = Math.min(2, globalThis.devicePixelRatio || 1); w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; world.camera.resize(w, h);
  };
  new ResizeObserver(fit).observe(canvas); fit();

  // While the round waits for the player everything turns violet, the beasts too. Only what the ship is pointed at, or working on, keeps its own colors.
  let veil, then = 0;
  const vivid = new Map(), SIDES = { wild: 1, mine: 0 };
  function dye(draw) {
    if (!world.visitor.dusk || !canvas.width || !canvas.height) return draw(ctx);
    veil ??= document.createElement('canvas'); if (veil.width !== canvas.width || veil.height !== canvas.height) { veil.width = canvas.width; veil.height = canvas.height; }
    const v = veil.getContext('2d'); v.setTransform(1, 0, 0, 1, 0, 0); v.clearRect(0, 0, veil.width, veil.height);
    v.save(); world.camera.apply(v, dpr); draw(v); v.restore();
    v.save(); v.globalCompositeOperation = 'source-atop'; world.visitor.drawDusk(v, veil.width, veil.height); v.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(veil, 0, 0); world.camera.apply(ctx, dpr);
  }
  const sought = x => (board.after === 'things' ? !x.rig && !flat(x) : !!x.rig && x.side === SIDES[board.after]);
  // whether the ship is pointed at it: it has been chosen, or the pointer is on it and nothing has
  const chosen = x => sought(x) && (board.held !== null ? x.hex === board.held : board.aims?.includes(x.hex) && (x.hex === board.hover || x.hex === board.cursor));
  // how much of its own color each thing shows, 0 to 1
  function colors(all, now) {
    const near = 1 - Math.exp(-Math.min(80, now - then) / 70); then = now;
    for (const x of all) { const k = mix(vivid.get(x) ?? 0, world.visitor.dusk && (x === world.visitor.job || chosen(x)) ? 1 : 0, near); if (k > 0.01) vivid.set(x, k); else vivid.delete(x); }
    for (const x of vivid.keys()) if (!all.includes(x)) vivid.delete(x);
  }
  const tint = (hex, color) => { patch(ctx, world.layout.spot(hex)); ctx.fillStyle = color; ctx.fill(); };
  const calm = () => world.settings.calm?.(), lanes = createLanes(world.layout, { calm: () => calm() && !board.outlook?.moves });
  function drawBoard() {
    if (board.hover >= 0 && board.open) tint(board.hover, '#fff3c9d0');
    const o = board.outlook, ways = o?.lines.map((path, i) => ({ from: o.from, path, kind: o.kind, hit: o.hits[i] })) ?? [];
    if (o) outlook.draw(ctx, o, readable(world.camera.scale, 9, 5));
    lanes(ctx, [...(board.danger || []).map(l => ({ ...l, wild: true })), ...ways], performance.now(), Math.min(1.6, readable(world.camera.scale, 27, 15)));
    if (board.cursor >= 0) { ctx.save(); patch(ctx, world.layout.spot(board.cursor), 1.06); shade(ctx); ctx.strokeStyle = '#fff'; ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); }
  }
  function ring(a) {
    if (!rings || a.side > 1 || a.sink > 0.5 || a.rig.base) return;
    const f = a.foot(), mine = a.side === 0, on = board.selected === a.key, pulse = on ? 2 * Math.sin(performance.now() / 180) : 0;
    ctx.save(); ctx.beginPath(); ctx.ellipse(f.x - a.ox, f.y - a.oy, (on ? 50 : 45) + pulse, (on ? 22 : 19) + pulse * 0.6, 0, 0, TAU);
    ctx.fillStyle = mine ? (on ? '#ffffffa6' : '#ffffff66') : '#e0220a8c'; ctx.fill();
    if (on) shade(ctx);      // the selected one stands out by its shadow, and a bigger ring
    ctx.lineWidth = on ? 8 : mine ? 5 : 6; ctx.strokeStyle = mine ? '#fff' : '#c81f12'; ctx.stroke(); ctx.restore();
  }
  // The herd has a red glow around it, so whose each one is can be told at a glance. It is on all of them alike, whatever is known about them
  let sheet;
  function body(c, a) {
    if (!rings || a.side !== 1 || a.sink > 0.9 || a.rig.base) return a.draw(c);
    const m = c.getTransform(), k = m.a, wide = Math.ceil(300 * k), high = Math.ceil(260 * k), f = a.foot(), low = Math.round(high * 0.8), x = f.x * k + m.e - wide / 2, y = f.y * k + m.f - low;
    sheet ??= document.createElement('canvas'); if (sheet.width < wide || sheet.height < high) { sheet.width = wide; sheet.height = high; }
    const s = sheet.getContext('2d'); s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, sheet.width, sheet.height); s.setTransform(k, 0, 0, k, wide / 2 - f.x * k, low - f.y * k); a.draw(s);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.shadowColor = '#ff2208';
    for (const far of [15, 7, 4]) { c.shadowBlur = far * k; c.drawImage(sheet, 0, 0, wide, high, x, y, wide, high); }
    c.restore();
  }
  // Whoever is flying, out of reach, has a faint white line around it
  let cut, line;
  function aloft(c, a) {
    if (!a.air || a.z <= 20 || a.sink > 0) return;
    const m = c.getTransform(), k = m.a, wide = Math.ceil(300 * k), high = Math.ceil(260 * k), f = a.foot(), low = Math.round(high * 0.8), x = f.x * k + m.e - wide / 2, y = f.y * k + m.f - low, far = 3.5 * k;
    cut ??= document.createElement('canvas'); line ??= document.createElement('canvas');
    for (const s of [cut, line]) if (s.width < wide || s.height < high) { s.width = wide; s.height = high; }
    const s = cut.getContext('2d'), l = line.getContext('2d');
    for (const g of [s, l]) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, cut.width, cut.height); }
    s.setTransform(k, 0, 0, k, wide / 2 - f.x * k, low - f.y * k); a.draw(s);
    for (let i = 0; i < 8; i++) l.drawImage(cut, Math.cos(i * TAU / 8) * far, Math.sin(i * TAU / 8) * far);
    l.globalCompositeOperation = 'source-in'; l.fillStyle = '#fff'; l.fillRect(0, 0, line.width, line.height);
    l.globalCompositeOperation = 'destination-out'; l.drawImage(cut, 0, 0);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 0.5 * a.alpha; c.drawImage(line, 0, 0, wide, high, x, y, wide, high); c.restore();
  }
  // a beast that isn't really there: a dashed ring, and nothing moves
  function ghost(a) {
    const f = a.foot();
    ctx.save(); ctx.globalAlpha = Math.min(1, a.alpha * 1.8); ctx.setLineDash([9, 7]);
    ctx.beginPath(); ctx.ellipse(f.x, f.y, 45, 19, 0, 0, TAU); ctx.lineWidth = 4; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.restore();
  }
  // What each one is, at its feet: only its symbol, and its whole name for the one the player asks about.
  const told = new Map(); let over = null, tapped = null, until = 0, last = 0, step = 1;
  const asked = a => a.key === board.selected || (a === over && !world.ghosts.has('try')) || (a === tapped && performance.now() < until) || (board.cursor >= 0 && a.hex === board.cursor);
  // whoever is drawn at a point of the ground, the closest one to the front
  const whose = p => [...world.actors.values(), ...world.ghosts.values()].filter(a => { const f = a.foot(); return a.sign && Math.abs(p.x - f.x) < 48 && p.y < f.y + 36 && p.y > f.y - a.z - a.rig.tall; }).sort((a, b) => b.y - a.y)[0] ?? null;
  function label(a) {
    if (a.sink > 0.5 || !a.sign) return;
    const f = a.foot(), big = readable(world.camera.scale, 16, 9.5), x = f.x - a.ox, y = f.y - a.oy + 6 + 16 * big, words = world.settings.get('words') && a.name, k = mix(told.get(a) ?? 0, words && asked(a) ? 1 : 0, step), sign = { sign: a.sign, wild: a.side === 1, sure: a.sure && !known };
    if (k > 0.02) told.set(a, k); else told.delete(a);
    ctx.save(); ctx.translate(x, y); ctx.scale(big, big); ctx.globalAlpha = Math.min(1, a.alpha * 1.8);
    const half = big / 2 * emblem(ctx, k > 0.02 ? { ...sign, text: a.name, open: k } : { ...sign, text: a.guess ? '?' : '' }); ctx.restore();
    if (a.span) { const s = 0.62 * big; ctx.save(); ctx.translate(x - half - 31 * s - 5, y); ctx.scale(s, s); stride(ctx, a.span); ctx.restore(); }
    // how much harder it hits next. Only yours: on a wild one it would say who it is
    let right = x + half + 8;
    if (a.food || a.more) { const s = (a.more ? 0.95 + 0.1 * Math.sin(performance.now() / 130) : 0.72) * big; ctx.save(); ctx.translate(x - half - 30 * s - 5, y); ctx.scale(s, s); fed(ctx, a.food + a.more); ctx.restore(); }
    if ((known || a.side === 0) && a.worked) { const s = 0.6 * big * (a.spends ? 1.5 : 1); ctx.save(); ctx.translate(right + 30 * s, y); ctx.scale(s, s); right += (plate(ctx, '+' + boost(a.kind, a.worked)) + 6) * s; ctx.restore(); }
    // on the other side when it is at the edge of the screen
    if (a.shift !== null) { const s = 0.76 * big, wide = differsWide(a.shift) * s, fits = world.camera.toScreen(right + wide, y).x < w - 2, left = x - half - 8 - (a.span ? 45 * big : 0); ctx.save(); ctx.translate(fits ? right + wide / 2 : left - wide / 2, y); ctx.scale(s, s); differs(ctx, a.shift, gives(a.kind)); ctx.restore(); }
    if ((known || a.side === 0) && a.raging) { const s = 0.6 * big; ctx.save(); ctx.translate(right + 21 * s, y); ctx.scale(s, s); plate(ctx, '', true); ctx.restore(); }
  }

  // whoever is drawn under a point, the closest one to the front. Tighter than `whose`, so the ground behind somebody can still be chosen
  const depth = a => a.y + (a.z > 20 ? 400 : 16);
  const touched = p => [...world.actors.values()].filter(a => { const f = a.foot(), top = f.y - a.z; return !a.rig.base && a.alpha > 0.5 && a.sink < 0.5 && Math.abs(p.x - f.x) < 46 && p.y < top + 10 && p.y > top - a.rig.tall * 0.9; }).sort((a, b) => depth(b) - depth(a))[0];
  // A beast is chosen by touching the beast itself, wherever it is drawn. The ground under one that flies is nobody's, unless something is being put there
  function hexOf(p) {
    const a = touched(p); if (a) return a.hex;
    const hex = world.layout.hexAt(p.x, p.y), under = board.held === null && [...world.actors.values()].some(x => x.z > 20 && x.hex === hex);
    return under ? -1 : hex;
  }
  const at = e => { const r = screen.box(canvas), p = screen.at(e); return world.camera.toWorld(p.x - r.left, p.y - r.top); };
  return {
    board, fit,
    draw() {
      if (scene) paint();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const horizon = scene ? world.camera.toScreen(0, scene.HORIZON).y * dpr : 0;
      ctx.fillStyle = scene?.soil ?? SOIL; ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (scene) { ctx.fillStyle = scene.sky; ctx.fillRect(0, 0, canvas.width, Math.max(0, horizon)); }
      world.camera.apply(ctx, dpr);
      if (scene) scene.draw(ctx, world.camera.toWorld(-60, 0).x, world.camera.toWorld(world.camera.view.w + 60, 0).x);      // with room for a shake
      if (floor) floor(ctx);
      if (scene) world.meadow?.draw(ctx, (x, y) => world.camera.sees(x, y, 90));
      world.herd?.path(ctx);
      drawBoard();
      const all = [...world.actors.values()], actors = world.camera.roams ? all.filter(a => world.camera.sees(a.x, a.y, 190)) : all, ghosts = [...world.ghosts.values()];      // in a big field, only whoever is in view
      const things = world.camera.roams ? world.props.all.filter(p => world.camera.sees(p.x, p.y, 230)) : world.props.all;
      things.filter(flat).forEach(p => drawProp(ctx, p));
      ghosts.forEach(ghost);
      actors.forEach(a => { ring(a); a.drawShadow(ctx); });
      below?.(ctx); world.sum?.dim(ctx);
      if (world.visitor.dusk) { ctx.setTransform(1, 0, 0, 1, 0, 0); world.visitor.drawDusk(ctx, canvas.width, canvas.height); world.camera.apply(ctx, dpr); }
      lit?.(ctx);
      if (board.lift) drawProp(ctx, { ...(world.props.at(board.held) ?? world.props.all.find(x => x.kind === board.lift.kind)), ...world.layout.spot(board.lift.hex), jolt: 0, z: 0, fade: 0.6 });      // where it would go
      board.aims?.forEach(p => { const at = world.layout.spot(p); ctx.save(); ctx.translate(at.x, at.y + 14); reticle(ctx, performance.now(), p === board.hover || p === board.cursor, board.held !== null); ctx.restore(); });
      world.fx.draw(ctx, 'ground');
      const stands = things.filter(p => !flat(p)), waits = world.visitor.waits;
      const order = [...stands.map(p => ({ y: p.y + (p.z > 4 ? 400 : 14), draw: c => drawProp(c, p) })), ...[...(waits ? [] : ghosts), ...actors].map(a => ({ y: a.y + (a.z > 20 ? 400 : 16), draw: c => { body(c, a); aloft(c, a); world.shells.draw(c, a); } })), ...world.brambles.seen().map(o => ({ y: o.y + 15, draw: c => world.brambles.draw(c, o) }))].sort((a, b) => a.y - b.y);
      dye(c => { order.forEach(t => t.draw(c)); world.wind.draw(c); world.fx.draw(c, 'drift'); });
      colors([...actors, ...stands], performance.now());
      for (const [x, k] of vivid) if (x.rig) { ctx.save(); ctx.globalAlpha = k; ring(x); ctx.restore(); const { alpha } = x; x.alpha = alpha * k; body(ctx, x); x.alpha = alpha; } else drawProp(ctx, { ...x, fade: x.fade * k });
      if (waits) ghosts.forEach(a => a.draw(ctx));
      [...ghosts, ...actors].forEach(label);
      world.brambles.arrows(ctx, readable(world.camera.scale, 14, 9));
      world.fx.draw(ctx, 'sign', readable(world.camera.scale, 20, 13), { left: world.camera.toWorld(0, 0).x, right: world.camera.toWorld(w, 0).x });
      actors.forEach(a => { if (a.tazed) { const f = a.foot(); ctx.save(); ctx.translate(f.x, f.y - a.z); sparks(ctx, performance.now(), a.rig.tall); ctx.restore(); } });
      for (const a of told.keys()) if (world.actors.get(a.key) !== a && world.ghosts.get(a.key) !== a) told.delete(a);
      const now = performance.now(); step = 1 - Math.exp((last - now) / 60); last = now;
      const aimed = x => sought(x) && (board.held === null ? board.aims?.includes(x.hex) : x.hex === board.held), on = hex => hex === board.hover || hex === board.cursor || hex === board.held;
      const around = (x, y, hex, tall, wide) => { ctx.save(); ctx.translate(x, y); frame(ctx, now, tall, on(hex), wide); ctx.restore(); };
      actors.forEach(a => { if (aimed(a)) { const f = a.foot(); around(f.x, f.y - (a.z > 20 ? a.z : 0), a.hex, a.rig.tall); } });
      world.props.all.forEach(p => { if (aimed(p)) around(p.x, p.y + 20, p.hex, flat(p) ? 92 : p.look.tall, Math.max(68, p.look.half ?? 0)); });
      world.visitor.draw(ctx); world.rival?.draw(ctx);
      world.dials.draw(ctx); world.sum?.draw(ctx);
      above?.(ctx);
    },
    // a point of the page, on the ground
    at,
    // the hex of whoever is under a point of the page, or of the ground there
    pick(e) { const p = at(e); return { hex: hexOf(p), ...p }; },
    // the beast at a point of the page says its name: while the pointer is on it, or for a moment if it was tapped
    ask(e) { over = e && whose(at(e)); },
    tap(e) { tapped = whose(at(e)); until = performance.now() + 1800; },
  };
}
