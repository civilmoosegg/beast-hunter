// A sum done in the air, right before a hit that depends on how much bravery the other side is missing. Time almost stops, and it is seen
// where the number comes from: a dial on whoever is about to be hit runs from full to where it is now, and each notch it passes flies off to
// the plate of the one that hits, which grows by one. No words, and nothing here decides a number: the rules say what the hit is made of.
import { TAU, mix, clamp, ease } from '../core/math.js';
import { readable } from './layout.js';
import { plate } from './badges.js';
import { shade, bare } from './soft.js';

const R = 40, INK = '#2a150b', ORANGE = '#ff6a45', RED = '#c81f12', FLY = 300;
export function createSum({ camera, clock }) {
  let now = null, dark = 0;
  // where the dial and the plate go: never on top of each other, and always on the screen
  function places() {
    const { a, t } = now, big = readable(camera.scale, R, 34), r = R * big, { left, right, top } = camera.bounds, f = t.foot(), g = a.foot(), half = 62 * big;
    const dial = { x: clamp(f.x, left + r + 20, right - r - 20), y: Math.max(top + r + 22, f.y - t.z - t.rig.tall - 22 - r) }, own = { x: g.x, y: Math.max(top + 30 * big, g.y - a.z - a.rig.tall - 24 * big) };
    if (now.free) return { big, r, dial, own: { x: g.x, y: g.y - a.z - a.rig.tall - 20 * big } };
    // the one that hits is close, so the dial moves to the other side of whoever is hit, and shows its face
    const away = g.x < f.x ? 1 : -1, low = g.y - a.z, body = 78 + r; if (Math.abs(g.x - dial.x) < body && dial.y + r > low - a.rig.tall - 10 && dial.y - r < low + 10) { let x = g.x + away * body; if (x + r + 20 > right || x - r - 20 < left) x = g.x - away * body; dial.x = x; }
    if (Math.abs(own.x - dial.x) < r + half && Math.abs(own.y - dial.y) < r + 34 * big) { let way = g.x < f.x ? -1 : 1; if (dial.x + way * (r + 2 * half) > right || dial.x + way * (r + 2 * half) < left) way = -way; own.x = dial.x + way * (r + half + 14 * big); own.y = dial.y; }
    return { big, r, dial, own };
  }
  const notch = i => (now.up ? i / now.most : (now.full - i * now.each) / now.full), angle = k => TAU * (k - 0.25);

  return {
    get dark() { return dark; },
    // a hits t. sum: { more, each, most, full, left }, as weigh() gives it. hit: what it is going to take, with everything else that counts, so the
    // plate ends right there. up: it counts what is gone, and not what is left, for somebody that has no most
    async play(w, a, t, { more, each, most, full, left, up = false }, hit) {
      const gone = full - left, me = now = { a, t, each, most, full, up, gone: 0, n: hit - more, start: hit - more, pop: 0, show: 0, dial: 1, sparks: [], lit: 0, free: false }, ok = () => now === me;
      w.hush = true; w.camera.look((a.x + t.x) / 2, (a.y + t.y) / 2 - 40, 1.16, 0.4); w.play('cry', a, { power: 0.4, slow: 2.4 });
      await clock.tween(260, k => { me.show = ease.out(k); dark = k; }); w.play('thud', a, { power: 0.35 });
      await clock.wait(300); if (!ok()) return;
      const flights = [];
      await clock.tween(gone ? 480 + 170 * more : 200, k => {
        me.gone = gone * k;
        while (me.lit < more && me.gone >= (me.lit + 1) * each - 1e-6) {
          const i = ++me.lit, s = { i, k: 0 }; me.sparks.push(s); w.play('tap', t, { slow: 1.5 - 0.1 * i });
          flights.push(clock.tween(FLY, v => { s.k = v; }).then(() => { if (!ok()) return; me.sparks = me.sparks.filter(x => x !== s); me.n++; me.pop = 1; w.play('coin', a, { power: 0.6, slow: 1.7 - 0.13 * i }); }));
        }
      });
      await Promise.all(flights); if (!ok()) return;
      await clock.tween(420, k => { me.beat = Math.sin(k * Math.PI); });
      w.hush = false; me.free = true;
      clock.tween(160, k => { me.dial = 1 - k; dark = 1 - k; });
    },
    end() { now = null; dark = 0; },
    update(real) { if (now) now.pop = Math.max(0, now.pop - real / 190); },
    // while a number is being added up, only those two matter
    dim(ctx) { if (dark < 0.01) return; const { w, h } = camera.view, p = camera.toWorld(-40, -40), q = camera.toWorld(w + 40, h + 40); ctx.fillStyle = `rgba(42,21,11,${0.5 * dark})`; ctx.fillRect(p.x, p.y, q.x - p.x, q.y - p.y); },
    draw(ctx) {
      if (!now) return;
      const { big, r, dial, own } = places(), { up, full, most, each } = now, value = up ? now.gone : full - now.gone, k = up ? Math.min(1, now.gone / (most * each)) : value / full;
      if (now.dial > 0.01) {
        ctx.save(); ctx.globalAlpha = now.dial * now.show; ctx.translate(dial.x, dial.y); ctx.scale(big * mix(0.6, 1, now.show), big * mix(0.6, 1, now.show));
        ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); shade(ctx); ctx.fill(); bare(ctx);
        const arc = (from, to, color) => { if (to - from < 0.002) return; ctx.strokeStyle = color; ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(0, 0, R - 7, angle(from), angle(to)); ctx.stroke(); };
        arc(0, 1, '#ffffff2b'); arc(0, k, ORANGE);
        ctx.fillStyle = '#fff'; ctx.font = `400 ${value >= 100 ? 27 : 33}px "Alfa Slab One", Rockwell, serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(Math.round(value), 0, 2);
        for (let i = 1; i <= most; i++) { const on = i <= now.lit, v = angle(notch(i)), x = Math.cos(v) * (R + 9), y = Math.sin(v) * (R + 9); ctx.beginPath(); ctx.arc(x, y, on ? 7 : 5, 0, TAU); shade(ctx); ctx.fillStyle = on ? RED : '#fff'; ctx.globalAlpha = now.dial * now.show * (on ? 1 : 0.75); ctx.fill(); bare(ctx); if (on) { ctx.lineWidth = 2; ctx.strokeStyle = '#fff'; ctx.stroke(); } }
        ctx.restore();
      }
      for (const s of now.sparks) {
        const v = angle(notch(s.i)), from = { x: dial.x + Math.cos(v) * (R + 9) * big, y: dial.y + Math.sin(v) * (R + 9) * big };
        for (let j = 5; j >= 0; j--) { const q = ease.both(clamp(s.k - j * 0.05)), x = mix(from.x, own.x, q), y = mix(from.y, own.y, q) - Math.sin(q * Math.PI) * 46 * big; ctx.save(); ctx.globalAlpha = 1 - j * 0.16; ctx.beginPath(); ctx.arc(x, y, (10 - j) * big, 0, TAU); if (!j) shade(ctx); ctx.fillStyle = j ? '#ff5a3c' : RED; ctx.fill(); bare(ctx); if (!j) { ctx.lineWidth = 3 * big; ctx.strokeStyle = '#fff'; ctx.stroke(); } ctx.restore(); }
      }
      const s = big * now.show * (1.05 + 0.07 * (now.n - now.start) + 0.45 * now.pop + 0.16 * (now.beat || 0));
      ctx.save(); ctx.translate(own.x, own.y); ctx.scale(s, s); plate(ctx, String(now.n)); ctx.restore();
    },
  };
}
