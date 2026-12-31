// Control test: digging the next burrow for a prairie dog. It runs underground while its air lasts, and comes up where you dug.
// circles: draw two rounds with your finger. hold: press and stay, and any scribble makes it faster.
import { SLANT, TAU, ME, clamp, mix } from './scene.js';
import { plant, WIDE } from './rules.js';

const LONG = 4200, SPEED = 300, AIR = 2.3, HOLD = 0.85, ROUNDS = 2, GRACE = 1;

export function createDigCourse({ scene, how, rnd, on }) {
  const solids = plant(LONG, 9, rnd).filter(s => s.x > 500).map(s => ({ ...s, kind: 'boulder' }));
  const dog = { x: 60, y: WIDE / 2, phase: 'up', t: 0.3, air: 1, to: null };
  let a, holes = [], dig = null, pressed = false, time = 0, lost = 0, waited = 0, begun = false, over = false, t = 0, trail = 0;
  const hole = (x, y, extra) => ({ kind: 'burrow', x, y: y * SLANT, gy: y, z: 0, jolt: 0, dir: 1, phase: 0, stir: 500, fade: 1, of: {}, ...extra });
  const free = p => p.x > dog.x + 40 && p.y > 0 && p.y < WIDE && holes.length < 2 && !solids.some(s => Math.hypot(s.x - p.x, s.y - p.y) < 78);

  function done() {
    const h = hole(dig.x, dig.y); holes.push(h); scene.props.push(h); scene.fx.dirt(h.x, h.y + 10, { n: 14 }); scene.fx.ring(h.x, h.y + 10, { color: ME.glow, size: 80 }); scene.play('charged', h.x, 0.5); dig = null;
  }
  function give() { if (dig && dig.work > 0.08) { lost++; scene.play('back', dig.x, 0.6); on.lost(lost); } dig = null; }

  return {
    start() {
      scene.course({
        long: LONG, solids,
        ground(ctx) {
          // as far as its air takes it
          if (!over) { const r = (dog.phase === 'under' ? dog.air : 1) * AIR * SPEED; ctx.save(); ctx.strokeStyle = '#fff'; ctx.globalAlpha = 0.75; ctx.lineWidth = 6; ctx.setLineDash([4, 16]); ctx.lineCap = 'round'; ctx.beginPath(); ctx.rect(dog.x, -24, 4000, WIDE * SLANT + 48); ctx.clip(); ctx.beginPath(); ctx.ellipse(dog.x, dog.y * SLANT, r, r * SLANT, 0, 0, TAU); ctx.stroke(); ctx.restore(); }
          if (dog.phase === 'under') { const y = dog.y * SLANT + 12; ctx.fillStyle = '#b9731c'; ctx.beginPath(); ctx.ellipse(dog.x, y, 40, 16, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#dc9d3c'; ctx.beginPath(); ctx.ellipse(dog.x - 3, y - 6, 30, 11, 0, 0, TAU); ctx.fill(); }
          if (dig) { ctx.fillStyle = '#8a4f16'; ctx.globalAlpha = 0.35 + 0.5 * dig.work; ctx.beginPath(); ctx.ellipse(dig.x, dig.y * SLANT + 12, 12 + 26 * dig.work, 5 + 11 * dig.work, 0, 0, TAU); ctx.fill(); ctx.globalAlpha = 1; }
        },
        foreground(ctx) {
          if (dog.phase !== 'under') return; const y = dog.y * SLANT - 34; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.strokeStyle = '#2a150b'; ctx.beginPath(); ctx.arc(dog.x, y, 17, 0, TAU); ctx.stroke();
          ctx.strokeStyle = dog.air < 0.3 ? '#ff6a4d' : '#fff'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(dog.x, y, 17, -Math.PI / 2, -Math.PI / 2 + TAU * dog.air); ctx.stroke();
        },
        top(ctx) {      // bigger than a finger, so it shows around it
          if (!dig) return; const c = scene.toScreen(dig.x, dig.y), r = 54; ctx.lineCap = 'round';
          if (how === 'circles' && dig.path.length > 1) { ctx.strokeStyle = ME.glow; ctx.globalAlpha = 0.85; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.beginPath(); dig.path.slice(-46).forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](p.x, p.y)); ctx.stroke(); ctx.globalAlpha = 1; }
          ctx.strokeStyle = ME.deep; ctx.lineWidth = 13; ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, TAU); ctx.stroke(); ctx.strokeStyle = ME.glow; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(c.x, c.y, r, -Math.PI / 2, -Math.PI / 2 + TAU * clamp(dig.work)); ctx.stroke();
        },
      });
      a = scene.add('nimble', -1, dog.x, dog.y); const h = hole(dog.x, dog.y); scene.props.push(h); scene.ships[0].here = true;
    },
    down(e) {
      if (over) return; begun = pressed = true; const p = scene.toWorld(e.x, e.y);
      if (dig && how === 'hold' && Math.hypot(p.x - dig.x, p.y - dig.y) < 130) { dig.left = GRACE; dig.last = e; return; }      // back on it in time
      give(); if (!free(p)) { scene.play('tap', p.x, 0.4); return; }
      dig = { x: p.x, y: p.y, work: 0, left: GRACE, last: e, path: [e], turned: 0, angle: null }; scene.play('dig', p.x, 0.6);
    },
    move(e) {
      if (!dig || !pressed) return; const far = Math.hypot(e.x - dig.last.x, e.y - dig.last.y); if (far < 2) return;
      if (how === 'hold') dig.work += far / 1500;
      else {
        // how much the stroke has turned, whatever its shape: two rounds of a circle, an egg or a potato are the same
        if (far < 7) return; const now = Math.atan2(e.y - dig.last.y, e.x - dig.last.x); dig.path.push(e);
        if (dig.angle !== null) { let d = now - dig.angle; d -= Math.round(d / TAU) * TAU; if (Math.abs(d) < 1.9) dig.turned += d; }
        dig.angle = now; dig.work = Math.abs(dig.turned) / (TAU * ROUNDS);
        const seen = dig.path.slice(-30), at = scene.toWorld(seen.reduce((s, p) => s + p.x, 0) / seen.length, seen.reduce((s, p) => s + p.y, 0) / seen.length); if (free(at)) { dig.x = at.x; dig.y = at.y; }
      }
      dig.last = e; if (Math.random() < 0.2) scene.play('dig', dig.x, 0.4);
    },
    up() { pressed = false; if (how === 'circles') give(); },
    cancel() { this.up(); },
    update(ms) {
      const dt = ms / 1000; t += ms; if (begun && !over) time += dt;
      if (dig && how === 'hold') { if (pressed) { dig.work += dt / HOLD; dig.left = GRACE; if (Math.random() < dt * 9) { scene.fx.dirt(dig.x, dig.y * SLANT + 10, { n: 2, power: 0.4, z: 4 }); scene.play('dig', dig.x, 0.35); } } else if ((dig.left -= dt) < 0) give(); }
      if (dig && dig.work >= 1) done();
      if (dig && !free(dig) && holes.length < 2) give();
      dog.t -= dt;
      if (dog.phase === 'under') {
        const h = holes[0], d = Math.hypot(h.x - dog.x, h.gy - dog.y), step = Math.min(d, SPEED * dt); dog.air -= dt / AIR;
        dog.x += (h.x - dog.x) / (d || 1) * step; dog.y += (h.gy - dog.y) / (d || 1) * step;
        if ((trail += step) > 26) { trail = 0; scene.fx.dirt(dog.x - 10, dog.y * SLANT + 12, { n: 2, power: 0.35, z: 2 }); scene.play('dig', dog.x, 0.25); }
        if (d - step < 4) { holes.shift(); h.stir = 400; Object.assign(dog, { phase: 'up', t: 0.42 }); scene.perform(a, 'pop'); scene.fx.dirt(dog.x, dog.y * SLANT + 10, { n: 8 }); }
        else if (dog.air <= 0) { Object.assign(dog, { phase: 'dizzy', t: 1.4 }); scene.perform(a, 'stagger'); scene.fx.dirt(dog.x, dog.y * SLANT + 10, { n: 14 }); scene.play('yelp', dog.x, 0.8); scene.shake(0.3); }
      } else if (dog.t <= 0 && !over) {
        if (holes.length) { Object.assign(dog, { phase: 'under', air: 1 }); scene.play('dig', dog.x, 0.8); scene.fx.dirt(dog.x, dog.y * SLANT + 10, { n: 6 }); } else if (begun) waited += dt;
      }
      a.sink = mix(a.sink, dog.phase === 'under' ? 1 : 0, 1 - Math.exp(-ms / 45)); a.state = dog.phase === 'dizzy' ? 'dazed' : null; scene.put(a, dog.x, dog.y); a.face = 1; a.threat = dog.x + 200;
      if (dog.x >= LONG && !over) { over = true; give(); scene.play('won'); scene.ships[0].mood = 1; on.done({ time, lost, waited }); }
      const s = scene.ships[0]; s.eye = { x: dog.x + 60 }; s.beam = dig ? { x: dig.x, y: dig.y * SLANT + 12, wide: 46 } : null;
      if (!dig || how === 'hold') scene.follow(dog.x, ms, 4);      // the ground stays still while a circle is being drawn
      on.places([clamp(dog.x / LONG)]);
    },
  };
}
