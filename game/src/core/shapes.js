// Outlines that are drawn both on the map and in the interface, in a square of 24 by 24.
// A burst: hits harder.
export const BURST = 'M' + Array.from({ length: 16 }, (_, i) => { const r = i % 2 ? 5.4 : 11, a = i * Math.PI / 8; return `${(12 + r * Math.sin(a)).toFixed(1)} ${(12 - r * Math.cos(a)).toFixed(1)}`; }).join('L') + 'z';
