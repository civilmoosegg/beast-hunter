// Runs the match against the rival ship: six rounds around the dummy, from seeing the map and choosing who plays to who has won. The rules say everything that happens, this asks the
// player for their part and has it performed, and rules/pilot.js plays the part of the rival. What it is for: "The dummy" in docs/modes.md.
import { match as rules, chooseSpot, chooseTool, kindOf, TUNE, ROSTER } from './rules/index.js';
import { playback, settle, createDuel } from './cues/index.js';
import { SPEEDS } from './core/settings.js';
import { createFingers } from './ui/fingers.js';
import { ripe } from './view/points.js';
import { text } from './text/index.js';

const { MATCH, TARGET } = rules, OWN = { feast: 1, ships: 1, shot: 1, jump: 1 };      // what playback() doesn't know how to perform

// shot: what the dummy is going to do, see view/shot.js. panel: the screen around the map, see ui/match.js. scenes: how it begins, how a round went and how it ends, see ui/scenes.js
export function createMatch({ canvas, world, stage, shot, sound, settings, steps, scenes, panel, rand = Math.random }) {
  const { clock, visitor, rival } = world, { board } = stage;
  // st: { s: the match, sides: who is on the map, score: what has been seen so far, late: what of it is still on its way to the counter }. choosing: 'squad' while the player chooses who plays, 'map' while they look at where. placing: { hand, ready: a place shown by a first tap, then }. visiting: { now, tool, target, to, then }
  let turn = 0, st = null, placing = null, visiting = null, active = false, choosing = null, met = false, told = false;
  const pace = () => { clock.speed = SPEEDS[settings.get('speed')]; }, beep = (name, power = 1) => sound.play(name, { power }), refit = () => { if (st) world.camera.insets = panel.insets(); };
  const pointed = () => (board.hover >= 0 ? board.hover : board.cursor), score = () => panel.score(st.score.map((n, i) => n - st.late[i]), st.brave);
  const duel = createDuel(world, shot, { lost(side, n, k) { st.score[side] = Math.max(0, st.score[side] - n); panel.loses(side, k); score(); } });
  // what somebody has done. The part that is the food's gets to the counter when the berries get to the number
  function gains(e) {
    const me = st, more = e.fed ? e.dmg - e.plain : 0; st.score[e.side] += e.dmg; st.late[e.side] += more; score();
    if (more) clock.wait(ripe(e.fed)).then(() => { me.late[e.side] -= more; if (st === me) score(); });
  }
  const clean = () => { world.ghost('try'); Object.assign(board, { aims: null, held: null, after: null, lift: null, outlook: null, selected: null, open: false, hover: -1, cursor: -1 }); };

  // --- placing, one each ---
  const stands = hex => rules.canStand(st.s, st.sides, hex), team = () => panel.team(st.s, st.sides, placing);
  const place = () => new Promise(then => { const hand = rules.rested(st.s, 0).find(id => !st.sides[0].some(u => u.id === id)); placing = { hand, ready: null, then }; team(); refit(); look(); });
  function put(hex) { const { hand: id, then } = placing; placing = null; clean(); then({ id, pos: hex }); }
  function add(side, { id, pos }) {
    const { s } = st, kind = kindOf(id), key = side + id, a = world.add({ key, kind, side, hex: pos }); a.reveal(text.SHORT[kind]); a.turnTo(world.get(TARGET).x);
    Object.assign(a, { worked: s.worked[key] || 0, raging: !!s.raging[key], food: s.food[key] || 0 }); st.sides[side].push({ id, pos }); return a;
  }

  // --- what the ship does, before the dummy shoots ---
  const visit = now => new Promise(then => { visiting = { now, tool: null, target: null, to: null, seen: null, gives: null, then }; panel.kit(visiting); refit(); look(); panel.say(text.MATCH.tools); });
  // what is in hand, if there is nothing left to choose. `to`: where the pointer is, or where the first tap was
  function act(to = visiting.to) { const { now, tool, target } = visiting; return !tool ? null : tool !== 'haul' ? { type: tool } : target !== null && to !== null && rules.lands(now, target).includes(to) ? { type: tool, target, to } : null; }
  function decide() { const a = act(), { then } = visiting; if (!a) return; beep('blip'); visiting = null; clean(); panel.kit(null); hints(false); shot.hits = []; then(a); }
  // what food would do, before giving it: it falls on yours, what each has goes up, and so does the score, by what that is worth if the shot goes where it is seen to
  function hints(on) {
    const yours = world.side(0); for (const a of yours) a.more = on ? 1 : 0; shot.feeds = on ? yours.map(a => a.key) : [];
    if (on) visiting.gives ??= [{ type: 'food' }, null].map(a => rules.foresee(st.s, st.sides, [a, null]).score[0]).reduce((a, b) => a - b);
    panel.preview(on ? visiting.gives : null);
  }
  function point(hex) {
    const v = visiting; if (v.tool !== 'haul') return;
    const i = v.now.solids.indexOf(hex); if (i >= 0) { Object.assign(v, { target: i, to: null }); beep('blip'); } else if (act(hex)) { const sure = v.to === hex || pointed() === hex; v.to = hex; if (sure) return decide(); beep('tap'); } else return;
    panel.kit(v, !!act()); look();
  }

  function look() {
    const hex = pointed();
    if (placing) {
      const { hand, ready } = placing, pos = stands(hex) ? hex : ready; Object.assign(board, { selected: hand, open: stands(hex), outlook: { from: pos ?? undefined, ...rules.reaches(st.s, st.sides, hand, pos ?? undefined) } });
      world.ghost('try', pos !== null && { kind: kindOf(hand), hex: pos, alpha: 0.7 });
    } else if (visiting) {
      const { now, tool, target, to } = visiting, lifting = tool === 'haul', there = lifting && target !== null ? (act(hex) ? hex : to) : null;
      board.after = lifting ? 'things' : null; board.held = lifting && target !== null ? now.solids[target] : null; board.aims = !lifting ? null : target === null ? now.solids : rules.lands(now, target); board.open = lifting && (now.solids.includes(hex) || !!act(hex));
      board.lift = there === null ? null : { kind: world.props.at(now.solids[target]).kind, hex: there };
      // where it shoots with what is in hand. With the taze it turns there, in front of the player
      const tone = tool === 'taze' ? 'mine' : 'none', aim = rules.sight(now, tool === 'taze' ? 0 : null), seen = aim.way + tone; shot.solids = now.solids.map((p, i) => (there !== null && i === target ? there : p));
      const hits = rules.whom(now, aim, shot.solids); if (seen === visiting.seen) shot.hits = hits; else { if (shot.aim([{ ...aim, tone }], hits)) beep('whoosh', 0.5); visiting.seen = seen; }
      if ((tool === 'food') !== !!shot.feeds.length) { hints(tool === 'food'); if (tool === 'food') beep('eureka', 0.4); }
    }
  }

  // --- a round ---
  // had: the bravery of everybody before. Returns what they have after
  async function perform(events, had, ok) {
    const { s } = st;
    for (let i = 0; i < events.length;) {
      const e = events[i]; let j = i + 1; if (e.beat < TUNE.beats) panel.beat(e.beat);
      if (e.type === 'feast') await duel.feast(e); else if (e.type === 'ships') { await duel.ships(e); st.tones = [0, 1].filter(k => e.does[k]?.type === 'taze').map(k => (k ? 'theirs' : 'mine')); } else if (e.type === 'shot') await duel.shoot(e, st.tones.length ? st.tones : ['none']);
      else if (e.type === 'jump') { settle(world); panel.beat(-1); await duel.jump(e); } else {
        while (events[j] && events[j].beat === e.beat && !OWN[events[j].type]) j++;
        const now = events.slice(i, j), done = new Set(), mark = x => { if (done.has(x)) return; done.add(x); if (x.target === TARGET && x.dmg) gains(x); };
        const hud = { beat() {}, broke() {}, might() {}, judge() {}, tell: mark, bravery(p) { st.brave = p.slice(0, 2); score(); } };
        await playback(world, hud, now, { pool: had, breaks: [...s.breaks], keeps: true }, { more: true }); if (!ok()) return had; now.forEach(mark);
      }
      if (!ok()) return had; had = [...events[j - 1].pool]; i = j;
    }
    return had;
  }
  async function round(ok) {
    const { s } = st, first = s.round === 1, last = s.round === s.P.rounds, on = text.ROUND(s.round, s.P.rounds);
    for (const a of [...world.side(0), ...world.side(1)]) { const f = a.foot(); world.fx.dust(f.x, f.y, { n: 4, power: 0.4 }); world.remove(a.key); }
    st.sides = [[], []]; shot.clear(); shot.shape = s.shape; panel.round(s); team(); refit();
    // the last one is another thing: whoever is placed eats, and as much as is seen here
    if (last) { await steps.band('fight', { on, title: text.MATCH.last, sub: panel.meal(rules.feast(s)), ms: 2300, sound: 'drums', hard: true }); if (!ok()) return; }
    else steps.band('place', { on, title: text.STEP.place, sub: first && !met ? text.STEP.tap : '', ms: first ? 1700 : 1200, sound: 'whoosh' }); await clock.wait(first ? 900 : 500); if (!ok()) return;
    for (const side of rules.turns(s)) {
      panel.turn(side);
      if (side) { team(); await clock.wait(350); if (!ok()) return; const a = add(1, chooseSpot(s, st.sides, 1, rand)); a.alpha = 0; await duel.drops(a); if (!ok()) return; a.alpha = 1; panel.faces(s, st.sides); } else {
        const one = await place(); if (!ok()) return; world.perform(add(0, one), 'arrive', { wait: false }); team(); await clock.wait(200); if (!ok()) return;
      }
    }
    panel.turn(-1); panel.team(null); shot.shape = null; refit(); await clock.wait(350); if (!ok()) return;
    const now = rules.halfway(s, st.sides), theirs = chooseTool(s, st.sides, 1, rand), had = await perform(now.events, [...s.pool], ok); if (!ok()) return;      // the rival has already chosen, and doesn't know what the player will
    settle(world); panel.beat(TUNE.pause); visitor.come(true); beep('arrive'); steps.band('turn', { title: text.STEP.turn, sub: met ? '' : text.STEP.pick, ms: met ? 1000 : 1700, sound: 'turn' }); met = true;
    const mine = await visit(now); if (!ok()) return; shot.solids = now.solids; visitor.come();
    const events = rules.playMatch(s, st.sides, [mine, theirs], rand); await perform(events.slice(now.events.length), had, ok); if (!ok()) return;
    settle(world); st.score = [...s.score]; st.brave = s.pool.slice(0, 2); score(); await clock.wait(s.over ? 900 : 500); if (!ok()) return;
    if (!s.over) await scenes.after(s, st.sides, { on, title: text.STEP.over });
  }
  // the map is there before anybody has been chosen, with the dummy on it
  function enter() {
    stop(); const s = rules.newMatch(null, rand); st = { s, sides: [[], []], score: [0, 0], late: [0, 0], brave: [0, 0], tones: [] }; active = true; choosing = 'squad';
    world.use(s.area); duel.stands(s.center); stage.fit(); world.camera.insets = { top: 0, bottom: 0 };
  }
  async function start(kinds) {
    if (!choosing) enter(); choosing = null; panel.peek(false);
    const me = ++turn, { s } = st, ok = () => me === turn, mine = ROSTER.filter(b => kinds.includes(b.kind)).map(b => b.id), all = ROSTER.map(b => b.id), theirs = Array.from({ length: MATCH.bring }, () => all.splice(Math.floor(rand() * all.length), 1)[0]);
    rules.join(s, [mine, theirs]); pace(); panel.show(true); panel.round(s); score(); team(); refit(); Object.assign(world.get(TARGET), { z: 900, alpha: 0 });
    if (!told) { await scenes.opening(panel.homes()); if (!ok()) return; told = true; }
    await duel.bring(s.center); if (!ok()) return;
    while (!s.over) { await round(ok); if (!ok()) return; }
    clock.speed = 1; panel.end(s); await scenes.ending(panel.result(), s, rules.totals(s)); if (!ok()) return;
    for (const a of world.side(s.over === 'lost' ? 1 : 0)) world.perform(a, 'recover', { wait: false });
    beep(s.over === 'won' ? 'won' : 'lost'); panel.done(s);
  }
  function stop() { turn++; active = false; choosing = null; steps.skip(); placing = visiting = st = null; world.clear(); shot.clear(); shot.body = []; clean(); clock.speed = 1; panel.show(false); }

  const game = {
    get active() { return active; }, get state() { return st && { ...st, placing, visiting }; }, world, shot, scenes, panel, enter, start, leave() { told = false; stop(); },
    get started() { return !!st && !choosing && !st.s.over && (st.s.round > 1 || st.sides[0].length > 0); },
    // who plays is being chosen, and whether the map is being looked at meanwhile
    get choosing() { return !!choosing; }, get peeking() { return choosing === 'map'; },
    peek(on) { if (!choosing) return; choosing = on ? 'map' : 'squad'; beep('tap'); panel.peek(on); world.camera.insets = on ? panel.insets() : { top: 0, bottom: 0 }; },
    // which of two of the same kind goes first in this round, for the turn order
    get first() { return st ? st.s.round % 2 : 0; },
    refit() { stage.fit(); if (choosing !== 'squad') refit(); },
    // for the fingers, as in a fight. Whoever is on the map stays where it is
    get yours() { return !!(placing || visiting); }, get held() { return placing?.hand ?? null; }, own: () => null,
    // the button: do what the first tap showed
    begin() { if (visiting) decide(); else if (placing && placing.ready !== null) put(placing.ready); },
    pick(id) { if (!placing || !rules.rested(st.s, 0).includes(id) || st.sides[0].some(u => u.id === id)) return; placing.hand = id; beep('tap'); team(); look(); },
    tool(t) { if (!visiting) return; Object.assign(visiting, { tool: visiting.tool === t ? null : t, target: null, to: null }); beep('blip'); panel.kit(visiting, !!act()); look(); },
    // the first tap with a finger shows what it would do, and the second one does it. A mouse shows it on the way there
    choose(hex) {
      if (hex < 0) return; if (visiting) return point(hex); if (!placing) return;
      if (!stands(hex)) { const p = world.props.at(hex); if (p) p.jolt = 0.7; return; }
      if (hex === pointed() || hex === placing.ready) return put(hex);
      placing.ready = hex; beep('tap'); team(); look();
    },
    hover(hex) { if (!placing && !visiting) return false; if (hex >= 0) board.cursor = -1; if (hex !== board.hover) { board.hover = hex; look(); } return hex >= 0 && board.open; },
    // arrow keys walk a cursor over the map, as in a fight
    steer(key) {
      if (!placing && !visiting) return false;
      const { cols, rows, cells } = world.map; let p = board.cursor < 0 ? cells >> 1 : board.cursor, c = p % cols, r = Math.floor(p / cols);
      if (key === 'ArrowLeft') c--; else if (key === 'ArrowRight') c++; else if (key === 'ArrowUp') r--; else if (key === 'ArrowDown') r++; else if (key === 'Enter' || key === ' ') { game.choose(p); return true; } else return false;
      if (c >= 0 && c < cols && r >= 0 && r < rows) { board.cursor = r * cols + c; board.hover = -1; look(); }
      return true;
    },
    // another language
    words() { if (!st?.s.squads) return; for (const a of world.actors.values()) if (a.sign) a.name = text.SHORT[a.kind]; panel.words(); if (placing) team(); if (visiting) panel.kit(visiting, !!act()); },
    update(real) { fingers.update(); const dt = clock.tick(real); world.update(dt, real); shot.update(real); stage.draw(); },
  };
  const fingers = createFingers({ canvas, stage, camera: world.camera, layout: () => world.layout, game, cards: globalThis.document?.getElementById('six') });
  canvas.onkeydown = e => { if (game.steer(e.key)) e.preventDefault(); };
  return game;
}
