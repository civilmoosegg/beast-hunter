// The moments of the match that take the whole screen: what it is about, before the first one, how each round went, and how it ends.
// They run in real time, a tap skips them, and everything in them comes from the rules. They use the steps of a fight, see steps.js.
import { TUNE, KINDS, boost, kindOf, match as rules } from '../rules/index.js';
import { clamp, hump, mix, ease } from '../core/math.js';
import { bodyOf } from '../body/index.js';
import { Actor } from '../view/actor.js';
import { wreckOn, over as go } from '../view/wreck.js';
import { screen } from '../core/screen.js';
import { text } from '../text/index.js';
import { icon } from './icons.js';

const $ = id => document.getElementById(id), { MATCH } = rules;
const camp = (side, n = 0, heart = 0) => `<div class="camp${side ? ' foe' : ''}"><b class="who">${side ? text.UI.rival : text.UI.you}</b><span class="num">${n}</span><span class="heart">+${heart}</span></div>`;
const PINK = '#ff5fa8';

export function createMatchScenes({ steps, sound, portraits, calm }) {
  const beep = (name, power = 1) => sound.play(name, { power }), pop = (e, to = 1.4) => { if (e && !calm()) e.animate([{ scale: 1 }, { scale: to }, { scale: 1 }], { duration: 320, easing: 'ease-out' }); };

  // What it is about: everybody hits the dummy and that is points, bravery is points too, the dummy shoots and takes some away, and whoever has more wins.
  // Then both scores fly to where they are for the rest of it. homes: those two
  function opening(homes) {
    const g = $('clash'), DO = 40, FOE = 30, HEART = 6, T = { mine: 1.1, foe: 1.9, brave: 2.7, aims: 3.5, fires: 4.2, wins: 5.3 };
    g.innerHTML = `<div><h2>${text.MATCH.goal}</h2><canvas></canvas><ul>${[0, 1].map(side => `<li>${camp(side)}<strong>0</strong></li>`).join('')}</ul></div>`;
    const canvas = g.querySelector('canvas'), rows = [...g.querySelectorAll('li')], from = performance.now(), settings = { get: () => true }; let now = 0, frame, on = true;
    const some = (kind, side) => { const a = new Actor({ key: kind, kind, side }); a.threat = 1e4; return a; }, big = some('giant', 0), mine = some('restless', 0), foe = some('dominant', 1), sings = some('wary', 0), done = new Set();
    const clip = (a, name) => { const c = bodyOf(a.kind, true).shown.clips[name]; if (c) a.start(c); }, once = (at, then) => { if (now >= at && !done.has(then.name + at)) { done.add(then.name + at); then(); } };
    const ring = (ctx, x, y, color) => { ctx.beginPath(); ctx.ellipse(x, y, 64, 24, 0, 0, 7); ctx.fillStyle = color + '55'; ctx.fill(); ctx.lineWidth = 7; ctx.strokeStyle = color; ctx.stroke(); };
    const says = (ctx, x, y, t, color, since, size = 50) => { const k = (now - since) / 1.1; if (k < 0 || k > 1) return; ctx.save(); ctx.globalAlpha = Math.min(1, (1 - k) * 4); ctx.translate(x, y - 34 * ease.out(k)); const s = k < 0.12 ? mix(0.5, 1.15, k / 0.12) : 1; ctx.scale(s, s); ctx.font = `400 ${size}px "Alfa Slab One", Rockwell, serif`; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 12; ctx.strokeStyle = '#2a150b'; ctx.strokeText(t, 0, 0); ctx.fillStyle = color; ctx.fillText(t, 0, 0); ctx.restore(); };
    // it runs at the dummy and comes back
    const runs = (a, home, at, dir) => { const near = -dir * 120, k = now < at ? go(now, at - 0.45, at) ** 2 : 1 - go(now, at + 0.15, at + 0.75), x = mix(home, near, k); a.gait = (now > at - 0.45 && now < at) || (now > at + 0.15 && now < at + 0.75) ? { ...bodyOf(a.kind, true).shown.gaits[now < at ? 'charge' : 'walk'], beats: [] } : null; a.face = a.flip = dir; return x; };
    const draw = at => {
      if (!on) return; const t = Math.max(0, (at - from) / 1000), dt = Math.min(0.05, t - now); now = t;
      once(T.mine, function hit() { clip(big, 'hurt'); }); once(T.foe, function hit() { clip(big, 'hurt'); }); once(T.brave, function sing() { clip(sings, 'bellow'); }); once(T.aims, function aim() { clip(big, 'signal'); }); once(T.fires, function burn() { clip(mine, 'hurt'); mine.flash = 1; }); once(T.wins, function cheer() { clip(mine, 'recover'); clip(sings, 'recover'); });
      wreckOn(canvas, (ctx, w, h) => {
        const k = Math.min(h / 300, w / 990), ground = 250; ctx.translate(w / 2, h - 300 * k); ctx.scale(k, k);
        ctx.fillStyle = '#e0a02a'; ctx.beginPath(); ctx.ellipse(0, ground + 4, 470, 46, 0, 0, 7); ctx.fill();
        const all = [[big, 0, ground - 6], [sings, -395, ground - 24], [mine, runs(mine, -285, T.mine, 1), ground + 14], [foe, runs(foe, 300, T.foe, -1), ground + 10]];
        sings.face = sings.flip = 1;
        // the shot, from under the dummy to yours and beyond
        const lit = now > T.aims && now < T.fires, fire = (now - T.fires) / 0.5;
        if (lit || (fire >= 0 && fire < 1)) { const far = -470 * (lit ? 1 : clamp(fire * 3)); ctx.save(); ctx.globalAlpha = lit ? 0.5 : 1 - fire; ctx.fillStyle = fire >= 0 ? '#fff' : PINK; ctx.strokeStyle = PINK; ctx.lineWidth = lit ? 5 : 11; if (lit) ctx.setLineDash([20, 13]); ctx.beginPath(); ctx.rect(far, ground - 24, -far, 62); ctx.fill(); ctx.stroke(); ctx.restore(); }
        for (const [a, x, y] of all) { const f = a.foot(); a.px = a.gait ? 420 * dt * a.face : 0; a.x = 0; a.update(dt * 1000, settings, () => {}); ctx.save(); ctx.translate(x, y - f.y); if (a !== big) ring(ctx, 0, f.y, a.side ? '#ff7a5c' : '#ffffff'); a.drawShadow(ctx); a.draw(ctx); ctx.restore(); }
        says(ctx, 96, ground - 150, '+' + DO, '#fff', T.mine, 62); says(ctx, -96, ground - 150, '+' + FOE, '#ff8d6b', T.foe, 56); says(ctx, -395, ground - 130, '+' + HEART, '#ffd65c', T.brave); says(ctx, -285, ground - 110, `−${Math.round(MATCH.loses * 100)}%`, '#fff', T.fires);
      });
      frame = requestAnimationFrame(draw);
    };
    const part = (side, what) => rows[side].querySelector(what), write = (side, n, heart) => { part(side, '.num').textContent = n; part(side, '.heart').textContent = '+' + heart; part(side, 'strong').textContent = n + heart; };
    return steps.scene(async wait => {
      g.className = ''; g.hidden = false; frame = requestAnimationFrame(draw); beep('whoosh', 0.7); const end = () => steps.skip(), till = at => wait(Math.max(0, at * 1000 - (performance.now() - from)));
      await till(T.mine); beep('score', 0.8); beep('thud'); write(0, DO, 0); pop(part(0, '.num')); pop(part(0, 'strong'));
      await till(T.foe); beep('score', 0.6); beep('thud'); write(1, FOE, 0); pop(part(1, '.num')); pop(part(1, 'strong'));
      await till(T.brave); beep('bellow', 0.6); beep('coin', 0.7); write(0, DO, HEART); pop(part(0, '.heart'), 1.6); await wait(220); pop(part(0, 'strong'));
      await till(T.aims); beep('charged', 0.8); await till(T.fires); beep('taze'); beep('boom', 0.7); write(0, Math.round(DO * (1 - MATCH.loses)), HEART); rows[0].classList.add('cut'); pop(part(0, '.num'), 0.7);
      await till(T.wins); rows[0].classList.add('top'); rows[1].classList.add('low'); beep('eureka'); pop(part(0, 'strong'), 1.5); await wait(1000);
      g.classList.add('goes'); beep('whoosh', 0.5);
      rows.forEach((r, i) => { const e = r.firstChild, a = screen.box(e), to = screen.box(homes[i]); write(i, 0, 0); e.animate([{ transform: 'none' }, { transform: `translate(${to.left + to.width / 2 - a.left - a.width / 2}px,${to.top + to.height / 2 - a.top - a.height / 2}px) scale(${to.width / a.width})` }], { duration: calm() ? 1 : 520, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }); });
      await wait(530); end();
    }, () => { on = false; cancelAnimationFrame(frame); g.hidden = true; g.replaceChildren(); for (const e of homes) { e.classList.remove('here'); void e.offsetWidth; e.classList.add('here'); } }, true);
  }

  // How the round went: one bar where both scores push each other, blue from the left and red from the right, and under it who has played, with the round that took
  // out of them. How much of each score is bravery is in gold along the bottom, from its own wall, because nothing takes that away. s: the match after the round. sides: who was on the map
  function after(s, sides, { on, title }) {
    const b = $('band'), box = $('after'), { log, P } = s, [was, now] = [log.at(-2) ?? [0, 1].map(() => ({ score: 0, brave: 0 })), log.at(-1)], sum = r => r.score + r.brave, front = l => { const [x, y] = l.map(sum); return x + y ? clamp(x / (x + y), 0.14, 0.86) * 100 : 50; };
    const marks = (key, kind) => { const n = boost(kind, s.worked[key] || 0), food = s.food[key] || 0; return (food ? `<u class="ate">${icon('bait')}×${food + 1}</u>` : '') + (n ? `<u class="plate">${icon('hit')}+${n}</u>` : '') + (s.raging[key] ? `<u class="plate">${icon('restless')}</u>` : ''); };
    const cards = sides.map((l, side) => [...l].sort((x, y) => KINDS[kindOf(x.id)].order - KINDS[kindOf(y.id)].order).map(({ id }) => ({ kind: kindOf(id), left: TUNE.stay - s.streak[side][id], marks: marks(side + id, kindOf(id)) })));
    return steps.scene(async wait => {
      b.className = 'over'; b.innerHTML = `<div><i>${on}</i><b>${title}</b></div>`; b.hidden = false; beep('whoosh');
      const track = left => `<em>${Array.from({ length: TUNE.stay }, (_, n) => `<u class="${n < TUNE.stay - left - 1 ? 'out' : ''}"></u>`).join('')}${icon('rest')}</em>`;
      const half = (r, side) => `<div class="${side ? 'foe' : ''}"><i style="width:${sum(r) ? r.brave / sum(r) * 100 : 0}%"></i><strong>${sum(was[side])}</strong></div>`, made = (r, side) => `<p class="${side ? 'foe' : ''}"><b>+${r.did}</b>${r.brave > was[side].brave ? `<b class="heart">+${r.brave - was[side].brave}</b>` : ''}${r.lost ? `<b class="shot">−${r.lost}</b>` : ''}</p>`;
      box.className = ''; box.innerHTML = `<div><div class="push" style="--at:${front(was)}%">${now.map(half).join('')}<u></u></div><div class="made">${now.map(made).join('')}</div><div class="cast">${cards.map((l, side) => `<div class="${side ? 'foe' : ''}">${l.map(c => `<section><canvas></canvas>${track(c.left)}<p>${c.marks}</p></section>`).join('')}</div>`).join('')}</div></div>`; box.hidden = false;
      const list = box.firstChild, push = list.firstChild, parts = [...box.querySelectorAll('.cast>div')].map(d => [...d.children]); parts.forEach((l, side) => l.forEach((e, i) => portraits.show(e.firstChild, cards[side][i].kind, { flip: !!side, near: true })));
      await wait(380);
      const room = screen.h, high = b.offsetHeight, gap = Math.min(14, room * 0.02), y = Math.max(4, room * 0.5 - (high + gap + list.offsetHeight) / 2); b.style.top = y + high / 2 + 'px'; list.style.top = y + high + gap + 'px'; box.className = 'shown';
      await wait(330); push.style.setProperty('--at', front(now) + '%'); box.classList.add('grown'); beep('thud'); beep('score', 0.35 + 0.4 * clamp(Math.max(...now.map(r => r.did)) / 60));
      [...push.querySelectorAll('strong')].forEach((e, side) => { e.textContent = sum(now[side]); pop(e, 1.25); });
      // both teams at the same time, one after the other in each
      for (let i = 0; i < P.field; i++) { let tired = false; parts.forEach((l, side) => { const c = cards[side][i]; l[i].querySelectorAll('em u')[TUNE.stay - c.left - 1].className = 'spent'; if (!c.left) { tired = true; l[i].classList.add('tired'); portraits.show(l[i].firstChild, c.kind, { asleep: true, near: true }); } if (c.marks) l[i].classList.add('marked'); }); beep('tap', 0.9); if (tired) beep('breath'); await wait(160); }
      await wait(2100); b.classList.add('leaves'); box.classList.add('leaves'); await wait(200); steps.skip();
    }, () => { box.hidden = b.hidden = true; box.replaceChildren(); b.style.top = ''; }, true);
  }

  // The end: both bars fill round by round, first with what each team has done and the bravery it has won, and then with what the shot took, and the totals roll
  // until they stop. The bravery is against the wall, as in every round, so what a shot takes comes off the end.
  // el: where it goes. Once it has been seen, or skipped, everything is where it ends
  async function ending(el, s, totals) {
    const { log } = s, sum = r => r.score + r.brave, top = Math.max(...totals, ...log.flatMap(r => r.map(x => sum(x) + x.lost))), at = n => clamp(n / top) * 100, lanes = [...el.querySelectorAll('.lane')], find = (side, what) => lanes[side].querySelector(what), last = log.at(-1), before = (i, side) => (i ? log[i - 1][side] : { score: 0, brave: 0 });
    const fill = (side, n, brave) => { find(side, '.brave').style.width = at(brave) + '%'; find(side, '.fill').style.width = at(n) + '%'; }, put = [0, 0];
    // what happened in a round, under where the bar was by then. Never on top of the one before
    const mark = (side, i, r) => { const html = (r.fed ? `<u class="ate">${icon('bait')}</u>` : '') + (r.lost ? `<u class="shot">−${r.lost}</u>` : ''); if (!html) return; const box = find(side, '.marks'); box.insertAdjacentHTML('beforeend', `<i>${html}</i>`); const e = box.lastChild, half = e.offsetWidth / 2, x = Math.max(box.clientWidth * at((sum(before(i, side)) + sum(r)) / 2) / 100, put[side] + half); e.style.left = x + 'px'; put[side] = x + half + 6; };
    const flies = (side, t, n, how = '') => { const e = document.createElement('em'); e.className = how; e.textContent = t; e.style.left = clamp(at(n), 4, 94) + '%'; find(side, '.bar').append(e); };
    const final = () => { for (const side of [0, 1]) { put[side] = 0; find(side, '.marks').replaceChildren(); log.forEach((r, i) => mark(side, i, r[side])); fill(side, last[side].score, last[side].brave); find(side, '.bar').querySelectorAll('em').forEach(e => e.remove()); } el.classList.add('rolled'); };
    el.classList.remove('rolled'); for (const side of [0, 1]) fill(side, 0, 0);
    await steps.scene(async wait => {
      await wait(450);
      for (const [i, r] of log.entries()) {
        let won = false; for (const side of [0, 1]) { const { score, lost, did, brave } = r[side], more = brave - before(i, side).brave; fill(side, score + lost, brave); flies(side, '+' + did, sum(r[side]) + lost); if (more) { won = true; flies(side, '+' + more, brave / 2, 'heart'); } } beep('score', 0.2 + 0.1 * i); beep('whoosh', 0.3); if (won) beep('coin', 0.5); await wait(520);
        let shot = false; for (const side of [0, 1]) { const x = r[side]; mark(side, i, x); if (x.lost) { shot = true; fill(side, x.score, x.brave); flies(side, '−' + x.lost, sum(x), 'cut'); } } if (shot) beep('taze', 0.5); await wait(shot ? 430 : 170);
      }
      await wait(250); el.classList.add('rolled'); beep('drums', 0.8); if (!calm()) { for (let i = 0; i < 17; i++) { beep('tap', 0.35 + i * 0.03); await wait(50 + i * 9); } } beep('boom', 0.9); await wait(250); steps.skip();
    }, () => {}, true);
    final();
  }
  for (const id of ['clash', 'after', 'outcome']) $(id).onpointerdown = () => steps.skip();
  return { opening, after, ending };
}
