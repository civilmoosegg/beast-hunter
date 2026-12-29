// Two ways of making a sound from nothing: a gliding tone, and filtered noise. sounds.js mixes them.
export function createSynth(ac) {
  const hiss = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), data = hiss.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  const shape = (param, t, dur, gain, attack, hold) => {
    param.setValueAtTime(0.0001, t);
    param.exponentialRampToValueAtTime(Math.max(gain, 0.0002), t + attack);
    if (hold) param.setValueAtTime(Math.max(gain, 0.0002), t + Math.max(attack, dur * hold));
    param.exponentialRampToValueAtTime(0.0001, t + dur);
  };
  const glide = (param, t, dur, points) => {
    const list = Array.isArray(points) ? points : [points];
    param.setValueAtTime(list[0], t);
    list.slice(1).forEach((v, i) => param.exponentialRampToValueAtTime(v, t + dur * (i + 1) / (list.length - 1)));
  };
  function finish(source, out, t, dur, { gain = 0.5, attack = 0.005, hold = 0, filter, am }) {
    let node = source;
    if (filter) for (const f of [filter].flat()) { const q = ac.createBiquadFilter(); q.type = f.type || 'lowpass'; q.Q.value = f.q ?? 0.8; glide(q.frequency, t, dur, f.hz); node.connect(q); node = q; }
    if (am) { const g = ac.createGain(), lfo = ac.createOscillator(), depth = ac.createGain(); g.gain.value = 1 - am.depth / 2; depth.gain.value = am.depth / 2; lfo.type = am.wave || 'sine'; lfo.frequency.value = am.rate; lfo.connect(depth).connect(g.gain); lfo.start(t); lfo.stop(t + dur); node.connect(g); node = g; }
    const amp = ac.createGain(); shape(amp.gain, t, dur, gain, attack, hold);
    node.connect(amp).connect(out);
    source.start(t, source.buffer ? Math.random() * 1.5 : undefined); source.stop(t + dur + 0.02);
  }

  // hz and filter.hz can be a number or a list to glide through
  // slow: everything takes this many times longer, and sounds as much lower, like a tape
  return (out, t0, slow = 1) => {
    const low = hz => [hz].flat().map(v => v / slow), drag = o => (slow === 1 ? o : { ...o, attack: (o.attack ?? 0.005) * slow, ...(o.filter && { filter: [o.filter].flat().map(f => ({ ...f, hz: low(f.hz) })) }) });
    return {
      tone({ at = 0, dur = 0.2, hz = 200, wave = 'sine', vibrato, ...o }) {
        at *= slow; dur *= slow; hz = low(hz); o = drag(o);
        const s = ac.createOscillator(), t = t0 + at; s.type = wave; glide(s.frequency, t, dur, hz);
        if (vibrato) { const l = ac.createOscillator(), d = ac.createGain(); l.frequency.value = vibrato.rate; d.gain.value = vibrato.depth; l.connect(d).connect(s.frequency); l.start(t); l.stop(t + dur); }
        finish(s, out, t, dur, o);
      },
      noise({ at = 0, dur = 0.2, ...o }) {
        at *= slow; dur *= slow; o = drag(o);
        const s = ac.createBufferSource(), t = t0 + at; s.buffer = hiss; s.loop = true;
        finish(s, out, t, dur, o);
      },
    };
  };
}
