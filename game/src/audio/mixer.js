// Plays named sounds from sounds.js, with volume, mute and left-right position.
// Browsers stay silent until the first click, so nothing exists before wake().
import { createSynth } from './synth.js';
import { SOUNDS } from './sounds.js';

export function createMixer(settings) {
  let ac, master, effects, wind, synth, asleep = 0;
  const last = {}, files = {};
  const level = () => (settings.get('muted') ? 0 : settings.get('volume') ** 1.5);

  function wake() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) return;
    ac = new Context();
    const press = ac.createDynamicsCompressor(); press.threshold.value = -16; press.ratio.value = 5; press.release.value = 0.16;
    master = ac.createGain(); master.gain.value = level(); master.connect(press).connect(ac.destination);
    effects = ac.createGain(); effects.gain.value = 0.85; effects.connect(master);
    synth = createSynth(ac);
    breeze();
    for (const s of Object.values(SOUNDS)) s.files?.forEach(load);
  }
  // wind over the plains, never quite even
  function breeze() {
    const b = ac.createBuffer(1, ac.sampleRate * 6, ac.sampleRate), d = b.getChannelData(0); let v = 0;
    for (let i = 0; i < d.length; i++) { v = v * 0.985 + (Math.random() * 2 - 1) * 0.015; d[i] = v * 5 * Math.min(1, i / 9000, (d.length - i) / 9000); }
    const s = ac.createBufferSource(); s.buffer = b; s.loop = true;
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.7;
    const l = ac.createOscillator(), depth = ac.createGain(); l.frequency.value = 0.09; depth.gain.value = 180; l.connect(depth).connect(f.frequency); l.start();
    wind = ac.createGain(); wind.gain.value = 0.16; s.connect(f).connect(wind).connect(master); s.start();
  }
  async function load(url) {
    try { files[url] = await ac.decodeAudioData(await (await fetch(url)).arrayBuffer()); } catch { console.warn('Could not load the sound', url); }
  }
  settings.listen(k => { if (master && (k === 'volume' || k === 'muted')) master.gain.setTargetAtTime(level(), ac.currentTime, 0.03); });

  return {
    wake,
    // x: -1 left, 1 right. power: 0 to 1. slow: how many times longer and lower it sounds
    play(name, { x = 0, power = 1, slow = 1 } = {}) {
      const s = SOUNDS[name];
      if (!s) return console.warn('No sound called', name);
      if (!ac || ac.state !== 'running' || !level() || performance.now() < asleep && !s.over) return;
      const now = performance.now();
      if (now - (last[name] ?? -1e9) < s.gap) return;
      last[name] = now;
      const pan = ac.createStereoPanner(); pan.pan.value = x * 0.65; pan.connect(effects);
      if (s.files) {
        const b = files[s.files[Math.floor(Math.random() * s.files.length)]]; if (!b) return;
        const n = ac.createBufferSource(), g = ac.createGain(); g.gain.value = power; n.buffer = b; n.playbackRate.value = 1 / slow; n.connect(g).connect(pan); n.start();
      } else s.play(synth(pan, ac.currentTime + 0.005, slow), power);
    },
    // the plains go quiet for a moment
    hush(ms) {
      asleep = performance.now() + ms * 0.7;
      if (!wind) return;
      const t = ac.currentTime; wind.gain.cancelScheduledValues(t); wind.gain.setTargetAtTime(0.0001, t, 0.08); wind.gain.setTargetAtTime(0.16, t + ms / 1000, 0.7);
    },
    pause() { ac?.suspend(); }, resume() { ac?.resume(); },
    get state() { return ac?.state || 'asleep'; },
  };
}
