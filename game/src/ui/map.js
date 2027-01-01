// The map, which is the first screen: the ship flies along a road from the wild area to the boss, and the card at the
// bottom says what it is over. It shows what is open, as core/road.js has it, and reports where the player wants to go.
import { NODES, ROAD, FIGHTS, HARD, HERDS, states } from '../core/road.js';
import { ROSTER, TRAINING, TUNE, WILDS, kindsOf } from '../rules/index.js';
import { screen } from '../core/screen.js';
import { TAU, clamp, mix, ease } from '../core/math.js';
import { createRoadmap, radius } from '../view/roadmap.js';
import { createLife } from '../view/life.js';
import { backdrop } from '../view/backdrop.js';
import { text } from '../text/index.js';
import { icon } from './icons.js';

const $ = id => document.getElementById(id);
const byId = Object.fromEntries(NODES.map(n => [n.id, n]));
const VIOLET_CARDS = ['wild', 'training', 'anomaly', 'dummy', 'race'];
// what is off the road with a land of its own, which the camera leans to, and the modes among them
const LANDS = ['unknown', 'dummy', 'race'], MODES = ['dummy', 'race'];
const claws = n => (n.type === 'boss' ? 3 : n.type === 'hard' ? 2 : 0);
// in the picture of the wild area, always in the coat all wild ones share: a bit of everything
const WILD = ['restless', 'scavenger', 'cheeky'];

const BISON = kindsOf('bison');

// go: { wild(), training(), fight(id), race(), scores() }
export function createMap({ canvas, portraits, sound, settings, journal, records, progress, go }) {
  const ctx = canvas.getContext('2d'), road = createRoadmap(), life = createLife({ play: (name, o) => sound.play(name, o), clear: road.clear, wet: road.wet });
  const free = () => !!settings.get('all'), caught = () => ROSTER.filter(b => journal.has(b.kind)).length;
  const bison = () => BISON.filter(k => journal.has(k)).length;
  const now = () => states({ free: free(), caught: caught(), bison: bison() === BISON.length, trained: records.trained, won: progress.won, seen: progress.seen, brings: TRAINING.brings, squad: WILDS.squad });

  let W = 0, H = 0, K = 1, tall = false, t = 0, state = null, chosen = 'wild';
  // With a mouse the camera only moves along the road, and aside is how far off it the camera leans by itself, to have the anomaly in sight when
  // the ship is near it. With fingers it never leans: it is dragged both ways, and pinched to come closer or go further
  // base: the size that suits the screen. zoom: what two fingers made of it. side: where aside was dragged to
  let aside = 0, side = 0, base = 1, zoom = 1;
  let cam = 0, goal = 0, trip = null, shipAt = null, happy = 0, tilt = 0, watched = null;
  const look = { x: 0, y: 0.6 }, popped = {};
  const along = p => (tall ? p.y : p.x);
  const clampCam = v => { const a = along(road.pos(byId.wild)), b = along(road.spot(byId.boss.s, 0)); return clamp(v, Math.min(a, b), Math.max(a, b)); };
  const across = p => (tall ? p.x : p.y);
  const clampSide = v => { const all = NODES.map(n => across(road.pos(n))); return clamp(v, Math.min(...all), Math.max(...all)); };
  // with fingers, it only goes sideways by itself for a place that would be out of sight
  function reach(id) { const to = across(road.pos(byId[id])); if (Math.abs(to - side) * K > (tall ? W : H) * 0.3) side = clampSide(to); }
  const middle = () => ({ x: W / 2, y: tall ? (H - 190) / 2 + 40 : (H - (H < 520 ? 90 : 150)) / 2 + 30 });
  const toScreen = p => { const m = middle(); return tall ? { x: m.x + (p.x - aside) * K, y: m.y + (p.y - cam) * K } : { x: m.x + (p.x - cam) * K, y: m.y + (p.y - aside) * K }; };
  function lean() {
    if (screen.held) return side;
    return LANDS.reduce((sum, id) => {
      const far = road.pos(byId[id]), across = tall ? far.x : far.y, near = clamp(1.6 - Math.abs(cam - along(far)) / 420);
      // the one the ship is over comes well into sight, and while it is there the others don't pull
      return sum + across * (chosen === id ? (tall ? (id === 'unknown' ? 0.85 : 1) : 0.6) : LANDS.includes(chosen) ? 0 : 0.4 * near);
    }, 0);
  }
  // what is in sight, in the map's own measure, so that a scene comes where it is seen
  function view() {
    const m = middle(), x0 = -m.x / K + (tall ? aside : goal), y0 = -m.y / K + (tall ? goal : aside);
    return { x0, x1: x0 + W / K, y0, y1: y0 + (H - 170) / K };
  }
  // the screen changed size, or was turned
  function resize() {
    // a browser's bars coming and going only change the height, and what was dragged stays
    const kept = W === screen.w && screen.held;
    W = screen.w; H = screen.h;
    const dpr = Math.min(2, devicePixelRatio || 1), was = tall; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    base = H > W ? clamp(W / 380, 0.75, 1.3) : clamp((H - 130) / 520, 0.55, 1.35); K = base * zoom;
    tall = H > W;
    if (!shipAt || was !== tall) { const at = road.lay(tall); life.settle(at.wild, at.road); }
    if (!kept || was !== tall) { cam = goal = clampCam(along(road.pos(byId[chosen]))); side = 0; reach(chosen); aside = lean(); }
    trip = null; shipAt = road.pos(byId[chosen]);
  }

  // --- the ship flies along the road, and never straight across ---
  const path = id => { const n = byId[id]; return n.from ? [...ROAD.slice(0, ROAD.findIndex(r => r.id === n.from) + 1), n] : ROAD.slice(0, ROAD.indexOf(n) + 1); };
  function route(from, to) {
    const a = path(from), b = path(to); let i = 0; while (a[i + 1] && a[i + 1] === b[i + 1]) i++;
    return [...a.slice(i).reverse(), ...b.slice(i + 1)];
  }
  // looked at, and it isn't news any more
  function seen(id) { if (state?.[id] === 'new') { progress.see(id); state = now(); } }
  function select(id, jump = false) {
    const before = chosen; chosen = id;
    if (before !== id) seen(before);
    const stops = route(before, id), calm = settings.calm();
    trip = jump || calm || stops.length < 2 ? null : { stops, q: 0, lasts: Math.min(1.4, 0.35 + 0.2 * stops.length) };
    goal = clampCam(along(road.pos(byId[id])));
    reach(id);
    if (jump) { cam = goal; aside = lean(); }
    if (!trip) shipAt = road.pos(byId[id]);
    write();
  }
  function shipSpot() {
    if (!trip) return road.pos(byId[chosen]);
    const n = trip.stops.length - 1, q = ease.both(clamp(trip.q)) * n, i = Math.min(n - 1, Math.floor(q)), a = road.pos(trip.stops[i]), b = road.pos(trip.stops[i + 1]);
    return { x: mix(a.x, b.x, q - i), y: mix(a.y, b.y, q - i) };
  }
  // where to go on from: a fight that has just opened, or else one that hasn't been won
  // The hard ones are for whoever wants them, so they only come up once the others are won
  const nextFight = () => FIGHTS.find(n => state[n.id] === 'new') ?? [...FIGHTS, ...HARD].find(n => ['new', 'open'].includes(state[n.id]));
  const first = () => nextFight()?.id ?? (['new', 'open'].includes(state.training) ? 'training' : 'wild');

  // --- the card of what the ship is over ---
  const nameOf = n => (n.type === 'wild' ? text.WILDS.roam : n.type === 'training' ? text.TRAINS.name : n.type === 'hard' ? text.HERDS[n.id]?.name ?? text.ROAD.hard : n.type === 'boss' ? text.ROAD.boss : MODES.includes(n.type) ? text.ROAD[n.type] : text.HERDS[n.id].name);
  const tagOf = n => (n.type === 'race' && state[n.id] === 'open' ? text.ROAD.play : text.ROAD[state[n.id]]);
  const slots = (have, all, says) => `<i class="slots" role="img" aria-label="${says}">${Array.from({ length: all }, (_, i) => `<u class="${i < have ? '' : 'out'}"></u>`).join('')}</i>`;
  const tag = (kind, words) => `<span class="tag ${kind}">${words}</span>`;
  // what a locked place still asks for, and where to go for it
  function missing(n) {
    const have = caught();
    if (n.type === 'race') { const says = text.ROAD.bison(bison(), BISON.length); return { to: 'wild', says, shows: slots(bison(), BISON.length, says) }; }
    if (n.type === 'training') return { to: 'wild', says: text.TRAINS.need(have, TRAINING.brings), shows: slots(have, TRAINING.brings, text.TRAINS.need(have, TRAINING.brings)) };
    const short = have < WILDS.squad, says = [...(records.trained ? [] : [text.TRAINS.first]), ...(short ? [text.WILDS.need(have, WILDS.squad)] : [])].join('. ');
    const before = ROAD.slice(0, ROAD.indexOf(n)).filter(m => m.type === 'fight' && state[m.id] !== 'won' && state[m.id] !== 'locked');
    return {
      to: short ? 'wild' : !records.trained ? 'training' : (before[0] ?? FIGHTS[0]).id, says,
      shows: `${records.trained ? '' : `<span class="needs" role="img" aria-label="${text.TRAINS.first}">${icon('dummy')}</span>`}${short ? slots(have, WILDS.squad, text.WILDS.need(have, WILDS.squad)) : ''}`,
    };
  }
  function write() {
    const n = byId[chosen], s = state[n.id], card = $('card'), herd = HERDS[n.id] ?? null, soon = s === 'soon', locked = s === 'locked', lack = locked ? missing(n) : null;
    card.className = `${VIOLET_CARDS.includes(n.type) ? 'ship' : ''} ${n.type} ${s}`;
    const marks = claws(n) ? `<span class="claws" aria-hidden="true">${icon('hit').repeat(claws(n))}</span>` : '';
    const scores = n.type === 'training' && records.top[0] ? `<button class="scores" aria-label="${text.UI.scores}" title="${text.UI.scores}">${icon('cup')}<em>${records.top[0].n}</em></button>` : '';
    const extra = n.type === 'wild' ? slots(caught(), ROSTER.length, text.WILDS.need(caught(), ROSTER.length).split('.')[0])
      : soon ? tag('locked', tagOf(n))
      : locked ? `${tag('locked', tagOf(n))}${lack.shows}`
      : n.type === 'anomaly' ? `${tag('open', text.ROAD.random)}${progress.random ? `<span class="tag won" aria-label="${text.ROAD.wins(progress.random)}">✓ ${progress.random}</span>` : ''}`
      : `${s === 'open' ? '' : tag(s, tagOf(n))}${scores}`;
    // who is in it. A list in a herd only shows its species, and a random battle nobody
    const who = n.type === 'wild' ? WILD : n.type === 'training' ? ['dummy'] : herd ? (herd.of ?? Array(TUNE.random.field).fill(null)) : [];
    const button = n.type === 'wild' ? `<button class="go ship">${text.ROAD.go}</button>`
      : soon ? ''
      : locked ? `<button class="go lock" aria-label="${text.ROAD.locked}. ${lack.says}">${icon('lock')}</button>`
      : `<button class="go ${s === 'won' ? 'again' : VIOLET_CARDS.includes(n.type) ? 'ship' : ''}">${s === 'won' ? text.UI.again : n.type === 'training' ? text.ROAD.start : n.type === 'race' ? text.ROAD.play : herd?.runs ? text.UI.start : text.UI.fight}</button>`;
    card.innerHTML = `<header>${marks}<h2>${nameOf(n)}</h2>${extra}</header>${who.length ? `<div class="who ${who.length > 3 ? 'many' : ''}${herd?.hidden ? ' dim' : ''}" aria-hidden="true"><canvas class="flair"></canvas>${who.map(k => (k ? '<canvas></canvas>' : '<span class="q">?</span>')).join('')}</div>` : ''}${button}`;
    const kinds = who.filter(Boolean);
    card.querySelectorAll('.who canvas:not(.flair)').forEach((c, i) => {
      const k = kinds[i], one = Array.isArray(k) ? k[0] : k;
      // nobody's own coat: what they are like is found out in the fight
      portraits.show(c, one, { wild: true, zoom: one === 'dummy' ? 0.72 : kinds.length > 3 ? 0.78 : 1 });
    });
    // and behind them, the ground they are fought on
    const flair = card.querySelector('.flair');
    if (flair) backdrop(flair, herd?.area, NODES.indexOf(n) + 3);
    const b = card.querySelector('.go');
    if (b) b.onclick = () => {
      if (locked) { sound.play('back'); return select(lack.to); }
      sound.play('tap'); seen(n.id);
      if (n.type === 'wild') go.wild(); else if (n.type === 'training') go.training(); else if (n.type === 'race') go.race(); else go.fight(n.id);
    };
    const best = card.querySelector('.scores'); if (best) best.onclick = () => { sound.play('tap'); go.scores(); };
    for (const [id, button] of Object.entries(places)) { button.setAttribute('aria-current', id === chosen); button.setAttribute('aria-label', `${nameOf(byId[id])}. ${HARD.includes(byId[id]) ? `${text.ROAD.hard}. ` : ''}${tagOf(byId[id])}`); }
  }

  // --- getting around ---
  // a button over each node, for the pointer and for the keyboard
  const places = {};
  for (const n of NODES) {
    const b = places[n.id] = document.createElement('button');
    b.onclick = e => { if (!dragged || e.detail === 0) { sound.play('tap'); select(n.id); } };
    b.onfocus = () => { if (b.matches(':focus-visible') && chosen !== n.id) select(n.id); };
    $('places').append(b);
  }
  // fingers: the pointers that are down on the map. One drags, and two pinch
  const fingers = new Map(), ZOOM = { min: 0.55, max: 1.6 };
  let held = null, dragged = false, pinch = null;
  // the camera, so far along the road and so far across it
  function move(a, c) { cam = goal = clampCam(a); if (screen.held) aside = side = clampSide(c); }
  const grab = (p, on) => { held = { x: p.x, y: p.y, cam, side: aside, on }; };
  const both = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, far: Math.hypot(a.x - b.x, a.y - b.y) || 1 }; };
  $('menu').addEventListener('pointerdown', e => {
    if ((e.target !== canvas && e.target.parentElement !== $('places')) || (fingers.size && !screen.held)) return;
    fingers.set(e.pointerId, screen.at(e));
    if (fingers.size === 1) { grab(screen.at(e), e.target); dragged = false; }
    else if (fingers.size === 2) {
      // the spot between the two fingers stays under them
      const two = both(), m = middle(), x = (two.x - m.x) / K, y = (two.y - m.y) / K;
      pinch = { zoom, far: two.far, along: cam + (tall ? y : x), across: aside + (tall ? x : y) }; dragged = true;
    }
  });
  addEventListener('pointermove', e => {
    if (!fingers.has(e.pointerId)) return;
    const p = screen.at(e); fingers.set(e.pointerId, p);
    if (pinch) {
      const two = both(), m = middle(); zoom = clamp(pinch.zoom * two.far / pinch.far, ZOOM.min, ZOOM.max); K = base * zoom;
      const x = (two.x - m.x) / K, y = (two.y - m.y) / K;
      return move(pinch.along - (tall ? y : x), pinch.across - (tall ? x : y));
    }
    const dx = p.x - held.x, dy = p.y - held.y, d = tall ? dy : dx, off = tall ? dx : dy;
    if ((screen.held ? Math.hypot(dx, dy) : Math.abs(d)) > 8) { dragged = true; $('menu').classList.add('drag'); }
    if (dragged) move(held.cam - d / K, held.side - off / K);
  });
  // a point of the screen, on the map
  const under = e => { const p = screen.at(e), m = toScreen({ x: 0, y: 0 }); return { x: (p.x - m.x) / K, y: (p.y - m.y) / K }; };
  // a tap on the ground: an animal answers, and anywhere else on the wild land goes there
  canvas.addEventListener('pointerup', e => {
    if (dragged || held?.on !== canvas) return;
    const p = under(e), c = life.at(p.x, p.y);
    // a land is as big as it looks, and not only its middle
    const land = LANDS.find(id => { const q = road.pos(byId[id]); return Math.hypot(p.x - q.x, (p.y - q.y) * 1.6) < 190; });
    if (c) { life.react(c, clamp(screen.at(e).x / W * 2 - 1, -1, 1)); watched = { c, until: t + 2.5 }; }
    else if (land) { sound.play('tap'); select(land); }
    else if (road.wild(p)) { sound.play('tap'); select('wild'); }
  });
  canvas.addEventListener('pointermove', e => { const p = under(e); canvas.style.cursor = !held && life.at(p.x, p.y) ? 'pointer' : ''; });
  const letGo = () => { fingers.clear(); held = pinch = null; $('menu').classList.remove('drag'); };
  for (const end of ['pointerup', 'pointercancel']) addEventListener(end, e => {
    if (!fingers.delete(e.pointerId)) return;
    if (!fingers.size) return letGo();
    // one of the two is still down, and goes on dragging from where it is
    if (fingers.size === 1) { pinch = null; grab([...fingers.values()][0], null); }
  });
  $('menu').addEventListener('wheel', e => { goal = clampCam(goal + (tall ? e.deltaY : e.deltaY + e.deltaX) / K); }, { passive: true });
  addEventListener('keydown', e => {
    if ($('menu').hidden || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,#options,#corner')) return;
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key], i = ROAD.indexOf(byId[chosen]);
    if (step) { e.preventDefault(); select(ROAD[clamp(i < 0 ? ROAD.indexOf(byId[byId[chosen].from]) : i + step, 0, ROAD.length - 1)].id); }
    else if (e.key === 'Home') { e.preventDefault(); select('wild'); }
  });
  $('home').onclick = () => { sound.play('tap'); select('wild'); };
  $('latest').onclick = () => { sound.play('tap'); select($('latest').dataset.id); };

  // An arrow at the edge of the screen for whatever is out of it
  function edge(el, id, name, says) {
    const p = id && toScreen(road.pos(byId[id])), bottom = $('card').offsetTop, out = !!p && (p.x < 0 || p.x > W || p.y < 0 || p.y > bottom);
    el.hidden = !out; if (!out) return;
    if (el.dataset.id !== id || !el.firstChild) { el.dataset.id = id; el.innerHTML = `${icon(name)}<s></s>`; }
    el.setAttribute('aria-label', says); el.title = says;
    const x = clamp(p.x, 22, W - 84), y = clamp(p.y - 31, 118, Math.max(118, bottom - 84));
    el.style.translate = `${x}px ${y}px`;
    el.querySelector('s').style.setProperty('--a', `${Math.atan2(p.y - y - 31, p.x - x - 31)}rad`);
  }

  function update(real) {
    if (screen.w !== W || screen.h !== H) resize();
    const dt = clamp(real / 1000, 0, 0.05), calm = settings.calm(); t += dt;
    if (trip) { trip.q += dt / trip.lasts; if (trip.q >= 1) trip = null; }
    cam = calm ? goal : mix(cam, goal, 1 - Math.exp(-dt * 7));
    aside = calm ? lean() : mix(aside, lean(), 1 - Math.exp(-dt * 4));
    const to = shipSpot(), was = shipAt ?? to; shipAt = to;
    const vx = (to.x - was.x) / (dt || 1), vy = (to.y - was.y) / (dt || 1), far = Math.hypot(vx, vy);
    tilt = mix(tilt, calm ? 0 : clamp(vx / 2600, -0.22, 0.22), 0.15);
    look.x = mix(look.x, far > 20 ? vx / far : Math.sin(t * 0.7) * 0.5, 0.1); look.y = mix(look.y, far > 20 ? vy / far : 0.8, 0.1);
    life.update(dt * 1000, view(), !calm);
    if (watched && t < watched.until) { const at = toScreen(shipAt), who = toScreen(watched.c.a), d = Math.hypot(who.x - at.x, who.y - at.y) || 1; look.x = (who.x - at.x) / d; look.y = (who.y - at.y + 90) / d; }
    const dpr = canvas.width / W;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    road.draw({
      ctx, K, W, H, t, calm, toScreen, life, states: state, chosen, at: shipAt, age: id => t - (popped[id] ?? -9),
      how: { tilt, look, moving: !!trip, mood: t < happy ? 1 : state[chosen] === 'locked' ? -1 : 0, beam: !trip && !['locked', 'soon'].includes(state[chosen]) },
    });
    for (const n of NODES) {
      const b = places[n.id], p = toScreen(road.pos(n)), r = radius(n) * K;
      const size = Math.max(44, r * 2.2); b.style.width = b.style.height = `${size}px`; b.style.translate = `${p.x - size / 2}px ${p.y - size / 2}px`;
    }
    edge($('home'), 'wild', 'scan', text.WILDS.roam);
    const news = [...FIGHTS, ...HARD, byId.race].find(n => state[n.id] === 'new' && n.id !== chosen);
    edge($('latest'), news?.id, 'hit', news ? `${nameOf(news)}. ${text.ROAD.new}` : '');
  }

  // what is open may have changed since the last time: what did gets a little jump, and a win makes the ship happy
  function refresh() {
    const before = state; state = now();
    if (!before) return;
    for (const id in state) if (state[id] !== before[id] && ['new', 'won'].includes(state[id])) { popped[id] = t; if (state[id] === 'won') happy = t + 2.5; }
  }
  return {
    update,
    write() { if (state) { refresh(); write(); } },
    show(v) {
      $('menu').hidden = !v; letGo();
      if (!v) return;
      const fresh = !state; refresh();
      if (fresh) chosen = first();
      road.shuffle(); W = 0; update(0); write();
    },
    // on to the next fight there is
    next() { select(nextFight()?.id ?? chosen, true); },
    select, get chosen() { return chosen; }, get states() { return state; },
  };
}
