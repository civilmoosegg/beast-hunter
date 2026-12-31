// Plays the courses with a scripted finger, from the browser's console: await (await import('/try.js')).all()
const M = () => globalThis.mock, wide = 560;
function dig(how) {
  document.querySelector(`[data-how=${how}]`).click(); const { scene, step } = M(), course = M().course; let t = 0, stroke = null, res = null, rest = 0;
  const read = () => JSON.parse(localStorage['beast-hunter-race-mockup'] || '{}').best?.dig?.[how]?.runs || 0, was = read(); let x = 60, y = wide / 2;
  while (t < 90000 && read() === was) {
    if (!stroke && (rest -= 17) <= 0) { x += 470; y = wide / 2 + ((x / 470) % 2 ? 90 : -90); const p = scene.toScreen(x, y); if (p.x > scene.view.w - 30) { x -= 470; rest = 60; } else { stroke = { p, t: 0, n: scene.props.length }; course.down({ x: p.x + (how === 'circles' ? 30 : 0), y: p.y }); } }
    if (stroke) { stroke.t += 17; if (how === 'circles') { const a = stroke.t / 1000 * Math.PI * 2 * 1.8; course.move({ x: stroke.p.x + Math.cos(a) * 30, y: stroke.p.y + Math.sin(a) * 26 }); } if (stroke.t > (how === 'circles' ? 1500 : 1000)) { course.up(); if (scene.props.length === stroke.n) x -= 540; stroke = null; rest = 350; } }
    step(17); t += 17;
  }
  return JSON.parse(localStorage['beast-hunter-race-mockup']).best?.dig?.[how];
}
function meat(how) {
  document.querySelector(`[data-how=${how}]`).click(); const { scene, step } = M(), course = M().course; let t = 0; const read = () => JSON.parse(localStorage['beast-hunter-race-mockup'] || '{}').best?.meat?.[how], was = read()?.runs || 0; let down = false, f = null;
  while (t < 90000 && (read()?.runs || 0) === was) {
    const b = scene.actors[0], goal = scene.toScreen(b.x + 230, 0.5 * wide + Math.sin(t / 1500) * 120, 52);
    if (!down || t % 3000 < 17) { f = how === 'finger' ? { ...goal } : { x: scene.view.w / 2, y: scene.view.h * 0.8 }; if (how === 'finger') { const m = scene.toScreen(b.x + 250, wide / 2, 52); f = m; } course.down(f); down = true; }
    if (how === 'finger') f = goal; course.move(f); step(17); t += 17;
  }
  return read();
}
export function all() { const out = {}; M().go('dig'); out.hold = dig('hold'); out.circles = dig('circles'); M().go('meat'); out.thumb = meat('thumb'); out.finger = meat('finger'); return out; }

// A whole best of three, with the pretend player of simulate.js
export async function match(player = { react: 0.6, errors: 0.2, helper: 0.6 }) {
  const { createPilot } = await import('./rules.js'), { step, go } = M(); go('race'); document.getElementById('go').click(); const seen = []; let race = null, pilot, ms = 0;
  const pips = () => document.querySelectorAll('#legs .me').length + '-' + document.querySelectorAll('#legs .foe').length;
  while (ms < 240000 && document.getElementById('card').hidden) { const r = M().course.race; if (r !== race) { race = r; pilot = createPilot(r, 0, player); } if (r.time > 0) pilot(0.017); const before = pips(); step(17); ms += 17; if (pips() !== before && pips() !== '0-0') seen.push(pips() + ' ' + r.time.toFixed(1) + 's'); }
  return { seen, seconds: ms / 1000 };
}
