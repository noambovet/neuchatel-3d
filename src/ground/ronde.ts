import type {TerrainGrid} from '../data/geography';

// East, up, south in metres. Centre of the walking surface, from the
// esplanade to the Hochberg stair. See docs/places/chemin-de-ronde.md.
export const ronde: [number, number, number][] = [
 [-204, 45.18, -192.2],
 [-198.6, 44.12, -195.35],
 [-197.7, 44.08, -196.55],
 [-176.43, 44.08, -207.67],
 [-168.74, 44.08, -211.37],
 [-153.25, 44.08, -219.49],
 [-148.4, 44.08, -222.02],
 [-143.6, 41.08, -224.72],
 [-139, 41.08, -227.5],
 [-132, 40.25, -232.25],
 [-125, 38.67, -237.95],
 [-122.1, 38.22, -241.75],
 [-119.5, 38.05, -241.87],
 [-116.5, 37.48, -241.82],
 [-113, 36.92, -239.5],
 [-105, 35, -227.3],
 [-99, 33.32, -216],
 [-94, 31.62, -206.9],
 [-92.6, 31.14, -204.65],
 [-91.5, 30.1, -202.86],
 [-90.1, 29.1, -200.1],
 [-87.1, 29.52, -193],
 [-86.35, 29.72, -188.4],
 [-86.095, 29.86, -184.8],
 // A level stone landing spans the turn under the oak frame.
 [-85.7085, 31.4, -182.319],
 [-85.539, 31.4, -181.859],
 [-83.943, 33.36, -179.26]
];
export const flights: Record<number, number> = {6: 18, 18: 6, 19: 6, 23: 9, 25: 11};

// Project onto the nearest segment, including the tight turns at the gates.
// The camera follows the pitch rather than bouncing up each individual rise.
function nearest(x: number, z: number, r: number, first = 0, ease = false) {
 let best = r * r,
  h: number | undefined;
 for (let i = first; i < ronde.length - 1; i++) {
  const [a, y, b] = ronde[i],
   [u, w, v] = ronde[i + 1],
   dx = u - a,
   dz = v - b;
  const t = Math.min(1, Math.max(0, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz)));
  const d = (x - a - dx * t) ** 2 + (z - b - dz * t) ** 2;
  if (d < best) {
   best = d;
   // Ease into the pitch over the first and last half tread. Keep the
   // survey and terrain linear, and leave level landings exactly level.
   const f = ease && flights[i] ? Math.min(t, 1 - t) * flights[i] : 1;
   h = y + (w - y) * (f < 0.5 ? t + ((t < 0.5 ? -1 : 1) * f * (1 - 2 * f) ** 2) / flights[i] : t);
  }
 }
 return h;
}
export function rondeHeight(x: number, z: number) {
 if (x < -205 || x > -83 || z < -243 || z > -177) return;
 return nearest(x, z, 0.69, 0, true);
}
export function rondeFloor(x: number, y: number, z: number) {
 const h = rondeHeight(x, z);
 if (h !== undefined && y > h - 0.35 && y < h + 3.1) return h;
}

// Lower only the backing under the exposed path. The bridge spans the ravine.
export function rondeGrade(t: TerrainGrid) {
 const dx = t.width / (t.columns - 1),
  dz = t.depth / (t.rows - 1);
 for (let j = Math.max(0, Math.floor((-247 - t.minZ) / dz)); j <= (-181 - t.minZ) / dz; j++)
  for (let i = Math.floor((-206 - t.minX) / dx); i <= (-80 - t.minX) / dx; i++) {
   const x = t.minX + i * dx,
    z = t.minZ + j * dz;
   if (dx > 1 && z > -226) continue;
   if (x < -151 && (x > -188 || dx > 1)) continue;
   const h = nearest(x, z, dx > 1 ? 4 : 1.32, x < -188 ? 0 : 6);
   if (h === undefined) continue;
   const at = j * t.columns + i;
   t.heights[at] = Math.min(t.heights[at], 429 + h - (dx > 1 ? 1.1 : 0.15));
  }
}

// Apertures in two solid surveyed shells. Keep the wall above each lintel.
export const rondeOpenings = `
if(abs(vCityPos.x+120.78)<1.18 && abs(vCityPos.z+241.82)<.92 && vCityPos.y>37.7 && vCityPos.y<40.5)discard;
if(vCityPos.y>29.3 && vCityPos.y<32.55+.16*(vCityPos.z+187.9) && abs(vCityPos.z+184.6)<4.1 && abs(vCityPos.x+85.8065-.115*(vCityPos.z+182.2935))<.92)discard;
`;
