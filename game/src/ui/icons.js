// The symbols that stand in for words. Each one sits next to a label for whoever can't see it.
import { CLAWS, SIGNS } from '../core/shapes.js';

const line = d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`, solid = d => `<path d="${d}" fill="currentColor"/>`;
const ship = d => `<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`;
const speaker = solid('M3.5 9v6H8l6 5V4L8 9z');
const DRAW = {
  back: line('M10 5l-7 7 7 7M3.5 12H21'),
  sound: speaker + line('M17.5 9.2a4 4 0 010 5.6M20 6.5a8 8 0 010 11'),
  silent: speaker + line('M17.5 9.5l5 5M22.5 9.5l-5 5'),
  settings: line('M3 7h8M18 7h3M3 17h3M13 17h8') + line('M14.5 4.2a2.8 2.8 0 100 5.6 2.8 2.8 0 000-5.6zM9.5 14.2a2.8 2.8 0 100 5.6 2.8 2.8 0 000-5.6z'),
  again: line('M20 12a8 8 0 11-2.4-5.7M20.5 3v4.6h-4.6'),
  past: line('M4 12a8 8 0 102.4-5.7M3.5 3v4.6h4.6M12 8v4.5l3 1.8'),
  hit: solid(CLAWS),
  rush: line('M3.5 5l6 7-6 7M9.5 5l6 7-6 7M15.5 5l6 7-6 7'),      // the arrows of the lane a stampede takes
  stampede: line('M9 5.500l6.500 6.500L9 18.500M15 5.500l6.500 6.500-6.500 6.500M2.500 9h5M2.500 15h5'),
  brace: solid('M12 2.500l8 3v6.200c0 4.700-3.200 8.200-8 9.800-4.800-1.600-8-5.100-8-9.800V5.500z'),
  ...Object.fromEntries(Object.entries(SIGNS).map(([k, s]) => [k, (s.line ? line(s.line) : '') + (s.solid ? solid(s.solid) : '')])),
  yes: line('M4.5 12.5l5 5L20 6.5'), no: line('M6 6l12 12M18 6L6 18'),
  // the ship's: thin, round, and lit from inside
  scan: ship('M4 8V5.5A1.5 1.5 0 015.5 4H8M16 4h2.500A1.500 1.500 0 0120 5.500V8M20 16v2.500a1.500 1.500 0 01-1.500 1.500H16M8 20H5.500A1.500 1.500 0 014 18.500V16') + ship('M6.500 12c3-4.700 8-4.700 11 0-3 4.700-8 4.700-11 0z') + solid('M12 9.900a2.100 2.100 0 100 4.200 2.100 2.100 0 000-4.200z'),
  taze: ship('M13.200 3L6.500 13h4.600L9.800 21 17.500 10.300h-5z') + ship('M3.500 7.500l1.800 1M20.500 16.500l-1.800-1M3.500 16l1.800-.8M20.500 7.800l-1.800.8'),
  bait: ship('M8.300 13.200a3.400 3.400 0 100 6.800 3.400 3.400 0 000-6.800zM15.700 13.200a3.400 3.400 0 100 6.800 3.400 3.400 0 000-6.800z') + ship('M8 10.500c1.800-1.800-1.800-3.200 0-5M12 9.500c1.800-1.800-1.800-3.200 0-5M16 10.500c1.800-1.800-1.800-3.200 0-5'),
  pull: ship('M12 4.200a3 3 0 100 6 3 3 0 000-6zM12 10.200v3.600') + ship('M8 17.500H3.200M5.400 15l-2.500 2.500L5.400 20M16 17.500h4.800M18.600 15l2.500 2.500-2.500 2.500') + ship('M9 13.800h6'),
  haul: ship('M12 11V3M8.800 6L12 2.800 15.200 6') + ship('M6.500 20.500l1.300-4.800 4-2.200 4.400 1.700 1.500 5.300z') + ship('M4 11.500c1.200-1.300 2.700-2 4.300-2.300M20 11.500c-1.200-1.300-2.700-2-4.300-2.300'),
  to: line('M4 12h15M13.5 6.5L19 12l-5.5 5.5'),
  map: line('M9 5L3.500 7v12.500L9 17.500l6 2 5.500-2V5L15 7 9 5v12.500M15 7v12.500'), lock: line('M8 11V8a4 4 0 018 0v3') + solid('M5 11h14v10H5z'),
  dummy: line('M12 9.5V21M8 21h8M4.5 13h15') + solid('M12 2.2a3.9 3.9 0 100 7.8 3.9 3.9 0 000-7.8z'), cup: line('M7 3.5h10v5.5a5 5 0 01-10 0zM7 5.5H3.8c0 3.5 1.5 5 3.7 5.3M17 5.5h3.2c0 3.5-1.5 5-3.7 5.3M12 14v4M8 20.5h8'),
};
export const icon = name => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">${DRAW[name]}</svg>`;
// a beast's symbol on a small disc, as it wears it on the map. guess: the player isn't certain
export const sign = (kind, { guess = false } = {}) => `<i class="sign">${icon(kind)}${guess ? '?' : ''}</i>`;
