// What announces each step of a fight: the goal, a band with the name of the step that crosses the screen, and what a round leaves behind.
// It runs in real time, whatever the speed of the fight. A tap skips it, and it never decides anything.
import { TUNE, breaksIn, boost, kindOf, roundsLeft } from '../rules/index.js';
import { text, letter } from '../text/index.js';
import { icon } from './icons.js';
import { screen } from '../core/screen.js';
import { bodyOf } from '../body/index.js';
import { Actor } from '../view/actor.js';
import { drawWalker } from '../view/visitor.js';
import { drawWreck, over as go, wreckOn } from '../view/wreck.js';

const $ = id => document.getElementById(id);

export function createSteps({ sound, portraits, calm }) {
  let over = null, off = false;      // what ends the one being shown right now, and whether they are all skipped before they start
  const beep = (name, power = 1) => sound.play(name, { power });
  // One at a time. play gets wait(ms), which never comes back once it has been skipped, and end(). clean leaves the screen as it was, always before the next one
  function scene(play, clean) {
    over?.();
    if (off) return Promise.resolve();
    return new Promise(done => {
      const timers = [], end = () => { if (over !== end) return; over = null; timers.forEach(clearTimeout); clean(); done(); };
      over = end;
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
    const g = $('goal'), top = TUNE.start[1], home = $('p1');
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

  // What a stampede is about, without words: the ship is broken, its pilot gets out, the herd goes by again and again while its bar fills up, and then it can leave.
  // Then the bar flies to where it is for the rest of it. home: that bar
  function mission(home) {
    const g = $('task');
    g.innerHTML = `<div id="need"><h2>${text.STAMPEDE.goal}</h2><canvas></canvas><div class="side ship"><b class="who">${text.STAMPEDE.ship}</b><div class="bar"><i></i></div></div></div>`;
    const canvas = g.querySelector('canvas'), box = g.querySelector('.side'), fill = g.querySelector('.bar i'), RUNS = [1.15, 1.95, 2.75], herd = RUNS.map(() => new Actor({ key: 'x', kind: 'restless', side: 1 })), from = performance.now(); let now = 0, frame, on = true;
    const settings = { get: () => true }, { charge } = bodyOf('restless', true).shown.gaits;
    const draw = at => {
      if (!on) return; const t = (at - from) / 1000, dt = Math.max(0, Math.min(0.05, t - now)); now = Math.max(0, t);
      const done = RUNS.filter(r => now > r + 0.5).length, fixed = now > 3.35 ? 1 : done * 0.27, hit = Math.max(0, ...[...RUNS.map(r => r + 0.5), 3.35].map(r => (now > r ? 1 - (now - r) / 0.5 : 0)));
      wreckOn(canvas, (ctx, w, h) => {
        const k = Math.min(h / 190, w / 520), leaves = go(now, 3.5, 4), out = go(now, 0.45, 0.95), x = w / 2 - 95 * k * (1 - go(now, 3.35, 3.6)), y = h * 0.62;
        // they go by behind it
        herd.forEach((a, i) => { const q = (now - RUNS[i]) / 0.85; if (q < 0 || q > 1) return; ctx.save(); ctx.translate(w * (1.25 - 1.5 * q), y - 30 * k); ctx.scale(k * 0.95, k * 0.95); a.face = a.flip = -1; a.gait = { ...charge, beats: [] }; a.px = a.x; a.x = 0; a.px = w * 1.5 * dt / 0.85 / k; a.update(dt * 1000, settings, () => {}); a.y = 0; a.drawShadow(ctx); a.draw(ctx); ctx.restore(); });
        ctx.save(); ctx.translate(x, y - leaves * 26 * k); ctx.scale(k * 1.15, k * 1.15); drawWreck(ctx, { t: now, fixed, jolt: calm() ? 0 : Math.min(1, hit), calm: calm() }); ctx.restore();
        ctx.save(); const hop = Math.sin(out * Math.PI) * 60; ctx.translate(x + (15 + 150 * out) * k, y + (-14 * (1 - out) + 4 - hop) * k); ctx.scale(k * 0.95 * Math.max(0.01, out), k * 0.95 * Math.max(0.01, out)); drawWalker(ctx, { t: now, look: { x: -0.9, y: 0.1 }, side: -1, mood: fixed === 1 ? 1 : 0, lit: Math.min(1, hit) }); ctx.restore();
      });
      frame = requestAnimationFrame(draw);
    };
    return scene(async (wait, end) => {
      g.className = ''; g.hidden = false; fill.style.width = '0'; frame = requestAnimationFrame(draw); beep('crack', 0.8); beep('thud', 0.7);
      await wait(500); beep('whoosh', 0.6); await wait(600);
      for (const i of RUNS.keys()) { beep('rumble', 0.7); await wait(550); fill.style.width = (i + 1) * 27 + '%'; beep('block', 0.5); await wait(250); }
      fill.style.width = '100%'; beep('eureka'); box.classList.add('whole'); await wait(850);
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
    band, goal, mission, review,
    // whether it covers the screen, and nothing else can be done until it ends
    get covers() { return !$('goal').hidden || !$('task').hidden || !$('review').hidden; },
    skip() { over?.(); },
    // for whoever turns the clock by hand: nothing is announced
    set off(v) { off = v; over?.(); },
  };
}
