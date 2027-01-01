// Outlines that are drawn both on the map and in the interface, in a square of 24 by 24.
// Three claw marks: hits harder.
export const CLAWS = [6, 12.5, 19].map((x, i) => { const top = [4, 2, 4][i], end = [20, 22, 20][i]; return `M${x + 1.5} ${top}Q${x + 0.6} 12 ${x - 4} ${end}Q${x + 6} 14 ${x + 1.5} ${top}z`; }).join('');
// What the dummy of the match can shoot, each with where it leaves from
export const BEAMS = {
  line: { solid: 'M4 8h13.500V4.500L23 12l-5.500 7.500V16H4z', from: [4.5, 12] },
  star: { line: 'M12 13.200V2.500M12 13.200l-9 5.200M12 13.200l9 5.200', from: [12, 13.2] },
  fan: { solid: 'M3.500 12L20 3a17.500 17.500 0 010 18z', from: [4, 12] },
  half: { solid: 'M8.500 1.500a10.500 10.500 0 010 21z', from: [8, 12] },
};
// How much more or less than always, as it is written everywhere
export const signed = n => (n ? (n > 0 ? '+' : '−') + Math.abs(n) : '=');
// A symbol for each beast, for what it does: it is how they are told apart on the map. line: drawn as a stroke. solid: filled in
export const SIGNS = {
  restless: { line: 'M9 5.500l6.500 6.500L9 18.500M15 5.500l6.500 6.500-6.500 6.500M2.500 9h5M2.500 15h5' },      // it charges
  wary: { line: 'M4.500 10v4M9 8a7 7 0 010 8M13.500 5.500a11 11 0 010 13M18 3a15 15 0 010 18' },      // it calls
  dominant: { solid: 'M12 1.500l2.500 5.800 5.300-3-1.700 5.900 5 1.800-5 2.300 2.200 5.800-5.900-2.300L12 22.500l-2.400-4.700-5.900 2.300 2.200-5.800-5-2.300 5-1.800-1.700-5.900 5.300 3z' },      // it strikes
  finisher: { solid: 'M12 23l-3-8.500L1.500 3.500l8 4L12 2l2.500 5.500 8-4L15 14.500z' },      // it dives with its wings folded
  scavenger: { solid: 'M6.200 3.200a3 3 0 00-2.700 4.300 3 3 0 103.900 3.900l5.200 5.200a3 3 0 103.900 3.900 3 3 0 104.300-4.300 3 3 0 10-3.900-3.900l-5.200-5.200a3 3 0 10-3.900-3.900 3 3 0 00-1.600 0z' },      // a bone
  thrower: { solid: 'M16.500 10.500a5.800 5.800 0 100 11.600 5.800 5.800 0 000-11.600z', line: 'M2.500 16C3 8.500 8 3.800 14.500 3.500M7 18.500c.200-3.600 1.600-6.400 3.800-8.200' },      // a stone, on its way
  nimble: { line: 'M2.500 8.500h11a3 3 0 10-3-3M2.500 13h16a3.200 3.200 0 11-3.200 3.200M2.500 17.500h7' },      // a gust
  territorial: { line: 'M5.500 22V2.800', solid: 'M6 2.500c5-1.800 8 2.500 15 .300l-3 5.400 3 5.400c-7 2.200-10-2.100-15-.300z' },      // its flag
  cheeky: { line: 'M12 2.500a9.500 9.500 0 100 19 9.500 9.500 0 000-19zM8.300 8.300v1.800M15.700 8.300v1.800M7 13.500h10', solid: 'M10.500 13.500h5.500v2.700a2.750 2.750 0 01-5.500 0z' },      // it sticks its tongue out
  rest: { solid: 'M20.5 14.8A9 9 0 019.2 3.5a9 9 0 1011.3 11.3z' },
};
