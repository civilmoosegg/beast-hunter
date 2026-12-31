// Control test: leading a vulture with a piece of meat. The closer it is the faster it flies, and if it gets it, it stops to eat.
// finger: the meat is under your finger, and falls if you let go. thumb: it hangs from the ship, and you move it from anywhere on the screen.
import { SLANT, TAU, ME, clamp, mix } from './scene.js';
import { plant, WIDE } from './rules.js';

const LONG = 5200, HANG = 52, BITE = 46, FAR = 470, GAIN = 1.5, GRACE = 1, SIDE = 54;

export function createMeatCourse({ scene, how, rnd, on }) {
  const solids = plant(LONG, 11, rnd), bird = { x: 60, y: WIDE / 2, phase: 'fly', t: 0, next: 2.8, vx: 0, vy: 0, v: 0, calm: 0 };
  const meat = { sx: 0, sy: 0, x: 0, y: 0, z: HANG, held: false, gone: 0 };      // sx, sy: where it is in the window
  let a, last = null, time = 0, lost = 0, dropped = 0, begun = false, over = false, idle = 0, t = 0;
  const seat = () => { const p = scene.toScreen(bird.x + 250, WIDE / 2, HANG); meat.sx = p.x; meat.sy = p.y; meat.z = HANG; meat.gone = 0; meat.held = false; idle = 0; place(); };
  const place = () => { const p = scene.toWorld(meat.sx, meat.sy + HANG * scene.cam.scale); meat.x = p.x; meat.y = clamp(p.y, 0, WIDE); };
  const within = () => { meat.sx = clamp(meat.sx, 20, scene.view.w - 20); const top = scene.toScreen(0, 0, HANG).y, low = scene.toScreen(0, WIDE, HANG).y; meat.sy = clamp(meat.sy, top, low); };
  const hangs = () => how === 'thumb' || meat.held || !begun;

  return {
    start() {
      scene.course({
        long: LONG, solids,
        ground(ctx) {
          if (meat.gone > 0 || over) return; const y = meat.y * SLANT + 14; ctx.fillStyle = '#2a150b55'; ctx.beginPath(); ctx.ellipse(meat.x, y, 24, 9, 0, 0, TAU); ctx.fill();
          const d = Math.hypot(meat.x - bird.x, meat.y - bird.y), k = clamp((d - BITE) / (FAR - BITE));      // how much it wants it
          if (bird.phase === 'fly' || bird.phase === 'warn') { ctx.save(); ctx.globalAlpha = d > FAR ? 0.25 : 0.85; ctx.strokeStyle = bird.phase === 'warn' ? '#dd3516' : '#fff'; ctx.lineWidth = mix(12, 3, k); ctx.lineCap = 'round'; ctx.setLineDash([2, 18]); ctx.lineDashOffset = -t / 14; ctx.beginPath(); ctx.moveTo(bird.x + 40, bird.y * SLANT + 14); ctx.lineTo(meat.x, y); ctx.stroke(); ctx.restore(); }
        },
        foreground(ctx) {
          if (meat.gone > 0 || over) return; const x = meat.x, y = meat.y * SLANT - meat.z, ship = scene.ships[0];
          if (hangs()) { ctx.strokeStyle = ME.glow; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ship.x, (ship.y ?? -100) + 16); ctx.quadraticCurveTo(x, y - 90, x, y - 14); ctx.stroke(); }
          ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t / 260) * 0.12); ctx.scale(1.25, 1.25);
          ctx.strokeStyle = '#fff3d6'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(8, 6); ctx.lineTo(24, 16); ctx.stroke(); ctx.fillStyle = '#fff3d6'; for (const [u, v] of [[25, 12], [22, 19]]) { ctx.beginPath(); ctx.arc(u, v, 5, 0, TAU); ctx.fill(); }
          ctx.fillStyle = '#9c2f23'; ctx.beginPath(); ctx.ellipse(-3, -2, 20, 16, 0.5, 0, TAU); ctx.fill(); ctx.fillStyle = '#d2553f'; ctx.beginPath(); ctx.ellipse(-6, -5, 13, 9, 0.5, 0, TAU); ctx.fill(); ctx.restore();
        },
        top(ctx) {
          if (how === 'finger' && !meat.held && meat.gone <= 0 && !over) { const r = 38 + Math.sin(t / 160) * 5; ctx.strokeStyle = ME.glow; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(meat.sx, meat.sy, r, 0, TAU); ctx.stroke(); }
          if (how === 'thumb' && meat.held && last) { ctx.fillStyle = ME.main + '55'; ctx.strokeStyle = ME.glow; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(last.x, last.y, 34, 0, TAU); ctx.fill(); ctx.stroke(); }
        },
      });
      a = scene.add('scavenger', -1, bird.x, bird.y); scene.ships[0].here = true; scene.follow(bird.x, 1e5); seat();
    },
    down(e) {
      if (over || meat.gone > 0) return;
      if (how === 'finger') { const p = scene.toScreen(meat.x, meat.y, meat.z); if (Math.hypot(e.x - p.x, e.y - p.y) > 70) return; meat.sx = e.x; meat.sy = e.y; meat.z = HANG; }
      if (!begun) begun = true; meat.held = true; last = e; idle = 0; scene.play('blip', meat.x, 0.5);
    },
    move(e) { if (!meat.held) return; if (how === 'finger') { meat.sx = e.x; meat.sy = e.y; } else { meat.sx += (e.x - last.x) * GAIN; meat.sy += (e.y - last.y) * GAIN; } last = e; within(); },
    up() { if (!meat.held) return; meat.held = false; last = null; if (how === 'finger' && !over) { dropped++; scene.play('fall', meat.x, 0.4); on.lost(lost + dropped); } },
    cancel() { this.up(); },
    update(ms) {
      const dt = ms / 1000; t += ms; if (begun && !over) time += dt;
      if (meat.gone > 0) { if ((meat.gone -= dt) <= 0) seat(); }
      else if (hangs()) { if (how === 'thumb' && begun && !meat.held && (idle += dt) > GRACE) { const p = scene.toScreen(bird.x, bird.y, HANG); meat.sx += (p.x - meat.sx) * 0.5 * dt; } place(); }      // it waits a second, and then swings back slowly
      else { meat.z = Math.max(0, meat.z - 260 * dt); const p = scene.toScreen(meat.x, meat.y, meat.z); meat.sx = p.x; meat.sy = p.y; }      // on the ground
      const dx = meat.x - bird.x, dy = meat.y - bird.y, d = Math.hypot(dx, dy) || 1; bird.t -= dt; bird.calm -= dt;
      if (begun && !over && meat.gone <= 0) {
        if (bird.phase === 'fly') { bird.next -= dt; if (bird.next <= 0 && d < FAR) { Object.assign(bird, { phase: 'warn', t: 0.55 }); scene.perform(a, 'windup', 560); } }
        else if (bird.phase === 'warn' && bird.t <= 0) { Object.assign(bird, { phase: 'lunge', t: 0.5 }); scene.play('swoop', bird.x, 0.8); }
        else if (bird.phase === 'lunge' && bird.t <= 0) Object.assign(bird, { phase: 'fly', next: 2.2 + rnd() * 1.8 });
      }
      if ((bird.phase === 'eat' || bird.phase === 'hit') && bird.t <= 0) Object.assign(bird, { phase: 'fly', next: 2.4 });
      const speed = !begun || over && bird.x > LONG + 160 || bird.phase === 'eat' || bird.phase === 'hit' ? 0 : over ? 300 : meat.gone > 0 ? 0 : bird.phase === 'lunge' ? 720 : d > FAR ? 50 : mix(420, 210, clamp((d - BITE) / (FAR - BITE)));
      bird.v = mix(bird.v, speed, 1 - Math.exp(-dt * (bird.phase === 'lunge' ? 12 : 5))); const ux = over ? 1 : dx / d, uy = over ? 0 : dy / d;
      if (speed) { bird.x = Math.max(0, bird.x + ux * bird.v * dt); bird.y = clamp(bird.y + uy * bird.v * dt, 0, WIDE); if (Math.abs(ux) > 0.2) a.face = ux > 0 ? 1 : -1; }
      if (begun && !over && meat.gone <= 0 && d < BITE && bird.phase !== 'hit') { lost++; Object.assign(bird, { phase: 'eat', t: 1.7, v: 0 }); meat.gone = 1.7; meat.held = false; last = null; scene.perform(a, 'strike'); scene.play('nip', bird.x, 0.9); scene.fx.chips(meat.x, meat.y * SLANT, { n: 5 }); on.lost(lost + dropped); }
      const tree = begun && bird.calm <= 0 && bird.phase !== 'eat' && solids.find(s => Math.hypot(s.x - bird.x, s.y - bird.y) < SIDE);
      if (tree) {
        const p = scene.props.find(p => p.of === tree); p.jolt = 1; p.dir = a.face; scene.fx[tree.kind === 'tree' ? 'leaves' : 'chips'](p.x, p.y, { n: 10, z: 60 }); scene.play('thud', bird.x, 0.9); scene.shake(0.4); scene.perform(a, 'hurt'); a.flash = 1;
        const m = Math.hypot(bird.x - tree.x, bird.y - tree.y) || 1; bird.x = tree.x + (bird.x - tree.x) / m * 84; bird.y = clamp(tree.y + (bird.y - tree.y) / m * 84, 0, WIDE); Object.assign(bird, { phase: 'hit', t: 0.9, v: 0, calm: 1.4 });
      }
      scene.put(a, bird.x, bird.y); scene.gait(a, bird.v > 70 ? (bird.phase === 'lunge' ? 'charge' : 'walk') : null); a.state = bird.phase === 'hit' ? 'dazed' : null; a.threat = meat.x;
      if (bird.x >= LONG && !over) { over = true; scene.play('won'); scene.ships[0].mood = 1; on.done({ time, lost, dropped }); }
      scene.ships[0].eye = { x: over ? bird.x : meat.x }; scene.follow(bird.x, ms, 3.4); on.places([clamp(bird.x / LONG)]);
    },
  };
}
