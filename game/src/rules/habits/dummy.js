// The dummy of the training. Its turn comes like everybody else's, and it does nothing with it. Tazed, it only spins and sparks.
const IDLES = ['stretch', 'signal', 'spin', 'signal', 'stretch'];
export function dummy(u, R) { R.log(u, 'idle', { how: u.out ? 'fizz' : IDLES[R.beat] }); }
