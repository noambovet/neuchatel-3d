// Coordinates in metres along and across the straight portion of 31695806.
// The positive normal points towards the houses. Widths are fitted, not surveyed.
export const angle = Math.atan2(15.83, 38.36);
export const halfRoad = 2.175;
export const walkWidth = 1.5;
export const parallel = {start: 2.4, count: 6, length: 5.8, width: 2.16};
export const wallBays = [
 [-2.4, 3],
 [8.95, 2],
 [17.5, 2],
 [25.75, 4]
];
export const bayWidth = 2.55;
export const bayDepth = 5;
export function frame(s: number, d: number): [number, number] {
 const c = Math.cos(angle),
  t = Math.sin(angle);
 return [-176.54 + s * c + d * t, -127.04 - s * t + d * c];
}
export function along(x: number, z: number) {
 return (x + 176.54) * Math.cos(angle) - (z + 127.04) * Math.sin(angle);
}
// Carry the walking strip behind the parallel row. Taper outside the
// marking at either end, never through an occupied bay.
export function setback(s: number) {
 const t = Math.max(
  0,
  Math.min(1, (s - parallel.start + 6) / 6, (parallel.start + parallel.count * parallel.length + 5 - s) / 5)
 );
 return parallel.width * t * t * (3 - 2 * t);
}
