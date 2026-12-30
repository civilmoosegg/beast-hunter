// MOCKUP: just enough of the map to look at the lands of the modes. It saves nothing and no rule is here.
import { createRoadmap } from './land.js';
import { createAreas } from './areas.js';
import { NODES, ROAD } from './road.js';
import { createLife } from '../../game/src/view/life.js';
import { icon } from '../../game/src/ui/icons.js';
import { clamp, mix } from '../../game/src/core/math.js';

const $ = id => document.getElementById(id);
const byId = Object.fromEntries(NODES.map(n => [n.id, n]));
const LANDS = ['unknown', 'dummy', 'race'];
const CARDS = {
  unknown: { name: 'Anomaly', go: 'Fight', best: null },
  dummy: { name: 'Dummy', go: 'Start', best: 48, needs: `<span class="needs" role="img" aria-label="Finish the training first">${icon('dummy')}</span>` },
  race: { name: 'Race', go: 'Race', best: 3, needs: '<i class="slots" role="img" aria-label="Catch one kind first"><u class="out"></u></i>' },
};
const canvas = $('road'), ctx = canvas.getContext('2d'), road = createRoadmap(), areas = createAreas(), life = createLife({ play: () => {}, clear: road.clear, wet: road.wet });
let W = 0, H = 0, K = 1, tall = false, t = 0, chosen = 'dummy', state = 'open', cam = 0, goal = 0, aside = 0, held = null, shipAt = null;

const along = p => (tall ? p.y : p.x);
const clampCam = v => { const a = along(road.pos(byId.wild)), b = along(road.spot(byId.boss.s, 0)); return clamp(v, Math.min(a, b), Math.max(a, b)); };
const middle = () => ({ x: W / 2, y: tall ? (H - 190) / 2 + 40 : (H - (H < 520 ? 90 : 150)) / 2 + 30 });
const toScreen = p => { const m = middle(); return tall ? { x: m.x + (p.x - aside) * K, y: m.y + (p.y - cam) * K } : { x: m.x + (p.x - cam) * K, y: m.y + (p.y - aside) * K }; };
// how far off the road the camera leans: to whichever land is close along the road
function lean() {
  return LANDS.reduce((sum, id) => {
    const far = road.pos(byId[id]), across = tall ? far.x : far.y, near = clamp(1.6 - Math.abs(cam - along(far)) / 420);
    return sum + across * (chosen === id ? (tall ? (id === 'unknown' ? 0.85 : 1) : 0.6) : LANDS.includes(chosen) ? 0 : 0.4 * near);
  }, 0);
}
function write() {
  const c = CARDS[chosen], locked = state === 'locked', card = $('card');
  card.className = `ship ${state}`;
  const extra = locked ? `<span class="tag locked">Locked</span>${c.needs ?? ''}` : `${state === 'new' ? '<span class="tag new">New</span>' : ''}${c.best ? `<button class="scores" aria-label="High scores">${icon('cup')}<em>${c.best}</em></button>` : ''}`;
  card.innerHTML = `<header><h2>${c.name}</h2>${extra}</header>${locked ? `<button class="go lock" aria-label="Locked">${icon('lock')}</button>` : `<button class="go ship">${c.go}</button>`}`;
  for (const b of $('mock').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.land === chosen || b.dataset.state === state);
}
function select(id, jump) { chosen = id; goal = clampCam(along(road.pos(byId[id]))); if (jump) { cam = goal; aside = lean(); } write(); }
function resize() {
  W = innerWidth; H = innerHeight;
  const dpr = Math.min(2, devicePixelRatio || 1), was = tall; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  K = H > W ? clamp(W / 380, 0.75, 1.3) : clamp((H - 130) / 520, 0.55, 1.35);
  tall = H > W;
  if (!shipAt || was !== tall) { const at = road.lay(tall); life.settle(at.wild, at.road); }
  select(chosen, true); shipAt = road.pos(byId[chosen]);
}

$('mock').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.land) select(b.dataset.land); else { state = b.dataset.state; write(); } };
const coord = e => (tall ? e.clientY : e.clientX);
canvas.addEventListener('pointerdown', e => { held = { at: coord(e), goal: cam, moved: false }; });
addEventListener('pointermove', e => { if (!held) return; const d = coord(e) - held.at; if (Math.abs(d) > 8) held.moved = true; if (held.moved) cam = goal = clampCam(held.goal - d / K); });
addEventListener('pointerup', e => {
  if (held && !held.moved) { const id = LANDS.find(n => { const p = toScreen(road.pos(byId[n])); return Math.hypot(e.clientX - p.x, (e.clientY - p.y) * 1.5) < 170 * K; }); if (id) select(id); }
  held = null;
});
canvas.addEventListener('wheel', e => { goal = clampCam(goal + (e.deltaY + e.deltaX) / K); }, { passive: true });

const states = () => ({ wild: 'open', training: 'won', each: 'won', colony: 'won', throwers: 'open', hard1: 'soon', mixed: 'open', stampede: 'locked', hard2: 'soon', shelter: 'locked', tricksters: 'locked', boss: 'soon', unknown: state });
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  if (innerWidth !== W || innerHeight !== H) resize();
  const dt = clamp((now - last) / 1000, 0, 0.05); last = now; t += dt;
  cam = mix(cam, goal, 1 - Math.exp(-dt * 7)); aside = mix(aside, lean(), 1 - Math.exp(-dt * 4));
  const to = road.pos(byId[chosen]); shipAt = { x: mix(shipAt.x, to.x, 1 - Math.exp(-dt * 6)), y: mix(shipAt.y, to.y, 1 - Math.exp(-dt * 6)) };
  const m = middle(), x0 = -m.x / K + (tall ? aside : goal), y0 = -m.y / K + (tall ? goal : aside);
  life.update(dt * 1000, { x0, x1: x0 + W / K, y0, y1: y0 + (H - 170) / K }, true);
  areas.update(dt, state !== 'locked', road.pos(byId.dummy), road.pos(byId.race));
  const dpr = canvas.width / W; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  road.draw({
    ctx, K, W, H, t, calm: false, toScreen, life, states: states(), chosen, at: shipAt, age: () => 9,
    how: { tilt: 0, look: { x: Math.sin(t * 0.7) * 0.5, y: 0.8 }, moving: false, mood: state === 'locked' ? -1 : 0, beam: state !== 'locked' },
    areas: {
      ground: f => f.onMap(() => { for (const id of ['dummy', 'race']) areas.ground(ctx, id, road.pos(byId[id]), state, t); }),
      standing: f => ['dummy', 'race'].flatMap(id => areas.standing(ctx, id, road.pos(byId[id]), state, t)).map(one => ({ y: one.y, draw: () => f.onMap(one.draw) })),
    },
  });
}
resize(); shipAt = road.pos(byId[chosen]); requestAnimationFrame(frame);
