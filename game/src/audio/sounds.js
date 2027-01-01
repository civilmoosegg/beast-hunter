// Every sound in the game, by name. Two kinds of entry:
//   thud: { gap, play({ tone, noise }, power) }            made from nothing
//   thud: { gap, files: ['sounds/thud-1.ogg', ...] }       recorded. One is picked at random each time
// Replacing a sound means replacing its entry. Nothing else has to know.
// gap: shortest time between two of the same, in milliseconds. over: heard while everything else is hushed.

// One blow on a big war drum, from the synth. deep: how low it is, 1 or less. The knock and the skin are for speakers that can't go that low
const drum = ({ tone, noise }, at, v, deep, dur) => {
  tone({ at, dur, attack: 0.003, hz: [128 * deep, 58 * deep, 44 * deep], gain: 0.85 * v }); tone({ at, dur: dur * 0.3, attack: 0.002, wave: 'triangle', hz: [235 * deep, 118 * deep], gain: 0.42 * v });
  noise({ at, dur: 0.05, attack: 0.001, gain: 0.4 * v, filter: { hz: [1500 * deep, 300] } }); noise({ at, dur: dur * 0.9, attack: 0.01, gain: 0.22 * v, filter: { hz: [260 * deep, 90] } });
};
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
  bellow: { gap: 300, play({ tone, noise }, v) {
    for (const [k, gain] of [[1, 0.3], [1.006, 0.24], [2.01, 0.09]]) tone({ dur: 1.35, attack: 0.16, hold: 0.7, wave: 'sawtooth', hz: [98 * k, 128 * k, 196 * k, 214 * k, 158 * k], gain: gain * v, vibrato: { rate: 6.2, depth: 5 }, filter: [{ type: 'lowpass', hz: [420, 900, 1500, 700], q: 1.5 }] });
    noise({ dur: 1.1, attack: 0.3, gain: 0.07 * v, filter: { type: 'bandpass', hz: [500, 1300], q: 0.8 } });
  } },
  // many of them at once: four calls from deep down, each one its own, and never at the same intervals
  herd: { gap: 1200, play({ tone, noise }, v) {
    [[0, 0.62, 1], [0.3, 0.5, 0.85], [0.52, 0.72, 0.7], [1.02, 0.55, 0.95]].forEach(([when, pitch, loud], i) => {
      const at = when + Math.random() * 0.12, deep = pitch * (0.96 + Math.random() * 0.08), dur = 1.25 + (i % 2) * 0.3;
      for (const [k, gain] of [[1, 0.3], [1.008, 0.24], [2.01, 0.1]]) tone({ at, dur, attack: 0.14, hold: 0.65, wave: 'sawtooth', hz: [92 * k * deep, 126 * k * deep, 182 * k * deep, 190 * k * deep, 120 * k * deep], gain: gain * loud * v, vibrato: { rate: 5.2 + i * 0.6, depth: 5 }, filter: [{ type: 'lowpass', hz: [320, 760, 1150, 460], q: 1.5 }] });
      noise({ at, dur: 1, attack: 0.25, gain: 0.07 * loud * v, filter: { type: 'bandpass', hz: [360, 900], q: 0.8 } });
    });
  } },
  // the same call from deeper down, torn, and it breaks off instead of hanging there
  rage: { gap: 400, play({ tone, noise }, v) {
    for (const [k, gain] of [[1, 0.36], [1.5, 0.12], [1.012, 0.26]]) tone({ dur: 1.0, attack: 0.05, hold: 0.55, wave: 'sawtooth', hz: [70 * k, 118 * k, 132 * k, 58 * k], gain: gain * v, vibrato: { rate: 17, depth: 9 }, am: { rate: 31, depth: 0.55 }, filter: [{ type: 'lowpass', hz: [380, 1250, 900, 260], q: 2.2 }] });
    tone({ dur: 0.9, attack: 0.04, hz: [66, 44], gain: 0.4 * v });
    noise({ dur: 0.85, attack: 0.08, hold: 0.4, gain: 0.2 * v, filter: { type: 'bandpass', hz: [420, 1100, 380], q: 0.9 }, am: { rate: 31, depth: 0.5 } });
  } },
  // horn on stone
  grind: { gap: 80, play({ noise, tone }, v) {
    noise({ dur: 0.44, attack: 0.05, hold: 0.55, gain: 1.7 * v, filter: { type: 'bandpass', hz: [1700, 2900, 1500], q: 3.2 }, am: { rate: 27, depth: 0.85, wave: 'square' } });
    noise({ dur: 0.42, attack: 0.04, hold: 0.5, gain: 0.8 * v, filter: { hz: 340 }, am: { rate: 27, depth: 0.6 } });
    tone({ dur: 0.3, wave: 'triangle', hz: [430, 380], gain: 0.05 * v });
  } },

  // --- a side that has just broken ---
  // something hard closes around all of them
  shell: { gap: 200, play({ tone, noise }, v) { for (const [at, hz] of [[0, 310], [0.09, 415]]) { tone({ at, dur: 0.26, attack: 0.004, wave: 'triangle', hz: [hz, hz * 0.94], gain: 0.34 * v }); noise({ at, dur: 0.05, attack: 0.001, gain: 0.45 * v, filter: { type: 'bandpass', hz: 1500, q: 1.6 } }); } } },
  // and a layer of it bursts
  chink: { gap: 80, play({ tone, noise }, v) { noise({ dur: 0.06, attack: 0.001, gain: 0.7 * v, filter: { type: 'highpass', hz: 1800 } }); [[0, 1250], [0.05, 1640], [0.11, 1080]].forEach(([at, hz]) => tone({ at, dur: 0.1, attack: 0.002, wave: 'triangle', hz: [hz, hz * 0.8], gain: 0.16 * v })); } },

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
  // points, in the match: the more they are, the lower the blow under them and the more notes go up over it
  score: { gap: 50, play({ tone, noise }, v) {
    tone({ dur: 0.14 + 0.6 * v, attack: 0.002, hz: [190 - 110 * v, 30], gain: 0.35 + 0.6 * v }); if (v > 0.5) noise({ dur: 0.5 * v, attack: 0.002, gain: 0.45 * v, filter: { hz: [1300, 120] } });
    const n = 1 + Math.round(6 * v), up = [523, 659, 784, 1047, 1319, 1568, 2093]; for (let i = 0; i < n; i++) tone({ at: 0.03 + i * 0.055, dur: i === n - 1 ? 0.2 + 0.5 * v : 0.1, attack: 0.003, wave: 'triangle', hz: [up[i], up[i] * 1.004], gain: 0.13 + 0.1 * v });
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
  // the wind that brings the brambles: it swells, howls a little and dies away
  gust: { gap: 600, play({ noise }, v) {
    noise({ dur: 2.1, attack: 0.35, hold: 0.35, gain: 0.85 * v, filter: { type: 'bandpass', hz: [320, 1050, 260], q: 0.8 }, am: { rate: 5, depth: 0.3 } });
    noise({ dur: 1.7, attack: 0.4, hold: 0.3, gain: 0.5 * v, filter: { type: 'bandpass', hz: [620, 1350, 540], q: 7 } });
  } },
  // a herd on its way, felt more than heard
  rumble: { gap: 500, play({ noise, tone }, v) {
    noise({ dur: 1.5, attack: 0.3, hold: 0.45, gain: 1.1 * v, filter: { hz: [150, 260, 110] }, am: { rate: 17, depth: 0.6 } }); tone({ dur: 1.4, attack: 0.25, hz: [46, 58, 40], gain: 0.4 * v });
  } },
  whoosh: { gap: 60, play({ noise }, v) { noise({ dur: 0.26, attack: 0.09, hold: 0.45, gain: 0.95 * v, filter: { type: 'bandpass', hz: [500, 2300, 700], q: 1.2 } }); } },
  // the herd breaks: a roll that climbs, louder and faster, and bursts at 0.46. handlers.js holds the picture until then
  break: { gap: 400, over: true, play({ tone, noise }, v) {
    [[0, 0.26], [0.13, 0.38], [0.24, 0.52], [0.33, 0.7], [0.4, 0.78]].forEach(([at, gain], i) => { tone({ at, dur: 0.24, attack: 0.004, wave: 'triangle', hz: [196 * 1.189 ** i, 98 * 1.189 ** i], gain: gain * v }); noise({ at, dur: 0.05, attack: 0.002, gain: gain * 0.6 * v, filter: { type: 'bandpass', hz: 1500 + 500 * i, q: 1 } }); });
    for (const k of [1, 1.5]) tone({ dur: 0.47, attack: 0.44, wave: 'sawtooth', hz: [98 * k, 147 * k, 392 * k], gain: 0.24 * v, filter: { hz: [500, 4600], q: 1.2 } });
    noise({ at: 0.46, dur: 0.12, attack: 0.001, gain: 0.62 * v, filter: { type: 'highpass', hz: 1700 } }); tone({ at: 0.46, dur: 0.7, attack: 0.002, hz: [210, 42], gain: 0.8 * v });
    [392, 494, 587, 784, 1175].forEach((hz, i) => tone({ at: 0.46, dur: 1.7 - i * 0.15, attack: 0.003, wave: i < 3 ? 'sawtooth' : 'triangle', hz, gain: 0.14 * v, filter: { hz: [6000, 700] } }));
  } },
  // you break: the loudest comes first, and it sinks and fades from there
  broken: { gap: 400, over: true, play({ tone, noise }, v) {
    noise({ dur: 0.14, attack: 0.001, gain: 0.6 * v, filter: { type: 'highpass', hz: 1300 } }); tone({ dur: 2, attack: 0.002, hz: [230, 74, 31], gain: 0.75 * v });
    for (const hz of [311, 330, 165]) tone({ dur: 2.4, attack: 0.003, wave: 'sawtooth', hz: [hz, hz * 0.72, hz * 0.4], gain: 0.15 * v, filter: { hz: [4200, 900, 160] } });
    [[0.32, 0.45], [0.64, 0.26], [0.96, 0.14]].forEach(([at, gain], i) => { tone({ at, dur: 0.45, attack: 0.004, wave: 'triangle', hz: [165 * 0.84 ** i, 55 * 0.84 ** i], gain: gain * v }); noise({ at, dur: 0.07, attack: 0.002, gain: gain * 0.5 * v, filter: { hz: 900 - 220 * i } }); });
  } },
  brave: { gap: 80, play({ tone }, v) { tone({ at: 0.18, dur: 0.3, attack: 0.04, wave: 'triangle', hz: [440, 660], gain: 0.2 * v }); tone({ at: 0.28, dur: 0.34, attack: 0.04, hz: [660, 990], gain: 0.13 * v }); } },

  // --- the ship ---
  // Nothing on the plains sounds like this: pure tones that wobble and glide, with a buzz inside, and never any noise.
  arrive: { gap: 300, play({ tone }, v) {
    tone({ dur: 0.95, attack: 0.25, hold: 0.5, hz: [1500, 520, 700], gain: 0.13 * v, vibrato: { rate: 11, depth: 34 } });
    tone({ dur: 0.95, attack: 0.3, hold: 0.5, wave: 'triangle', hz: [750, 262, 350], gain: 0.13 * v, vibrato: { rate: 11, depth: 14 }, am: { rate: 46, depth: 0.7 } });
  } },
  // time winds down for everybody else
  slowing: { gap: 300, play({ tone }, v) {
    tone({ dur: 2.1, attack: 0.03, hold: 0.4, hz: [392, 220, 110, 55, 41], gain: 0.2 * v, vibrato: { rate: 5, depth: 6 } });
    tone({ dur: 2.1, attack: 0.03, hold: 0.4, wave: 'triangle', hz: [784, 440, 220, 110, 82], gain: 0.09 * v, am: { rate: 13, depth: 0.8 } });
  } },
  blip: { gap: 40, play({ tone }, v) { tone({ dur: 0.09, attack: 0.004, hz: [1320, 1980], gain: 0.13 * v }); tone({ at: 0.07, dur: 0.12, attack: 0.004, hz: [1980, 1760], gain: 0.1 * v, vibrato: { rate: 30, depth: 60 } }); } },
  // up and down twice, like its light
  scan: { gap: 300, play({ tone }, v) {
    tone({ dur: 1.3, attack: 0.12, hold: 0.85, hz: [420, 1260, 420, 1260, 420], gain: 0.13 * v, vibrato: { rate: 24, depth: 30 } });
    tone({ dur: 1.3, attack: 0.2, hold: 0.85, wave: 'triangle', hz: [105, 210, 105, 210, 105], gain: 0.2 * v, am: { rate: 38, depth: 0.8 } });
  } },
  charged: { gap: 300, play({ tone }, v) { tone({ dur: 0.44, attack: 0.3, hz: [160, 1900], gain: 0.13 * v, vibrato: { rate: 34, depth: 60 } }); tone({ dur: 0.44, attack: 0.3, wave: 'triangle', hz: [80, 480], gain: 0.16 * v, am: { rate: 60, depth: 0.9, wave: 'square' } }); } },
  taze: { gap: 300, play({ tone }, v) {
    for (let i = 0; i < 5; i++) tone({ at: i * 0.095, dur: 0.085, attack: 0.003, wave: 'sawtooth', hz: [2400 - i * 250, 260], gain: 0.11 * v, vibrato: { rate: 90, depth: 420 } });
    tone({ dur: 0.62, attack: 0.004, wave: 'square', hz: [130, 62], gain: 0.1 * v, am: { rate: 52, depth: 1, wave: 'square' } });
    tone({ at: 0.46, dur: 0.5, attack: 0.02, hz: [980, 210], gain: 0.13 * v, vibrato: { rate: 15, depth: 44 } });
  } },
  // it hums for as long as something hangs from the light
  lift: { gap: 300, play({ tone }, v) {
    tone({ dur: 1.2, attack: 0.2, hold: 0.7, hz: [230, 640, 700, 640, 330], gain: 0.14 * v, vibrato: { rate: 8, depth: 26 } });
    tone({ dur: 1.2, attack: 0.2, hold: 0.7, wave: 'triangle', hz: [115, 160, 170, 160, 90], gain: 0.2 * v, am: { rate: 21, depth: 0.75 } });
  } },
  eureka: { gap: 300, play({ tone }, v) { [880, 1175, 1480, 2217].forEach((hz, i) => tone({ at: i * 0.075, dur: i === 3 ? 0.7 : 0.16, attack: 0.005, hz: [hz, hz * 1.01], gain: 0.14 * v, vibrato: { rate: 14, depth: 22 } })); tone({ at: 0.225, dur: 0.7, attack: 0.01, wave: 'triangle', hz: [554, 560], gain: 0.12 * v, am: { rate: 28, depth: 0.6 } }); } },
  // wrong: down, and down again, with the buzz louder than the tone
  puzzled: { gap: 300, play({ tone }, v) { [[0, 415, 370, 0.24], [0.25, 294, 139, 0.62]].forEach(([at, a, b, dur]) => {
    tone({ at, dur, attack: 0.01, hold: 0.6, hz: [a, b], gain: 0.17 * v, vibrato: { rate: 17, depth: 22 } });
    tone({ at, dur, attack: 0.01, hold: 0.6, wave: 'square', hz: [a / 2, b / 2], gain: 0.07 * v, am: { rate: 44, depth: 1, wave: 'square' } });
  }); } },
  // the wild area: something new has been registered, a token goes down or comes back, and what comes before each answer
  note: { gap: 60, play({ tone }, v) { [[0, 740], [0.07, 1110], [0.14, 1660]].forEach(([at, hz]) => tone({ at, dur: 0.13, attack: 0.004, hz: [hz, hz * 1.03], gain: 0.13 * v, vibrato: { rate: 18, depth: 14 } })); } },
  // a step of the wild area begins, or in a fight the round waits for the player: it flies in, and two notes say here it is
  turn: { gap: 300, play({ tone, noise }, v) { noise({ dur: 0.36, attack: 0.13, hold: 0.4, gain: 0.5 * v, filter: { type: 'bandpass', hz: [420, 3000, 800], q: 1.3 } }); tone({ dur: 0.2, attack: 0.08, hz: [220, 1100], gain: 0.13 * v, vibrato: { rate: 30, depth: 40 } }); [[0.15, 740, 0.14], [0.27, 1110, 0.55]].forEach(([at, hz, dur]) => { tone({ at, dur, attack: 0.006, hz: [hz, hz * 1.005], gain: 0.15 * v, vibrato: { rate: 13, depth: 16 } }); tone({ at, dur, attack: 0.006, wave: 'triangle', hz: [hz / 2, hz / 2], gain: 0.14 * v, am: { rate: 28, depth: 0.4 } }); }); } },
  coin: { gap: 60, play({ tone }, v) { tone({ dur: 0.09, attack: 0.003, hz: [1320, 880], gain: 0.14 * v }); tone({ at: 0.05, dur: 0.3, attack: 0.004, wave: 'triangle', hz: [660, 654], gain: 0.13 * v, am: { rate: 30, depth: 0.5 } }); } },
  back: { gap: 60, play({ tone }, v) { tone({ dur: 0.22, attack: 0.004, hz: [780, 330], gain: 0.12 * v, vibrato: { rate: 20, depth: 18 } }); } },
  roll: { gap: 200, play({ tone }, v) { for (let i = 0, at = 0; at < 1.15; i++) { const k = at / 1.15; tone({ at, dur: 0.075, attack: 0.003, wave: 'triangle', hz: [150 + 210 * k, 95 + 120 * k], gain: (0.13 + 0.2 * k) * v }); tone({ at, dur: 0.04, attack: 0.002, hz: [900 + 700 * k, 700], gain: 0.035 * v }); at += 0.105 - 0.055 * k; } } },
  leave: { gap: 300, play({ tone }, v) { tone({ dur: 0.5, attack: 0.05, hz: [560, 2300], gain: 0.1 * v, vibrato: { rate: 13, depth: 40 } }); tone({ dur: 0.45, attack: 0.05, wave: 'triangle', hz: [280, 1150], gain: 0.08 * v, am: { rate: 46, depth: 0.7 } }); } },

  // --- the screen ---
  tap: { gap: 30, play({ tone }, v) { tone({ dur: 0.05, wave: 'triangle', hz: [620, 480], gain: 0.2 * v }); } },
  // the bell of a fight: struck twice, and what rings are the parts of a real one, which are never in tune with each other
  bell: { gap: 300, over: true, play({ tone, noise }, v) { for (const [at, k] of [[0, 0.75], [0.2, 1]]) { [[1, 1.5, 0.3], [2.01, 1.1, 0.2], [2.74, 0.75, 0.16], [4.1, 0.4, 0.1], [5.43, 0.22, 0.08]].forEach(([r, dur, g]) => tone({ at, dur, attack: 0.002, hz: 830 * r, gain: g * k * v })); noise({ at, dur: 0.03, gain: 0.3 * k * v, filter: { type: 'highpass', hz: 3200 } }); } } },
  // a hard fight has no bell, but a drum: three slow blows, each harder than the one before. And at the end of a round three that go away
  drums: { gap: 600, over: true, play(synth, v) { [0.62, 0.78, 1].forEach((k, i) => drum(synth, i * 0.42, k * v, 1, i === 2 ? 2.6 : 1.6)); } },
  drumsOver: { gap: 600, over: true, play(synth, v) { [0.85, 0.62, 0.42].forEach((k, i) => drum(synth, i * 0.5, k * v, 0.86 - i * 0.06, i === 2 ? 2.8 : 1.8)); } },
  won: { gap: 900, play({ tone }, v) { [196, 247, 294, 392].forEach((hz, i) => { tone({ at: i * 0.14, dur: i === 3 ? 1.3 : 0.4, attack: 0.02, wave: 'triangle', hz, gain: 0.26 * v }); tone({ at: i * 0.14, dur: 0.24, hz: [hz / 2, hz / 4], gain: 0.3 * v }); }); } },
  lost: { gap: 900, play({ tone }, v) { [220, 185, 147].forEach((hz, i) => tone({ at: i * 0.27, dur: i === 2 ? 1.4 : 0.5, attack: 0.03, wave: 'triangle', hz: [hz, hz * 0.97], gain: 0.28 * v })); } },
};
