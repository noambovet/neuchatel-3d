// Rue de la Collégiale. Local x east, z south. Keep both the edging and
// the paving on the same curved line through the bend beside the stair.
export function roundBend(points: number[][]) {
 if (points.at(-1)?.[0] !== -188.095) return points;
 let p = points;
 for (let pass = 0; pass < 7; pass++) {
  p = p.map(([x, z], i) =>
   i && i < p.length - 1 && z > -162
    ? [(p[i - 1][0] + 2 * x + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * z + p[i + 1][1]) / 4]
    : [x, z]
  );
 }
 return p;
}

// Draw onto the existing south-up ID mask, in metres. Keep the flush
// walk continuous at the parking mouths, with no raised lip across them.
export function parvisPaving(ids: Uint8Array, w: number, curbs: number[][][]) {
 const canvas = document.createElement('canvas');
 const scale = w / 196;
 canvas.width = Math.round(86 * scale);
 canvas.height = Math.round(58 * scale);
 const ctx = canvas.getContext('2d')!;
 ctx.setTransform(scale, 0, 0, -scale, 205 * scale, -115 * scale);
 function patch(id: number, points: number[][], width = 0) {
  ctx.beginPath();
  for (const [x, z] of points) ctx.lineTo(x, z);
  ctx.fillStyle = ctx.strokeStyle = 'rgb(' + id + ',0,0)';
  if (width) {
   ctx.lineWidth = width;
   ctx.lineJoin = 'round';
   ctx.stroke();
  } else ctx.fill();
 }
 patch(32, [
  [-197, -136],
  [-145, -163],
  [-140, -162],
  [-135, -155],
  [-145, -149],
  [-171, -140],
  [-194, -131]
 ]);
 patch(79, [
  [-194, -131.4],
  [-171, -140.8],
  [-156, -146.2],
  [-145, -149.8],
  [-136, -155.2],
  [-131, -158],
  [-132, -150],
  [-140, -143],
  [-175, -128],
  [-187, -118],
  [-191, -120],
  [-195, -127]
 ]);
 patch(76, [
  [-200, -128],
  [-195, -131],
  [-191, -128],
  [-187, -120],
  [-195, -116]
 ]);
 const path = curbs.find(p => p.at(-1)?.[0] === -188.095);
 if (path) {
  const walk = path.filter(([, z]) => z >= -158);
  patch(79, walk, 4.2);
  patch(187, walk, 1.72);
  patch(115, walk, 1.46);
 }
 // The building side has blue parallel parking beyond the carriageway.
 patch(
  79,
  [
   [-178, -124.1],
   [-138, -140.6]
  ],
  3.05
 );
 const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
 for (let j = 0; j < canvas.height; j++)
  for (let i = 0; i < canvas.width; i++) {
   const n = 4 * (j * canvas.width + i);
   if (pixels[n + 3] > 127) ids[(21 * scale + j) * w + 57 * scale + i] = pixels[n];
  }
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
