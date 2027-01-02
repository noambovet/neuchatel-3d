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
  [-195, -126],
  [-191, -128],
  [-187, -120],
  [-191, -118]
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
