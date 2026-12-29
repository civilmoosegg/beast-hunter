// Every sound in the game, by name. Two kinds of entry:
//   thud: { gap, play({ tone, noise }, power) }            made from nothing
//   thud: { gap, files: ['sounds/thud-1.ogg', ...] }       recorded. One is picked at random each time
// Replacing a sound means replacing its entry. Nothing else has to know.
// gap: shortest time between two of the same, in milliseconds.
export const SOUNDS = {
  // --- feet ---
  hoof: { gap: 24, play({ tone, noise }, v) {
    const r = 0.9 + Math.random() * 0.25;
    tone({ dur: 0.09, hz: [120 * r, 48], gain: 0.55 * v });
    noise({ dur: 0.05, gain: 0.22 * v, filter: { hz: [1100 * r, 300] } });
  } },
  step: { gap: 24, play({ noise, tone }, v) { noise({ dur: 0.05, gain: 0.7 * v, filter: { type: 'bandpass', hz: 1300 + Math.random() * 500, q: 1.1 } }); tone({ dur: 0.04, hz: [190, 90], gain: 0.14 * v }); } },
  stomp: { gap: 60, play({ tone, noise }, v) {
    tone({ dur: 0.24, hz: [86, 32], gain: 0.85 * v });
    noise({ dur: 0.14, gain: 0.3 * v, filter: { hz: [420, 120] } });
  } },
  scrape: { gap: 60, play({ noise }, v) { noise({ dur: 0.22, attack: 0.05, hold: 0.4, gain: 1.1 * v, filter: { type: 'bandpass', hz: [900, 2100, 700], q: 1.2 }, am: { rate: 34, depth: 0.5 } }); } },
  place: { gap: 40, play({ tone, noise }, v) { tone({ dur: 0.13, hz: [170, 60], gain: 0.5 * v }); noise({ dur: 0.07, gain: 0.16 * v, filter: { hz: 900 } }); } },

  // --- bison voices ---
  huff: { gap: 120, play({ noise }, v) { for (const at of [0, 0.14]) noise({ at, dur: 0.12, attack: 0.012, hold: 0.35, gain: 1.5 * v, filter: { type: 'bandpass', hz: [1500, 700], q: 1.4 } }); } },
  startle: { gap: 120, play({ noise, tone }, v) {
    noise({ dur: 0.18, attack: 0.008, hold: 0.4, gain: 1.4 * v, filter: { type: 'bandpass', hz: [900, 2400], q: 1.3 } });
    tone({ dur: 0.15, wave: 'sawtooth', hz: [230, 330], gain: 0.5 * v, filter: { type: 'bandpass', hz: 900, q: 2 } });
  } },
  breath: { gap: 500, play({ noise, tone }, v) {
    noise({ dur: 1.0, attack: 0.4, gain: 0.14 * v, filter: { type: 'bandpass', hz: [260, 420], q: 0.9 } });
    noise({ at: 1.15, dur: 1.3, attack: 0.25, gain: 0.24 * v, filter: { type: 'bandpass', hz: [480, 190], q: 0.9 } });
    tone({ at: 1.15, dur: 1.2, attack: 0.3, wave: 'triangle', hz: [62, 46], gain: 0.09 * v });
  } },
  snort: { gap: 120, play({ noise, tone }, v) {
    noise({ dur: 0.36, attack: 0.015, hold: 0.35, gain: 1.1 * v, filter: { type: 'bandpass', hz: [820, 280], q: 1 }, am: { rate: 46, depth: 0.6 } });
    tone({ dur: 0.26, wave: 'sawtooth', hz: [92, 52], gain: 0.22 * v, filter: { hz: 380 } });
  } },
  grunt: { gap: 200, play({ tone, noise }, v) {
    for (const [hz, gain] of [[[104, 82, 50], 0.42], [[156, 122, 76], 0.2]]) tone({ dur: 0.62, attack: 0.03, hold: 0.35, wave: 'sawtooth', hz, gain: gain * v, filter: [{ hz: [300, 720, 220], q: 2 }], vibrato: { rate: 21, depth: 5 } });
    tone({ dur: 0.6, hz: [62, 38], gain: 0.45 * v, attack: 0.03 });
    noise({ dur: 0.4, attack: 0.03, gain: 0.12 * v, filter: { hz: 600 } });
  } },
  // one long call that climbs and hangs there
  bellow: { gap: 500, play({ tone, noise }, v) {
    for (const [k, gain] of [[1, 0.3], [1.006, 0.24], [2.01, 0.09]]) tone({ dur: 1.35, attack: 0.16, hold: 0.7, wave: 'sawtooth', hz: [98 * k, 128 * k, 196 * k, 214 * k, 158 * k], gain: gain * v, vibrato: { rate: 6.2, depth: 5 }, filter: [{ type: 'lowpass', hz: [420, 900, 1500, 700], q: 1.5 }] });
    noise({ dur: 1.1, attack: 0.3, gain: 0.07 * v, filter: { type: 'bandpass', hz: [500, 1300], q: 0.8 } });
  } },
  // horn on stone
  grind: { gap: 80, play({ noise, tone }, v) {
    noise({ dur: 0.44, attack: 0.05, hold: 0.55, gain: 1.7 * v, filter: { type: 'bandpass', hz: [1700, 2900, 1500], q: 3.2 }, am: { rate: 27, depth: 0.85, wave: 'square' } });
    noise({ dur: 0.42, attack: 0.04, hold: 0.5, gain: 0.8 * v, filter: { hz: 340 }, am: { rate: 27, depth: 0.6 } });
    tone({ dur: 0.3, wave: 'triangle', hz: [430, 380], gain: 0.05 * v });
  } },

  // --- the others ---
  cry: { gap: 200, play({ tone, noise }, v) {
    tone({ dur: 0.42, attack: 0.03, hold: 0.4, wave: 'sawtooth', hz: [1250, 1720, 980], gain: 0.42 * v, filter: { type: 'bandpass', hz: [1800, 2600, 1500], q: 1.6 }, vibrato: { rate: 38, depth: 70 } });
    noise({ dur: 0.36, attack: 0.03, gain: 0.4 * v, filter: { type: 'bandpass', hz: 2700, q: 1.4 } });
  } },
  hiss: { gap: 200, play({ noise }, v) { noise({ dur: 0.42, attack: 0.05, hold: 0.45, gain: 0.7 * v, filter: { type: 'bandpass', hz: [3400, 4600, 2600], q: 1.4 }, am: { rate: 46, depth: 0.5 } }); } },
  flap: { gap: 60, play({ noise }, v) { noise({ dur: 0.17, attack: 0.045, hold: 0.4, gain: 1.0 * v, filter: { hz: [240, 720, 200], q: 0.7 } }); } },
  swoop: { gap: 100, play({ noise }, v) { noise({ dur: 0.36, attack: 0.24, gain: 0.85 * v, filter: { type: 'bandpass', hz: [500, 2600], q: 1.1 } }); } },
  chirp: { gap: 60, play({ tone }, v) { for (const at of [0, 0.085]) tone({ at, dur: 0.06, hz: [2300, 3300 + Math.random() * 300, 2500], gain: 0.26 * v }); } },
  // lower and harsher than a chirp: a warning, not a fright
  yip: { gap: 120, play({ tone, noise }, v) { tone({ dur: 0.16, attack: 0.008, wave: 'sawtooth', hz: [620, 1250, 780], gain: 0.2 * v }); tone({ at: 0.01, dur: 0.15, hz: [1240, 2500, 1500], gain: 0.16 * v }); noise({ dur: 0.05, attack: 0.002, gain: 0.25 * v, filter: { type: 'bandpass', hz: 1900, q: 1.2 } }); } },
  // a mocking nya-nya: two notes down, two up, through the nose
  jeer: { gap: 200, play({ tone }, v) { [[0, 1180, 1320], [0.09, 940, 880], [0.18, 1180, 1340], [0.27, 940, 860]].forEach(([at, a, b]) => { tone({ at, dur: 0.085, attack: 0.008, hold: 0.5, wave: 'square', hz: [a, b], gain: 0.085 * v, filter: { type: 'bandpass', hz: 1900, q: 1.6 } }); tone({ at, dur: 0.08, attack: 0.008, hz: [a * 2, b * 2], gain: 0.1 * v }); }); } },
  // something heavy on its way down
  fall: { gap: 100, play({ tone, noise }, v) { tone({ dur: 0.42, attack: 0.04, hold: 0.6, hz: [1500, 520], gain: 0.13 * v }); noise({ dur: 0.42, attack: 0.2, gain: 0.35 * v, filter: { type: 'bandpass', hz: [1900, 600], q: 1.4 } }); } },
  yelp: { gap: 80, play({ tone }, v) { tone({ dur: 0.15, wave: 'triangle', hz: [1500, 2500, 1100], gain: 0.25 * v }); } },
  nip: { gap: 40, play({ noise, tone }, v) { noise({ dur: 0.035, attack: 0.002, gain: 0.4 * v, filter: { type: 'highpass', hz: 2400 } }); tone({ dur: 0.05, wave: 'square', hz: [880, 420], gain: 0.09 * v }); } },
  dig: { gap: 60, play({ noise }, v) { noise({ dur: 0.28, attack: 0.02, hold: 0.45, gain: 1.2 * v, filter: { type: 'bandpass', hz: [1000, 500], q: 0.8 }, am: { rate: 21, depth: 0.9, wave: 'square' } }); } },
  rustle: { gap: 80, play({ noise }, v) { noise({ dur: 0.34, attack: 0.08, hold: 0.5, gain: 0.5 * v, filter: { type: 'bandpass', hz: [2600, 4200], q: 0.8 }, am: { rate: 17, depth: 0.8 } }); } },

  // --- moments everyone shares ---
  thud: { gap: 40, play({ tone, noise }, v) {
    tone({ dur: 0.16 + 0.24 * v, hz: [165 - 50 * v, 34], gain: 0.55 + 0.45 * v });
    noise({ dur: 0.07 + 0.07 * v, attack: 0.002, gain: 0.5 * v + 0.12, filter: { hz: [1500, 260] } });
  } },
  // an attack stopped dead by a brace: horn on horn
  block: { gap: 60, play({ tone, noise }, v) {
    tone({ dur: 0.13, attack: 0.002, wave: 'triangle', hz: [420, 260], gain: 0.6 * v }); tone({ dur: 0.22, attack: 0.002, hz: [150, 90], gain: 0.7 * v });
    noise({ dur: 0.05, attack: 0.001, gain: 0.6 * v, filter: { type: 'bandpass', hz: 1500, q: 1.4 } });
  } },
  crack: { gap: 60, play({ tone, noise }, v) {
    for (const at of [0, 0.035, 0.09]) noise({ at, dur: 0.05, attack: 0.001, gain: 0.55 * v, filter: { type: 'bandpass', hz: [2500, 1100], q: 1.2 } });
    tone({ dur: 0.2, hz: [210, 58], gain: 0.7 * v });
    noise({ at: 0.09, dur: 0.75, attack: 0.1, gain: 0.15 * v, filter: { type: 'highpass', hz: 3000 }, am: { rate: 13, depth: 0.7 } });
  } },
  boom: { gap: 60, play({ tone, noise }, v) {
    tone({ dur: 0.75, hz: [92, 27], gain: 1 * v }); noise({ dur: 0.45, attack: 0.002, gain: 0.55 * v, filter: { hz: [900, 110] } });
    for (const at of [0.2, 0.29, 0.41, 0.56]) noise({ at, dur: 0.04, gain: 0.16 * v, filter: { type: 'bandpass', hz: 900 + Math.random() * 900, q: 3 } });
  } },
  whoosh: { gap: 60, play({ noise }, v) { noise({ dur: 0.26, attack: 0.09, hold: 0.45, gain: 0.95 * v, filter: { type: 'bandpass', hz: [500, 2300, 700], q: 1.2 } }); } },
  break: { gap: 400, play({ tone, noise }, v) {
    tone({ dur: 1.5, hz: [230, 74, 31], gain: 0.8 * v }); tone({ dur: 1.1, wave: 'triangle', hz: [116, 37], gain: 0.35 * v });
    noise({ dur: 0.6, attack: 0.003, gain: 0.4 * v, filter: { hz: [1900, 130] } });
  } },
  brave: { gap: 80, play({ tone }, v) { tone({ at: 0.18, dur: 0.3, attack: 0.04, wave: 'triangle', hz: [440, 660], gain: 0.2 * v }); tone({ at: 0.28, dur: 0.34, attack: 0.04, hz: [660, 990], gain: 0.13 * v }); } },
  recover: { gap: 80, play({ tone }, v) { [330, 440, 554].forEach((hz, i) => tone({ at: i * 0.09, dur: 0.4, attack: 0.05, wave: 'triangle', hz: [hz, hz * 1.02], gain: 0.15 * v })); } },

  // --- the screen ---
  tap: { gap: 30, play({ tone }, v) { tone({ dur: 0.05, wave: 'triangle', hz: [620, 480], gain: 0.2 * v }); } },
  plan: { gap: 80, play({ tone, noise }, v) { for (const at of [0, 0.15]) { tone({ at, dur: 0.2, hz: [150, 64], gain: 0.6 * v }); noise({ at, dur: 0.05, gain: 0.14 * v, filter: { hz: 1200 } }); } } },
  won: { gap: 900, play({ tone }, v) { [196, 247, 294, 392].forEach((hz, i) => { tone({ at: i * 0.14, dur: i === 3 ? 1.3 : 0.4, attack: 0.02, wave: 'triangle', hz, gain: 0.26 * v }); tone({ at: i * 0.14, dur: 0.24, hz: [hz / 2, hz / 4], gain: 0.3 * v }); }); } },
  lost: { gap: 900, play({ tone }, v) { [220, 185, 147].forEach((hz, i) => tone({ at: i * 0.27, dur: i === 2 ? 1.4 : 0.5, attack: 0.03, wave: 'triangle', hz: [hz, hz * 0.97], gain: 0.28 * v })); } },
};
