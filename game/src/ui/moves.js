// The symbol of each behavior on its card: the thing, dark or in the colors it has on the map, and how it moves, in orange. Never which animal does it: the portrait
// beside it shows that. None looks like the symbol of a kind in core/shapes.js, because it would say who it is. The names are the ones in rules/traits.js.
// A group with a class moves once each time the symbol is asked to: play() below, and the .move rules in css/style.css
const INK = '#22124f', GO = '#ee6a12';
const fill = (d, color = INK) => `<path d="${d}" fill="${color}"/>`, stroke = (d, w = 3.2, color = INK) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const go = (d, w = 3.4) => stroke(d, w, GO), at = (x, y, s, what) => `<g transform="translate(${x} ${y}) scale(${s})">${what}</g>`, moves = (how, what) => `<g class="${how}">${what}</g>`;

// --- what there is ---
const GROUND = stroke('M6 29.500h36', 2.8);
const stone = (x, y, s) => at(x, y, s, fill('M-8 3l1-7 6-4 7 3 2 6-5 6-8-1z', '#77738a') + fill('M-7-4l6-4 5 2-4 5-6 1z', '#aaa6b8'));
const burrow = (x, y, s = 1) => at(x, y, s, '<ellipse rx="11.500" ry="5" fill="#b0683a"/><ellipse cy="-.500" rx="7.500" ry="2.900" fill="#2a150b"/>');
const tree = (x, y) => at(x, y, 1, stroke('M0 0v-12', 4.4, '#7a4a2b') + '<g fill="#4f9a3c"><circle cx="-5" cy="-15" r="6"/><circle cx="5" cy="-15" r="6"/><circle cy="-20" r="6.500"/></g>');
const beast = (x, y, s = 1) => at(x, y, s, `<g fill="${INK}"><circle cx="-4" cy="-5" r="2.600"/><circle cx="4" cy="-5" r="2.600"/><circle r="6.500"/></g>`);
const bird = (x, y, s = 1) => at(x, y, s, fill('M-12-1q6-7 12 0 6-7 12 0-7-2-12 5-5-7-12-5z'));
const horns = (x, y, s = 1) => at(x, y, s, fill('M-11-12q-1 7 6 7.500H5q7-.500 6-7.500 6 11-4.500 13.500L4 9.500q-4 4.500-8 0L-6.500 1.500Q-17-1-11-12z'));
const jaws = (x, y, s = 1) => at(x, y, s, moves('upper', fill('M-13-11h26v6l-4.300 6.500L4.300-5 0 1.500-4.300-5l-4.400 6.500L-13-5z')) + moves('lower', fill('M-13 13h26V8.500L8.700 3 4.300 8.500 0 3l-4.300 5.500L-8.700 3-13 8.500z')));
const bubble = fill('M11 2.500h26a5 5 0 015 5v11a5 5 0 01-5 5H25l-7.500 6.500V23.500H11a5 5 0 01-5-5v-11a5 5 0 015-5z');
const WIND = moves('wind', go('M7 8h9M3 16h12M7 24h9'));

const DRAW = {
  run: WIND + moves('ahead', beast(33, 18, 1.35)),
  charge: WIND + moves('ahead', horns(32, 17, 1.2)),
  dash: WIND + moves('ahead', jaws(33, 15, 0.9)),
  drop: WIND + moves('ahead', stone(33, 16, 1.35)),
  counter: stroke('M43 8H20') + moves('back', go('M20 8a7.500 7.500 0 000 15h18') + go('M32.500 17l6 6-6 6')),
  watch: fill('M3 16Q24-7 45 16 24 39 3 16z') + '<ellipse cx="24" cy="16" rx="12" ry="8.500" fill="#fff"/>' + moves('looks', `<circle cx="24" cy="16" r="6" fill="${GO}"/><circle cx="24" cy="16" r="2.800" fill="${INK}"/>`),
  bellow: fill('M23.500 8.500A11 11 0 1023.500 23.500L14.500 16z') + moves('out', go('M31 16h12M30 9.500l9-5M30 22.500l9 5')),
  chatter: bubble + moves('beats', go('M18.500 7.500v5.500M18.500 18v.1M29.500 7.500v5.500M29.500 18v.1', 3.8)),
  taunt: bubble + moves('beats', go('M14 7l4.500 3-4.500 3M34 7l-4.500 3 4.500 3M17.500 16.500q6.500 5 13 0', 2.8)),
  enrage: moves('beats', stroke('M20 3v5q0 5-5 5h-5M28 3v5q0 5 5 5h5M20 29v-5q0-5-5-5h-5M28 29v-5q0-5 5-5h5', 4.2, '#d4230f')),
  brace: fill('M17 2l11.500 4v8.500c0 7.500-5 12.500-11.500 15.500C10.500 27 5.500 22 5.500 14.500V6z') + moves('back', go('M45 16H35M39 10.500L33.500 16l5.500 5.500')),
  cower: moves('shakes', fill('M12 29.500q0-15 12-15t12 15z') + '<circle cx="20" cy="22.500" r="1.900" fill="#fff"/><circle cx="28" cy="22.500" r="1.900" fill="#fff"/>') + moves('shakes', go('M7 13q-4 3.500 0 7t0 7M41 13q4 3.500 0 7t0 7', 3)),
  horn: moves('shakes', tree(35, 30)) + moves('ahead', horns(12, 21, 0.85)) + moves('beats', go('M23 13l-3-5M27.500 11V5', 3)),
  strike: moves('falls', fill('M22.500 2C13 3 10.500 13 13 21.500q5 2 8.500 0 2.500-9 1-19.500zM25.500 2C35 3 37.500 13 35 21.500q-5 2-8.500 0-2.500-9-1-19.500z')) + moves('out', go('M8.500 18l-5-4.500M39.500 18l5-4.500M10 25.500l-6 3M38 25.500l6 3M24 26.500v3.500', 3)),
  bite: jaws(24, 15, 1.12),
  ambush: burrow(24, 26.500) + moves('rises', jaws(24, 11.500, 0.8) + go('M7 23V11M3 15l4-4.500 4 4.500M41 23V11M37 15l4-4.500 4 4.500', 3)),
  vanish: burrow(24, 25.500, 1.2) + moves('falls', go('M24 2.500v16M17 12l7 7 7-7', 3.8)),
  tunnel: burrow(10.500, 8, 0.85) + burrow(37.500, 8, 0.85) + moves('draws', go('M10.500 15v4a8 8 0 008 8h11a8 8 0 008-8v-3') + go('M32 20.500l5.500-5.500 5.500 5.500')),
  home: burrow(36.500, 21) + moves('ahead', beast(8.500, 19, 0.95) + go('M17.500 19.500h7M20.500 14.500l5 5-5 5', 3)),
  sidestep: `<circle cx="10" cy="22" r="6.500" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="3 3.200" opacity=".6"/>` + moves('draws', go('M12 10Q22-1 32 9') + go('M33 2v8h-8')) + moves('ahead', beast(37, 22, 1.1)),
  circle: moves('turns', go('M37 11.500a18 8.500 0 11-9-2.700') + go('M22.500 3.500l6 5.200-6 5')) + bird(24, 19, 0.85),
  dive: bird(11, 7, 0.8) + moves('falls', go('M17 11l16 13', 3.8) + go('M23.500 25H34V14.500', 3.8)) + stroke('M24 30h20', 2.8),
  hover: bird(24, 9, 1.15) + moves('sways', go('M8 20q4-4 8 0t8 0 8 0 8 0', 3)) + GROUND,
  still: `<g fill="${INK}">${[9, 24, 39].map((x, i) => `<circle class="dot" style="--i:${i}" cx="${x}" cy="16" r="4.600"/>`).join('')}</g>`,
  peck: moves('falls', fill('M7 3Q28-1 35 9q3 6 0 14-3-8-12-8Q12 15 7 12z')) + moves('out', go('M27 24l-4 4.500M35 27v3.500M41 22l4 3.500', 3)),
  rise: moves('rises', stone(24, 23, 1.15) + go('M24 11V2M17.500 7.500L24 1.500l6.500 6', 3.6)),
  land: moves('falls', go('M5 5q22 0 28 17', 3.6) + go('M24 18.500l9.500 5 4-10', 3.6) + `<g opacity=".5">${go('M19 3q8 2 13 7M4 13q9 0 14 4', 2.6)}</g>`) + GROUND,
};
export const MOVES = Object.keys(DRAW);
export const move = trait => `<svg class="move" viewBox="0 0 48 32" aria-hidden="true">${DRAW[trait]}</svg>`;
// it moves, once, from the beginning
export const play = svg => { svg.classList.remove('plays'); void svg.clientWidth; svg.classList.add('plays'); };
