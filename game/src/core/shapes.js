// Outlines that are drawn both on the map and in the interface, in a square of 24 by 24.
// Three claw marks: hits harder.
export const CLAWS = [6, 12.5, 19].map((x, i) => { const top = [4, 2, 4][i], end = [20, 22, 20][i]; return `M${x + 1.5} ${top}Q${x + 0.6} 12 ${x - 4} ${end}Q${x + 6} 14 ${x + 1.5} ${top}z`; }).join('');
