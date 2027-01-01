// What announces each step of a fight: the goal, a band with the name of the step that crosses the screen, and what a round leaves behind.
// It runs in real time, whatever the speed of the fight. A tap skips it, and it never decides anything.
import { TUNE, bravery, breaksIn, boost, kindOf, roundsLeft } from '../rules/index.js';
import { text, letter } from '../text/index.js';
import { icon } from './icons.js';
import { screen } from '../core/screen.js';
import { bodyOf } from '../body/index.js';
import { Actor } from '../view/actor.js';
import { GLOW, drawWalker } from '../view/visitor.js';
import { drawWreck, over as go, wreckOn } from '../view/wreck.js';

const $ = id => document.getElementById(id);

export function createSteps({ sound, portraits, calm }) {
  let over = null, off = false, whole = false;      // what ends the one being shown right now, whether they are all skipped before they start, and whether it covers the screen
  const beep = (name, power = 1) => sound.play(name, { power });
  // One at a time. play gets wait(ms), which never comes back once it has been skipped, and end(). clean leaves the screen as it was, always before the next one. all: it covers the screen
  function scene(play, clean, all = false) {
    over?.();
    if (off) return Promise.resolve();
    return new Promise(done => {
      const timers = [], end = () => { if (over !== end) return; over = null; whole = false; timers.forEach(clearTimeout); clean(); done(); };
      over = end; whole = all;
      play(ms => new Promise(r => timers.push(setTimeout(r, ms))), end);
    });
  }

  // look: whose step it is, 'place', 'fight' or 'turn', which decides its colors. hard: it beats with the drums. on and sub: smaller lines over and under the name. ms: how long it lasts
  function band(look, { title, on = '', sub = '', ms, sound: name, hard = false }) {
    const b = $('band');
    return scene(async (wait, end) => {
      b.className = look + (hard ? ' hard' : ''); b.style.setProperty('--ms', ms + 'ms'); b.innerHTML = `<div>${on && `<i>${on}</i>`}<b>${title}</b>${sub && `<span>${sub}</span>`}</div>`;
      b.hidden = false; if (name) beep(name); await wait(ms); end();
    }, () => { b.hidden = true; });
  }

  // The goal, without words: their bravery runs out, one of yours takes a dot away with a big hit, and when all of them are gone so is the herd.
  // Then their bar flies to where it is for the rest of the fight.
  function goal(area) {
    const g = $('goal'), top = bravery(area, 'start', 1), home = $('p1');
    g.innerHTML = `<div id="aim"><h2>${text.GOAL.title}</h2><div id="arena"><canvas class="runner"></canvas><span class="herd">${'<canvas></canvas>'.repeat(3)}</span></div>
      <div class="side wild"><b class="who">${text.UI.herd}</b><span class="num"></span><div class="bar"><i class="ghost"></i><i></i></div><span class="pips">${'<i></i>'.repeat(breaksIn(area)[1])}</span></div></div>`;
    const all = s => [...g.querySelectorAll(s)], [box] = all('.side'), [num] = all('.num'), [runner] = all('.runner'), herd = all('.herd canvas'), dots = all('.pips i');
    const level = n => { num.textContent = n; all('.bar i').forEach(b => { b.style.width = n / top * 100 + '%'; }); };
    const jolt = (e, far) => { if (!calm()) e.animate([{ transform: 'none' }, { transform: `translate(${far}px,${-far / 3}px)` }, { transform: `translate(${-far * 0.7}px,${far / 4}px)` }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); };
    return scene(async (wait, end) => {
      g.className = ''; g.hidden = false; level(top);
      portraits.act(runner, 'restless', 'charge', { mine: true }); herd.forEach(c => portraits.show(c, 'restless', { wild: true }));
      beep('whoosh', 0.7); await wait(850);
      for (const [i, k] of [0.7, 0.4, 0.17].entries()) { level(Math.round(top * k)); box.classList.toggle('low', i === 2); beep('thud', 0.45); jolt(box, 6); jolt(herd[i], 9); await wait(330); }
      await wait(220);
      beep('whoosh'); runner.classList.add('runs'); await wait(330);
      level(0); beep('boom'); beep('thud'); beep('crack', 0.8); g.classList.add('broke'); jolt($('aim'), 20); dots[0].className = 'now';
      herd.forEach((c, i) => { c.style.animationDelay = i * 45 + 'ms'; c.classList.add('flees'); });
      await wait(820);
      for (const d of dots.slice(1)) { d.className = 'now'; beep('thud', 0.6); jolt(box, 8); await wait(210); }
      await wait(620);
      const to = screen.box(home), from = screen.box(box);
      g.classList.add('goes'); beep('whoosh', 0.5);
      box.animate([{ transform: 'none' }, { transform: `translate(${to.left + to.width / 2 - from.left - from.width / 2}px,${to.top + to.height / 2 - from.top - from.height / 2}px) scale(${to.width / from.width})` }], { duration: calm() ? 1 : 420, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
      await wait(430); end();
    }, () => { g.hidden = true; g.replaceChildren(); home.classList.remove('hit', 'gain'); void home.offsetWidth; home.classList.add('gain'); });
  }

  // What a stampede is about, without words. Two places at the same time: far away the herd runs through yours, again and again, and here the alien fixes the ship
  // with its tool until it works. Then the bar flies to where it is for the rest of it. home: that bar
  function mission(home) {
    const g = $('task'), FIXES = [1.3, 1.9, 2.5, 3.1, 3.7], DONE = FIXES.at(-1);
    g.innerHTML = `<div id="need"><h2>${text.STAMPEDE.goal}</h2><canvas class="far"></canvas><canvas class="near"></canvas><div class="side ship"><b class="who">${text.STAMPEDE.ship}</b><div class="bar"><i></i></div></div></div>`;
    const [far, near] = g.querySelectorAll('canvas'), box = g.querySelector('.side'), fill = g.querySelector('.bar i'), from = performance.now(); let now = 0, frame, on = true;
    const settings = { get: () => true }, { charge } = bodyOf('restless', true).shown.gaits, quiet = () => {}, some = (kind, side) => new Actor({ key: 'x', kind, side });
    const herd = Array.from({ length: 16 }, (_, i) => ({ a: some('restless', 1), at: i * 95 + (i % 3) * 22, row: [0, 2, 1][i % 3] })), yours = ['wary', 'nimble', 'dominant'].map(kind => some(kind, 0));
    const put = (ctx, a, x, y, k) => { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); if (!a.side) { ctx.beginPath(); ctx.ellipse(0, a.foot().y, 62, 24, 0, 0, Math.PI * 2); ctx.fillStyle = '#ffffff70'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = '#fff'; ctx.stroke(); } a.drawShadow(ctx); a.draw(ctx); ctx.restore(); };
    const draw = at => {
      if (!on) return; const t = Math.max(0, (at - from) / 1000), dt = Math.min(0.05, t - now); now = t;
      const fixed = FIXES.filter(r => now > r).length / FIXES.length, hit = Math.max(0, ...FIXES.map(r => (now > r ? 1 - (now - r) / 0.45 : 0)));
      // the field: they never stop coming, and yours hop out of their way
      wreckOn(far, (ctx, w, h) => {
        const k = h / 150, run = now * 620 - 250, long = herd.length * 95 + 60;
        for (const [i, a] of yours.entries()) { a.face = a.flip = 1; a.update(dt * 1000, settings, quiet); a.z = calm() ? 0 : Math.max(0, Math.sin(now * 5.2 + i * 2.1)) * 26; }
        const all = [...herd.map(o => { const x = w / k + 80 - ((run - o.at) % long + long) % long; o.a.face = o.a.flip = -1; o.a.gait = { ...charge, beats: [] }; o.a.px = 620 * dt; o.a.x = 0; o.a.update(dt * 1000, settings, quiet); return { a: o.a, x: run < o.at ? -999 : x, y: 62 + o.row * 27 }; }), ...yours.map((a, i) => ({ a, x: w / k / 2 + (i - 1) * 105, y: 76 + (i % 2) * 27 }))];
        for (const o of all.sort((p, q) => p.y - q.y)) put(ctx, o.a, o.x * k, o.y * k, k * 0.62);
      });
      wreckOn(near, (ctx, w, h) => {
        const k = Math.min(h / 165, w / 520), leaves = go(now, DONE + 0.15, DONE + 0.7), out = go(now, 0.45, 0.95), x = w / 2 - 95 * k, y = h * 0.56, hand = { x: x + 118 * k, y: y + 9 * k };
        // from the tool in its hand to the ship
        if (out === 1 && fixed < 1) { const beat = 0.55 + 0.45 * Math.sin(now * 23); ctx.save(); ctx.lineCap = 'round'; for (const [wide, color] of [[13 * k, GLOW + '55'], [4.5 * k, '#fff']]) { ctx.lineWidth = wide * (0.7 + 0.3 * beat); ctx.strokeStyle = color; ctx.beginPath(); ctx.moveTo(hand.x, hand.y); ctx.lineTo(x + 58 * k, y - 4 * k); ctx.stroke(); } ctx.restore(); }
        ctx.save(); ctx.translate(x, y - leaves * 26 * k); ctx.scale(k * 1.15, k * 1.15); drawWreck(ctx, { t: now, fixed, jolt: calm() ? 0 : Math.min(1, hit) * 0.6, calm: true }); ctx.restore();
        const hop = Math.sin(out * Math.PI) * 60, size = k * 0.95 * Math.max(0.01, out); ctx.save(); ctx.translate(x + (15 + 150 * out) * k, y + (-14 * (1 - out) + 4 - hop) * k); ctx.scale(size, size); drawWalker(ctx, { t: now, look: { x: -0.9, y: 0.1 }, side: -1, mood: fixed === 1 ? 1 : 0, lit: out === 1 && fixed < 1 ? 1 : 0 }); ctx.restore();
      });
      frame = requestAnimationFrame(draw);
    };
    return scene(async (wait, end) => {
      g.className = ''; g.hidden = false; fill.style.width = '0'; frame = requestAnimationFrame(draw); beep('crack', 0.8); beep('thud', 0.7);
      beep('herd', 0.5); beep('rumble', 0.6); await wait(500); beep('whoosh', 0.6); await wait(FIXES[0] * 1000 - 500);
      for (const i of FIXES.keys()) { fill.style.width = (i + 1) / FIXES.length * 100 + '%'; beep('block', 0.5); if (i % 2) beep('rumble', 0.5); if (i < FIXES.length - 1) await wait((FIXES[i + 1] - FIXES[i]) * 1000); }
      beep('eureka'); box.classList.add('whole'); await wait(950);
      const to = screen.box(home), at = screen.box(box); fill.style.width = '0'; g.classList.add('goes'); beep('whoosh', 0.5);
      box.animate([{ transform: 'none' }, { transform: `translate(${to.left + to.width / 2 - at.left - at.width / 2}px,${to.top + to.height / 2 - at.top - at.height / 2}px) scale(${to.width / at.width})` }], { duration: calm() ? 1 : 420, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
      await wait(430); end();
    }, () => { on = false; cancelAnimationFrame(frame); g.hidden = true; g.replaceChildren(); home.classList.remove('gain'); void home.offsetWidth; home.classList.add('gain'); });
  }

  // A round is over: the band comes in, moves up a little, and under it drops a card for each of yours, with the round it has just used, whether it rests now,
  // and what it takes to the next round. Of the wild ones, only those that are certain: a mark on any other would say what it is.
  // s: the fight after the round. mine: the keys of yours that played
  function review(s, mine, { on, title, sound: name = 'whoosh' }) {
    const b = $('band'), box = $('review'), stay = TUNE.stay;
    const marks = (key, kind) => { const n = boost(kind, s.worked[key] || 0), far = s.span[key] || 0; return (n ? `<u class="plate">${icon('hit')}+${n}</u>` : '') + (s.raging[key] ? `<u class="plate">${icon('restless')}</u>` : '') + (far ? `<i class="stride">${far > 0 ? '»+' + far : '«−' + -far}</i>` : ''); };
    const cards = [...mine.map(key => ({ key, kind: kindOf(key), left: roundsLeft(s, key) })), ...s.wild.filter(w => s.known[w.key]).map(w => ({ key: w.key, kind: w.kind, wild: true }))].map(c => ({ ...c, marks: marks(c.key, c.kind) })).filter(c => !c.wild || c.marks);
    return scene(async (wait, end) => {
      b.className = 'over'; b.innerHTML = `<div><i>${on}</i><b>${title}</b></div>`; b.hidden = false; beep(name);
      const track = left => `<em>${Array.from({ length: stay }, (_, n) => `<u class="${n < stay - left - 1 ? 'out' : ''}"></u>`).join('')}${icon('rest')}</em>`;
      box.className = ''; box.innerHTML = `<div>${cards.map((c, i) => `<section class="${c.wild ? 'wild' : ''}" style="--at:${i * 70}ms"><canvas></canvas>${c.wild ? `<b>${letter(c.key)}</b>` : track(c.left)}<p>${c.marks}</p></section>`).join('')}</div>`; box.hidden = false;
      const list = box.firstChild, all = [...list.children]; all.forEach((e, i) => portraits.show(e.firstChild, cards[i].kind, { flip: !!cards[i].wild, near: true }));
      await wait(760);
      // the two of them, around the middle
      const room = $('hud').clientHeight, high = b.offsetHeight, gap = Math.min(16, room * 0.02), top = Math.max(6, room * 0.47 - (high + gap + list.offsetHeight) / 2);
      b.style.top = top + high / 2 + 'px'; list.style.top = top + high + gap + 'px'; box.className = 'shown';
      await wait(480);
      for (const [i, { wild, left, kind }] of cards.entries()) if (!wild) {
        all[i].querySelectorAll('em u')[stay - left - 1].className = 'spent'; beep('tap', 0.9);
        if (!left) { await wait(180); all[i].classList.add('tired'); portraits.show(all[i].firstChild, kind, { asleep: true, near: true }); beep('breath'); await wait(120); }
        await wait(170);
      }
      await wait(80);
      for (const [i, c] of cards.entries()) if (c.marks) { all[i].classList.add('marked'); beep('stomp', 0.8); await wait(200); }
      await wait(950);
      b.classList.add('leaves'); box.classList.add('leaves'); await wait(260); end();
    }, () => { box.hidden = b.hidden = true; box.replaceChildren(); b.style.top = ''; });
  }

  for (const id of ['band', 'goal', 'task', 'review']) $(id).onpointerdown = () => over?.();
  return {
    band, goal, mission, review, scene,
    // whether it covers the screen, and nothing else can be done until it ends
    get covers() { return whole || !$('goal').hidden || !$('task').hidden || !$('review').hidden; },
    skip() { over?.(); },
    // for whoever turns the clock by hand: nothing is announced
    set off(v) { off = v; over?.(); },
  };
}
