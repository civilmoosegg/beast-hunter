// What announces each step of a fight: the goal, a band with the name of the step that crosses the screen, and what a round leaves behind.
// It runs in real time, whatever the speed of the fight. A tap skips it, and it never decides anything.
import { TUNE, breaksIn, boost, kindOf, roundsLeft } from '../rules/index.js';
import { text, letter } from '../text/index.js';
import { icon } from './icons.js';
import { screen } from '../core/screen.js';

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

  for (const id of ['band', 'goal', 'review']) $(id).onpointerdown = () => over?.();
  return {
    band, goal, review,
    // whether it covers the screen, and nothing else can be done until it ends
    get covers() { return !$('goal').hidden || !$('review').hidden; },
    skip() { over?.(); },
    // for whoever turns the clock by hand: nothing is announced
    set off(v) { off = v; over?.(); },
  };
}
