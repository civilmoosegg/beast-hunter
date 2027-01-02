// What fingers and the mouse do on the map of a fight, and of the training. A tap chooses a place. Two fingers bring it closer and move it, and so does
// the wheel. One finger moves it once it is closer, unless it began on one of the player's own: then it carries that one, and it lands where it is let go.
// A card can be dragged onto the map in the same way. With a finger, whoever is carried goes a little above it, or nobody would see where it lands.
import { screen } from '../core/screen.js';
import { clamp } from '../core/math.js';

const SLIP = 10, ABOVE = 58;      // pixels: how far a tap may move, and how far above the finger it carries
// game: { yours: whether it is the player's turn to touch the map, own(hex): who of theirs can be carried from there, held: whom they have in hand, pick(id), choose(hex), hover(hex) }. Both also get the point of the ground, because not everything that can be touched is on a hex
// cards: the element whose [data-id] are the cards
export function createFingers({ canvas, stage, camera, layout, game, cards }) {
  const points = new Map();
  let press = null, pinch = null, spent = false;      // spent: it was more than a tap, so the click that comes after it doesn't count
  const spot = e => { const r = screen.box(canvas), p = screen.at(e); return { x: p.x - r.left, y: p.y - r.top }; };
  const under = ({ x, y }, lift = 0) => { const p = camera.toWorld(x, y - lift); return layout().hexAt(p.x, p.y); };
  const both = () => { const [a, b] = [...points.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, far: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
  const lift = e => (e.pointerType === 'mouse' ? 0 : ABOVE);
  // as far out as it goes, the camera goes back to looking after itself
  const zoom = (by, x, y) => { camera.zoom(by, x, y); if (camera.scale <= camera.least * 1.02) camera.free(); };
  const drop = () => { if (press?.carries) game.hover(-1); press = null; };

  function begin(e, id, card) { spent = false; press = { ...spot(e), id, card, far: 0, carries: false, by: e.pointerId }; }
  function move(e) {
    const at = spot(e), dx = at.x - press.x, dy = at.y - press.y;
    press.far = Math.max(press.far, Math.hypot(dx, dy));
    if (press.far <= SLIP) return;
    spent = true;
    if (press.id && !press.carries) { if (game.held !== press.id) game.pick(press.id); if (game.held === press.id) press.carries = true; else press.id = null; }
    if (press.carries) game.hover(under(at, lift(e)));
    else if (!press.card) { if (camera.roams) camera.pan(dx, dy); press.x = at.x; press.y = at.y; }
  }
  function end(e, stays) {
    if (stays && press?.carries && game.yours) { const hex = under(spot(e), lift(e)); game.hover(-1); if (hex >= 0) game.choose(hex); press = null; } else drop();
  }

  canvas.onpointerdown = e => {
    if (e.button > 0) return;
    canvas.setPointerCapture?.(e.pointerId); points.set(e.pointerId, spot(e));
    if (points.size === 1) begin(e, game.yours ? game.own(stage.pick(e).hex) : null); else { drop(); spent = true; pinch = points.size === 2 ? both() : null; }
  };
  canvas.onpointermove = e => {
    if (!points.has(e.pointerId)) { stage.ask(e); const p = stage.pick(e); canvas.style.cursor = game.hover(p.hex, p) ? 'pointer' : ''; return; }
    points.set(e.pointerId, spot(e));
    if (!game.yours) return;
    if (pinch && points.size === 2) { const now = both(); if (camera.roams) camera.pan(now.x - pinch.x, now.y - pinch.y); zoom(now.far / pinch.far, now.x, now.y); pinch = now; } else if (press && press.by === e.pointerId) move(e);
  };
  canvas.onpointerup = canvas.onpointercancel = e => { if (!points.delete(e.pointerId)) return; pinch = null; if (press?.by === e.pointerId) end(e, e.type === 'pointerup'); };
  canvas.onpointerleave = e => { if (points.has(e.pointerId)) return; stage.ask(null); game.hover(-1); };
  canvas.onclick = e => { if (spent) { spent = false; return; } stage.tap(e); const p = stage.pick(e); game.choose(p.hex, p); };
  canvas.onwheel = e => { if (!game.yours) return; e.preventDefault(); const at = spot(e); zoom(Math.exp(-clamp(e.deltaY, -120, 120) / 420), at.x, at.y); };
  // The cards are drawn again as soon as one is in hand, so whoever carries one is followed all over the page
  const on = (what, does) => globalThis.addEventListener?.(what, does);
  cards?.addEventListener('pointerdown', e => { const b = e.target.closest('[data-id]'); if (b && !b.disabled && e.button <= 0 && game.yours && !points.size) begin(e, b.dataset.id, true); });
  on('pointermove', e => { if (press?.card && press.by === e.pointerId && game.yours) move(e); });
  for (const what of ['pointerup', 'pointercancel']) on(what, e => { if (press?.card && press.by === e.pointerId) end(e, what === 'pointerup'); });
  cards?.addEventListener('click', e => { if (spent && e.detail) { spent = false; e.stopPropagation(); } }, { capture: true });

  return {
    // every frame. While a round is played the camera follows it, and nothing stays in hand
    update() { if (game.yours) return; if (camera.roams) camera.free(); if (press) { drop(); spent = true; } pinch = null; },
  };
}
