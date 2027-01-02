// Rue de la Collégiale. Local x east, z south. Keep both the edging and
// the paving on the same curved line through the bend beside the stair.
export function roundBend(points: number[][]) {
 const inner = points.at(-1)?.[0] === -188.095;
 const outer = points[0][0] === -82.01;
 if (!inner && !outer) return points;
 let p = points;
 for (let pass = 0; pass < 7; pass++) {
  p = p.map(([x, z], i) =>
   i && i < p.length - 1 && z > -162 && (inner || (x < -125 && z < -105))
    ? [(p[i - 1][0] + 2 * x + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * z + p[i + 1][1]) / 4]
    : [x, z]
  );
 }
 return p;
}

// Fit the half-metre grid beneath the pitched runs, including a cell
// beyond the visible tread so diagonal terrain faces stay inside stone.
export function stairBed(
 grid: import('../data/geography').TerrainGrid,
 f: {id: number; points: number[][]; width: number; start: number; end: number}
) {
 const upper = f.id === 31584708;
 if (!upper && f.id !== 31584711) return;
 const [[x, z], [u, v]] = f.points,
  dx = u - x,
  dz = v - z,
  d = Math.hypot(dx, dz);
 for (let a = -205; a <= -187; a += 0.5)
  for (let b = -143; b <= -118; b += 0.5) {
   const t = ((a - x) * dx + (b - z) * dz) / (d * d),
    side = ((a - x) * dz - (b - z) * dx) / d;
   if (
    t * d < (upper ? -1.35 : -4) ||
    (t - 1) * d > (upper ? 0.5 : 1.2) ||
    side > f.width / 2 + 0.67 ||
    side < (upper ? -2.58 : -6.5)
   )
    continue;
   const p = Math.max(0, Math.min(1, upper ? (t < 0.5 ? Math.min(t / 0.9, 0.5) : Math.max((t - 0.1) / 0.9, 0.5)) : t));
   const i = ((b - grid.minZ) * grid.columns + a - grid.minX) * 2;
   // Join the cobbled crossing to the upper foot with a gentle fall.
   const level = 429 + f.start + (f.end - f.start) * p - (upper ? 0 : Math.min(0, t * d) * 0.065);
   if (upper && t <= 0) {
    grid.heights[i] = level + 0.016;
    continue;
   }
   const blend = upper ? 1 : Math.min(1, (side + 6.5) / 1.8);
   grid.heights[i] +=
    (level - (t <= 0 || (side < -2.38 && !upper) ? 0 : Math.min(0.105, t * d * 0.28)) - grid.heights[i]) * blend;
  }
}
