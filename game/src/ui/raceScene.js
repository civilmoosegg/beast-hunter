// What the bison run is about, before the first run, without words but for its goal: two bison under their ships, grass speeds yours up,
// a bramble stops the rival's, and the one that gets round three times first wins. It runs in real time, and a tap or a key skips it.
import { Actor } from '../view/actor.js';
import { bodyOf } from '../body/index.js';
import { drawShip, RIVAL } from '../view/visitor.js';
import { wreckOn, over as go } from '../view/wreck.js';
import { stamp } from '../view/stamp.js';
import { GRASS } from '../view/things/meadow.js';
import { BRAMBLES } from '../view/things/brambles.js';
import { clamp, mix } from '../core/math.js';
import { text } from '../text/index.js';

const LAPS = 3, T = { grass: 0.9, bramble: 2, win: 4.2, ends: 5.4 };
const GRASSES = [GRASS.tall(14), GRASS.tall(3), GRASS.tall(14)];

// mine: the bison the player has chosen. Returns once it is over, or skipped
export function raceScene({ mine, sound }) {
  const box = document.createElement('div'); box.id = 'about-race'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', text.RACE.goal);
  box.innerHTML = `<h2>${text.RACE.goal}</h2><canvas></canvas>`; document.body.append(box);
  const canvas = box.querySelector('canvas'), settings = { get: () => true }, quiet = () => {}, from = performance.now();
  const runners = [1, 0].map(side => { const a = new Actor({ key: 'r' + side, kind: mine, side }); a.threat = 1e4; a.face = a.flip = 1; return a; });      // the rival's first: it is higher up
  const { charge } = bodyOf(mine, true).shown.gaits;
  let now = 0, frame, done, timers = [];
  // how far round each one is, in laps: yours gets ahead on the grass, and the rival stops at the bramble
  const ran = [t => (t < T.bramble + 0.35 ? t * 0.62 : t < T.bramble + 1.5 ? (T.bramble + 0.35) * 0.62 : (T.bramble + 0.35) * 0.62 + (t - T.bramble - 1.5) * 0.55),
    t => (t < T.grass + 0.4 ? t * 0.6 : (T.grass + 0.4) * 0.6 + (t - T.grass - 0.4) * ((LAPS - (T.grass + 0.4) * 0.6) / (T.win - T.grass - 0.4)))];
  const draw = at => {
    const t = Math.max(0, (at - from) / 1000), dt = Math.min(0.05, t - now); now = t;
    wreckOn(canvas, (ctx, w, h) => {
      const k = Math.min(h / 300, w / 760); ctx.translate((w - 760 * k) / 2, (h - 300 * k) / 2); ctx.scale(k, k);
      runners.forEach((a, i) => {
        const yours = i === 1, y = yours ? 235 : 95, laps = Math.min(LAPS, ran[i](t)), stuck = !yours && t > T.bramble + 0.35 && t < T.bramble + 1.5;
        // the track, and the line they are after at its end
        ctx.fillStyle = '#e8aa2e'; ctx.beginPath(); ctx.roundRect(20, y - 6, 720, 56, 28); ctx.fill();
        for (let r = 0; r < 7; r++) for (let c = 0; c < 2; c++) { ctx.fillStyle = (r + c) % 2 ? '#2a150b' : '#fff'; ctx.fillRect(690 + c * 9, y - 6 + r * 8, 9, 8); }
        // grass grows ahead of yours
        if (yours) for (let n = 0; n < 7; n++) { const grown = go(t, T.grass + n * 0.09, T.grass + 0.3 + n * 0.09); if (!grown) continue; ctx.save(); ctx.translate(215 + n * 66, y + 30); ctx.scale(grown * 0.7, grown * 0.7); stamp(ctx, GRASSES[n % 3], [70, 70, 98, 36]); ctx.restore(); }
        // one that has got round starts over on the left
        const x = 90 + (laps >= LAPS ? 1 : laps % 1) * 560;
        a.gait = stuck || laps >= LAPS ? null : { ...charge, beats: [] }; a.px = a.gait ? 420 * dt : 0; a.x = 0; a.update(dt * 1000, settings, quiet);
        const f = a.foot(); ctx.save(); ctx.translate(x, y + 26); ctx.scale(0.66, 0.66); ctx.translate(0, -f.y); a.drawShadow(ctx); a.draw(ctx); ctx.restore();
        ctx.save(); ctx.translate(x - 10, y - 62); ctx.scale(0.55, 0.55); drawShip(ctx, { t, look: { x: 0.8, y: 0.6 }, mood: t > T.win ? (yours ? 1 : -1) : stuck ? -1 : 0, ...(!yours && { coat: RIVAL }) }); ctx.restore();
        // the rounds each one has done
        for (let n = 0; n < LAPS; n++) { ctx.beginPath(); ctx.arc(30 + n * 26, y - 34, 9, 0, 7); ctx.fillStyle = n < Math.floor(laps) ? (yours ? '#74f1ff' : '#ff7a5c') : '#ffffff30'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = '#fff3d6'; ctx.stroke(); }
      });
      // the bramble falls on the rival's line, where it is about to be
      const fall = go(t, T.bramble, T.bramble + 0.35);
      if (t > T.bramble && t < T.bramble + 1.5) { const x = 90 + (ran[0](T.bramble + 0.4) % 1) * 560 + 55; ctx.save(); ctx.translate(x, mix(-20, 118, clamp(fall))); ctx.rotate((1 - fall) * 5); ctx.scale(0.9, 0.9); stamp(ctx, BRAMBLES[0].draw, BRAMBLES[0].box); ctx.restore(); }
    });
    frame = requestAnimationFrame(draw);
  };
  const skip = () => {
    if (!done) return; const end = done; done = null;
    cancelAnimationFrame(frame); timers.forEach(clearTimeout); removeEventListener('keydown', key, { capture: true }); box.remove(); end();
  };
  const key = e => { if (['Enter', ' ', 'Escape'].includes(e.key)) { e.preventDefault(); e.stopImmediatePropagation(); skip(); } };
  return new Promise(resolve => {
    done = resolve; box.onpointerdown = skip; addEventListener('keydown', key, { capture: true });
    const beep = (s, name, power = 1) => timers.push(setTimeout(() => sound.play(name, { power }), s * 1000));
    beep(0, 'whoosh', 0.7); beep(T.grass, 'rustle'); beep(T.grass + 0.4, 'whoosh', 0.5); beep(T.bramble + 0.35, 'thud'); beep(T.win, 'eureka');
    timers.push(setTimeout(skip, T.ends * 1000)); frame = requestAnimationFrame(draw);
  });
}
