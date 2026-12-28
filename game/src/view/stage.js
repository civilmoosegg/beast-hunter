// Draws the world on a canvas, back to front.
import { TAU } from '../core/math.js';
import { readable } from './layout.js';
import { paintGround, drawProp, flat, trace, SKY, SOIL } from './scenery.js';

export function createStage(canvas, world, { ground = true } = {}) {
  const ctx = canvas.getContext('2d'), scene = ground && paintGround(world.map, world.layout);
  let dpr = 1, w = 1, h = 1;
  // What the screen wants shown on the board. Set by whoever runs the fight.
  const board = { danger: null, open: null, hover: -1, cursor: -1, selected: null };

  const fit = () => {
    dpr = Math.min(2, globalThis.devicePixelRatio || 1); w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = w * dpr; canvas.height = h * dpr; world.camera.resize(w, h);
  };
  new ResizeObserver(fit).observe(canvas); fit();

  const tint = (hex, color, k = 0.94) => { trace(ctx, world.layout.spot(hex), k); ctx.fillStyle = color; ctx.fill(); };
  function drawBoard() {
    const beat = 0.5 + 0.5 * Math.sin(performance.now() / 420);
    board.danger?.forEach(p => tint(p, `rgba(232,92,38,${0.4 + 0.1 * beat})`));
    if (board.hover >= 0 && board.open?.has(board.hover)) tint(board.hover, '#fff3c9d0');
    if (board.cursor >= 0) { trace(ctx, world.layout.spot(board.cursor), 0.9); ctx.strokeStyle = '#2a150b'; ctx.lineWidth = 5; ctx.stroke(); }
  }
  function ring(a) {
    if (a.sink > 0.5) return;
    const f = a.foot(), mine = a.side === 0, on = board.selected === a.key, pulse = on ? 2 * Math.sin(performance.now() / 180) : 0;
    ctx.beginPath(); ctx.ellipse(f.x - a.ox, f.y - a.oy, 45 + pulse, 19 + pulse * 0.6, 0, 0, TAU);
    ctx.fillStyle = mine ? '#ffffff66' : '#a31f0838'; ctx.fill();
    ctx.lineWidth = on ? 7 : 5; ctx.strokeStyle = mine ? (on ? '#2a150b' : '#fff') : '#a31f08'; ctx.stroke();
  }
  function label(a) {
    if (!a.label || a.sink > 0.5 || !world.settings.get('words')) return;
    const f = a.foot();
    const size = 17 * readable(world.camera.scale, 17, 12), x = f.x - a.ox, y = f.y - a.oy + 21;
    ctx.font = `800 ${size}px Archivo, system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    ctx.lineWidth = size * 0.3; ctx.strokeStyle = '#2a150b'; ctx.strokeText(a.label, x, y); ctx.fillStyle = '#fff'; ctx.fillText(a.label, x, y);
  }

  return {
    board, fit,
    draw() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const horizon = scene ? world.camera.toScreen(0, scene.HORIZON).y * dpr : 0;
      ctx.fillStyle = SOIL; ctx.fillRect(0, 0, canvas.width, canvas.height);
      if (scene) { ctx.fillStyle = SKY; ctx.fillRect(0, 0, canvas.width, Math.max(0, horizon)); }
      world.camera.apply(ctx, dpr);
      scene?.draw(ctx);
      drawBoard();
      const actors = [...world.actors.values()];
      world.props.all.filter(flat).forEach(p => drawProp(ctx, p));
      actors.forEach(a => { ring(a); a.drawShadow(ctx); });
      world.fx.draw(ctx, true);
      const things = [...world.props.all.filter(p => !flat(p)).map(p => ({ y: p.y + 14, draw: () => drawProp(ctx, p) })), ...actors.map(a => ({ y: a.y + (a.z > 20 ? 400 : 16), draw: () => a.draw(ctx) }))];
      things.sort((a, b) => a.y - b.y).forEach(t => t.draw());
      actors.forEach(label);
      world.fx.draw(ctx, false, readable(world.camera.scale, 20, 13));
      world.dials.draw(ctx);
    },
    // which hex is under a point of the page
    pick(e) { const r = canvas.getBoundingClientRect(), p = world.camera.toWorld(e.clientX - r.left, e.clientY - r.top); return { hex: world.layout.hexAt(p.x, p.y), ...p }; },
  };
}
