// What announces each step of a fight: the goal, and a band with the name of the step that crosses the screen.
// It runs in real time, whatever the speed of the fight. A tap skips it, and it never decides anything.
import { TUNE } from '../rules/index.js';
import { text } from '../text/index.js';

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

  // look: whose step it is, 'place', 'fight' or 'turn', which decides its colors. sub: a smaller line under the name. ms: how long it lasts
  function band(look, { title, sub = '', ms, sound: name }) {
    const b = $('band');
    return scene(async (wait, end) => {
      b.className = look; b.style.setProperty('--ms', ms + 'ms'); b.innerHTML = `<div><b>${title}</b>${sub && `<span>${sub}</span>`}</div>`;
      b.hidden = false; if (name) beep(name); await wait(ms); end();
    }, () => { b.hidden = true; });
  }

  // The goal, without words: their bravery runs out, one of yours takes a dot away with a big hit, and when all of them are gone so is the herd.
  // Then their bar flies to where it is for the rest of the fight.
  function goal() {
    const g = $('goal'), top = TUNE.start[1], home = $('p1');
    g.innerHTML = `<div id="aim"><h2>${text.GOAL.title}</h2><div id="arena"><canvas class="runner"></canvas><span class="herd">${'<canvas></canvas>'.repeat(3)}</span></div>
      <div class="side wild"><b class="who">${text.UI.herd}</b><span class="num"></span><div class="bar"><i class="ghost"></i><i></i></div><span class="pips">${'<i></i>'.repeat(TUNE.breaks[1])}</span></div></div>`;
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
      const to = home.getBoundingClientRect(), from = box.getBoundingClientRect();
      g.classList.add('goes'); beep('whoosh', 0.5);
      box.animate([{ transform: 'none' }, { transform: `translate(${to.left + to.width / 2 - from.left - from.width / 2}px,${to.top + to.height / 2 - from.top - from.height / 2}px) scale(${to.width / from.width})` }], { duration: calm() ? 1 : 420, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' });
      await wait(430); end();
    }, () => { g.hidden = true; g.replaceChildren(); home.classList.remove('hit', 'gain'); void home.offsetWidth; home.classList.add('gain'); });
  }

  for (const id of ['band', 'goal']) $(id).onpointerdown = () => over?.();
  return {
    band, goal,
    // whether it covers the screen, and nothing else can be done until it ends
    get covers() { return !$('goal').hidden; },
    skip() { over?.(); },
    // for whoever turns the clock by hand: nothing is announced
    set off(v) { off = v; over?.(); },
  };
}
