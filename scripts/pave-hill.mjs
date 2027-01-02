// Finish the single south-up material ID grid after prepare-hill.py.
// Run with node --experimental-strip-types scripts/pave-hill.mjs.
// All sections are in local metres. No imagery enters this raster.
import sharp from 'sharp';
import {readFileSync, writeFileSync} from 'node:fs';
import {roundBend, stairBed} from '../src/ground/parvis.ts';
import {angle, along, walkWidth, setback} from '../src/ground/parvisLayout.ts';

const root = new URL('../public/data/', import.meta.url);
const data = JSON.parse(readFileSync(new URL('hill.json', root)));
const file = new URL('hill-paving.png', root);
const {
 data: ids,
 info: {width: w, height: h}
} = await sharp(readFileSync(file)).greyscale().raw().toBuffer({resolveWithObject: true});
const scale = w / data.width;
const X = x => (x - data.minX) * scale,
 Y = z => (data.minZ + data.depth - z) * scale;
// Scan at pixel centres. Exact IDs avoid spurious grass and drain colours
// from antialiased strokes. One owner per pixel, including shared edges.
function fill(id, points) {
 const p = points.map(([x, z]) => [X(x), Y(z)]),
  rows = p.map(a => a[1]);
 for (let j = Math.max(0, Math.floor(Math.min(...rows))); j < Math.min(h, Math.ceil(Math.max(...rows))); j++) {
  const cuts = [],
   y = j + 0.5;
  for (let i = 0; i < p.length; i++) {
   const [x, a] = p[i],
    [u, b] = p[(i + 1) % p.length];
   if (a > y !== b > y) cuts.push(x + ((u - x) * (y - a)) / (b - a));
  }
  cuts.sort((a, b) => a - b);
  for (let i = 0; i < cuts.length; i += 2)
   ids.fill(id, j * w + Math.max(0, Math.ceil(cuts[i] - 0.5)), j * w + Math.min(w, Math.ceil(cuts[i + 1] - 0.5)));
 }
}
const [, inner, west, outer, east] = data.curbs.map(roundBend);
// Positive normal points away from the carriageway on all four paths.
function edge(path, distance) {
 return path.map(([x, z], i) => {
  const [a, b] = path[i - 1] ?? path[i],
   [u, v] = path[i + 1] ?? path[i];
  const d = (typeof distance === 'function' ? distance(x, z, i) : distance) / Math.hypot(u - a, v - b);
  return [x - (v - b) * d, z + (u - a) * d];
 });
}
function band(id, path, a, b) {
 fill(id, edge(path, a).concat(edge(path, b).reverse()));
}
const road = 76,
 walk = 118,
 kerb = 188,
 gutter = 246,
 bays = 78,
 landing = 82;
// Follow the inside of the parapet, including the three stair openings.
// Carry the square to its other face so aerial grass cannot leak through
// the narrow gap between the OSM plaza and wall outlines.
const promenadeLine = [
 [-195.746, -136.379],
 [-187.105, -140.959],
 [-183.982, -142.617],
 [-163.135, -153.676],
 [-160.028, -155.334],
 [-143.143, -164.295]
];
fill(115, [
 [-215, -137],
 [-203.36, -139.942],
 [-200.204, -134.007],
 [-211.898, -127.803]
]);
fill(115, [...promenadeLine, [-145, -167], [-197.6, -140.5]]);
fill(32, [...promenadeLine, [-135.4, -155.3], ...data.retainingEdge.slice().reverse()]);
fill(bays, [...data.retainingEdge, [-131, -153], [-137, -140], [-176, -122], [-186, -116], [-191, -121], [-195, -130]]);
// Small forecourts between the curved footway and the house fronts.
fill(landing, [
 [-182, -112],
 [-183, -120],
 [-166, -126],
 [-164, -108],
 [-178, -106]
]);
fill(landing, [
 [-191, -118],
 [-185, -107],
 [-188, -103],
 [-194, -114]
]);
// A single contiguous apron around the island and the bottom of the steps.
fill(landing, [
 [-199.4, -128],
 [-195.7, -131.3],
 [-193.91, -131.45],
 [-191.38, -132.48],
 [-189.9, -127.35],
 [-187.45, -120.1],
 [-189.1, -116.3],
 [-194, -116]
]);
// Pave right up to the café steps and wrap the apron around the
// houses. The road and footways below cut their shared edges out of it.
fill(landing, [
 [-131, -159.9],
 [-122.5, -159.9],
 [-122.5, -151],
 [-125, -143],
 [-134, -139],
 [-139, -140],
 [-132, -149]
]);
fill(bays, [
 [-137, -154.9],
 [-134, -158.8],
 [-130, -159],
 [-131, -151],
 [-139, -144],
 [-142, -150]
]);
// Replace the full old edge at the bend, including the original narrow
// drainage strip. The road stops at the same path the sidewalk starts on.
const inside = inner.slice(15),
 outside = outer.slice(97);
fill(road, [...inside, ...west.slice(0, 34), ...outside, ...east.slice(0, 16)]);
// One tangent chain from the parking curve past the stair foot.
// The local axes run towards the island and downhill respectively.
const length = Math.hypot(3.24, 6.02),
 c = 6.02 / length,
 sn = 3.24 / length;
const toe = (d, t) => [-190.03 + c * d + sn * t, -120.1 - sn * d + c * t];
function cubic(a, b, c, d) {
 return Array.from({length: 32}, (_, i) => {
  const t = i / 32,
   u = 1 - t;
  return a.map((v, k) => u ** 3 * v + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]);
 });
}
const curve = [
 ...cubic(inner[96], toe(6.2, 0.25), toe(4, 1.74), toe(1.4, 1.74)),
 toe(0.4, 1.74),
 ...cubic(toe(-0.38, 1.74), toe(-1.34, 1.74), toe(-1.38, 2.88), toe(-1.34, 3.86)),
 ...cubic(toe(-1.34, 3.86), toe(-1.3, 5), toe(-1.22, 5.9), west[8]),
 west[8]
];
const continuous = [...inner.slice(0, 96), ...curve, ...west.slice(9)];
fill(road, [...curve, toe(2, 5.8), toe(6, 4), toe(9.5, 2)]);
fill(walk, [...curve, toe(-2.44, 6.88), toe(-2.6, -0.26), toe(1.94, -0.26), toe(8.9, -2.12)]);
// Carry paving to the foot of the island, ending below the lamp.
fill(walk, [[-188.35, -121.05], [-182.6, -127.55], [-181.86, -127.16], toe(7.1, 0.35), toe(1.82, 1.25)]);
for (const path of [continuous, outer, east]) {
 const house = path === outer;
 const offset = (x, z) => (house && z < -115 ? setback(along(x, z)) : 0);
 const width = (x, z) => offset(x, z) + walkWidth;
 if (house) band(bays, path, 0, offset);
 band(walk, path, offset, width);
 band(kerb, path, offset, (x, z) => offset(x, z) + 0.16);
 band(gutter, path, -0.14, 0);
}
// Single transverse sill and a gravel bank outside the rail. The
// steep planted strip at the foot of the houses is not a paved ramp.
band(kerb, [toe(1.6, 0.065), toe(-1.6, 0.065)], -0.22, 0.09);
fill(35, [toe(-1.64, -0.05), toe(-5.75, -0.05), toe(-5.75, -6.7), toe(-1.64, -6.7)]);
band(kerb, [toe(-1.65, -0.03), toe(-4.95, -0.03)], -0.07, 0.12);
// Continue the house-side route across the short opening at the café stairs.
const mouth = [outer.at(-2), outer.at(-1), east[0], east[1]];
band(walk, mouth, 0, walkWidth);
band(gutter, mouth, -0.14, 0);
band(kerb, mouth, 0, 0.16);
// Full depth stone threshold, with returns framing the treads.
fill(walk, [
 [-125.55, -158.03],
 [-124.2, -158.03],
 [-124.2, -154.63],
 [-125.55, -154.63]
]);
for (const z of [-158.03, -154.8])
 band(
  kerb,
  [
   [-125.4, z],
   [-124.2, z]
  ],
  0,
  0.17
 );
band(
 kerb,
 [
  [-124.65, -157.86],
  [-124.65, -154.8]
 ],
 -0.28,
 0
);
// The western branch of Rue du Château is a separate road mesh. Let the
// shared cobbles underlap its entrance and return the stone around the corner.
const turn = [
 west[13],
 west[15],
 [-184.63, -106.65],
 [-184.59, -106.02],
 [-184.82, -105.4],
 [-185.33, -104.83],
 [-186.52, -102.65]
];
fill(road, [...turn, [-183.1, -98.6], [-177, -102], west[26], ...west.slice(13, 26).reverse()]);
band(walk, turn, 0, 1.42);
band(kerb, turn, 0, 0.16);
// Keep the tunnel exit (1125678763) flush through the corner.
band(
 walk,
 [
  [-187.84, -103.63],
  [-185.04, -104.08]
 ],
 -0.67,
 0.67
);
// The other side turns into the lower branch, clear of the carriageway.
const lower = [
 [-182.78, -98.92],
 [-181.6, -99.97],
 [-180.6, -100.67],
 [-179.35, -101.66],
 [-178, -102.36],
 west[30],
 west[31]
];
band(walk, lower, 0, 1.18);
band(kerb, lower, 0, 0.16);
// A defined end to the crossing just outside the upper stair threshold.
const head = [
 [-203.1, -142.85],
 [-201.15, -141.08]
];
band(kerb, head, -0.46, 0.46);

// Reserve 151..181 for signed distances in 20 mm increments. Filtering
// the distance instead of the material numbers keeps the narrow channel
// and the flush edging continuous through the turn on the same mesh.
function curbDistance(path) {
 const nearest = new Map();
 for (let k = 1; k < path.length; k++) {
  const [a, b] = path[k - 1],
   [x, z] = path[k];
  const dx = x - a,
   dz = z - b;
  for (let j = Math.floor(Y(Math.max(b, z) + 0.31)); j < Y(Math.min(b, z) - 0.31); j++)
   for (let i = Math.floor(X(Math.min(a, x) - 0.31)); i < X(Math.max(a, x) + 0.31); i++) {
    const rx = data.minX + (i + 0.5) / scale - a;
    const rz = data.minZ + data.depth - (j + 0.5) / scale - b;
    const t = (rx * dx + rz * dz) / (dx * dx + dz * dz);
    if ((k === 1 && t < 0) || (k === path.length - 1 && t > 1)) continue;
    const u = Math.max(0, Math.min(1, t));
    const d = Math.hypot(rx - u * dx, rz - u * dz);
    const index = j * w + i;
    if (d <= 0.3 && (!nearest.has(index) || d < Math.abs(nearest.get(index))))
     nearest.set(index, rx * dz > rz * dx ? -d : d);
   }
 }
 for (const [i, d] of nearest) if ([road, walk, gutter, kerb].includes(ids[i])) ids[i] = Math.round(166 + d * 50);
}
curbDistance([...inner.slice(82, 96), ...curve, ...west.slice(9, 13)]);
curbDistance(outer.slice(115, 132).filter(([x, z]) => along(x, z) < -3.6));
// The L-shaped garden walk was classified as a street. Replace the
// whole footprint including its channel and both rounded ends.
// Keep the curved caps, omitting intermediate straight-line samples
// introduced by the 1 m kerb subdivision. Tolerance is 2 mm.
data.curbs[5] = data.curbs[5].filter(([x, z], i, p) => {
 if (!i || i === p.length - 1) return true;
 const [a, b] = p[i - 1],
  [u, v] = p[i + 1];
 return Math.abs((x - a) * (v - b) - (z - b) * (u - a)) > 0.002 * Math.hypot(u - a, v - b);
});
fill(32, data.curbs[5]);
// Continue gravel out to the garden parapet beside the turret.
fill(32, [
 [-225.8, -119],
 [-204, -129.7],
 [-202.1, -128.1],
 [-225, -116.6]
]);
// Feather the grass side of the gravel edge in the garden only.
// Codes 36..63 express distance across a half-metre verge.
for (let j = Y(-114); j < Y(-152); j++) {
 for (let i = X(-249); i < X(-201); i++) {
  const index = j * w + i;
  if (ids[index] !== 0 && ids[index] !== 16) continue;
  let nearest = 65;
  for (let dz = -8; dz <= 8; dz++)
   for (let dx = -8; dx <= 8; dx++) if (ids[index + dz * w + dx] === 32) nearest = Math.min(nearest, dx * dx + dz * dz);
  if (nearest <= 64) ids[index] = 32 + Math.round(Math.sqrt(nearest) * 3.9);
 }
}
// Use the established district planting centres. Recess earth (35)
// into the new paving at roots, without bringing lawn onto the walk.
const district = JSON.parse(readFileSync(new URL('district.json', root)));
function plantBeds(points, radius, accepts) {
 for (const [x, z] of points) {
  if (!accepts(ids[Math.floor(Y(z)) * w + Math.floor(X(x))])) continue;
  fill(
   35,
   Array.from({length: 24}, (_, i) => {
    const a = (i * Math.PI) / 12;
    return [x + Math.cos(a) * radius, z + Math.sin(a) * radius];
   })
  );
 }
}
plantBeds(district.trees, 0.46, id => id === 32 || id === bays || id === 115 || (id >= 36 && id < 64));
plantBeds(district.shrubs, 0.4, id => id === 32);
const output = await sharp(ids, {raw: {width: w, height: h, channels: 1}})
 .toColourspace('b-w')
 .png({compressionLevel: 9})
 .toBuffer();
writeFileSync(file, output);
// Inferred positions beside the paths and entrances. Both the light
// field and the street fixtures read this same list.
data.lanterns = [
 [-203.68, -140.56],
 [-214, -155],
 [-186, -144.5],
 [-222, -166],
 [-218, -144],
 [-198, -143],
 [-198, -165],
 [-177, -150],
 [-153, -165],
 [-139.5, -169.75],
 [-156.12, -139.81],
 [-181.6, -129.55],
 [-125.32, -158.88],
 [-123, -196],
 [-134, -209],
 [-140.2, -146.9],
 [-208, -150]
];
// Rounded tip of the planting island between the two streets.
data.island = [
 [-191.54, -127.07],
 ...Array.from({length: 17}, (_, i) => {
  const t = i / 16,
   u = 1 - t;
  return [-183.55 * u * u - 362.04 * t * u - 182.6 * t * t, -129.26 * u * u - 260.04 * t * u - 127.5 * t * t];
 }),
 [-188.21, -120.92],
 [-191.54, -127.07]
].map(p => p.map(x => +x.toFixed(3)));
// Projected heights in metres above the local origin. At the flight
// a terrain sample would follow the trench down instead of the coping.
for (const w of data.walls) {
 if ([31584671, 31584673, 31584675].includes(w.id)) w.cheek = true;
 if (w.id === 31584532) w.points.at(-1)[2] = 43.88;
}
writeFileSync(new URL('hill.json', root), JSON.stringify(data));

// Only grade a fresh export. Feather into the measured heights behind
// the walks, keeping the kerb low and the parking almost level across.
if (process.argv.includes('--grade')) {
 const path = new URL('hill-heights.bin', root),
  grid = readFileSync(path);
 for (let x = -184; x <= -131; x += 0.5)
  for (let z = -153; z <= -118; z += 0.5) {
   const s = along(x, z),
    d = (x + 176.54) * Math.sin(angle) + (z + 127.04) * Math.cos(angle);
   const t = Math.min(1, (s + 4) / 4, (44 - s) / 4, (d + 9.15) / 0.95, (7.5 - d) / 1.5);
   if (t <= 0) continue;
   const i = 4 * ((z - data.minZ) * data.columns + x - data.minX);
   const old = grid.readUInt16LE(i);
   const target = 34960 + 58 * s + 15 * (Math.abs(Math.abs(d) - 2.175) - 2.175);
   grid.writeUInt16LE(Math.round(old + (target - old) * t * t * (3 - 2 * t)), i);
  }
 data.heights = Array.from({length: grid.length / 2}, (_, i) => 429 + grid.readUInt16LE(i * 2) / 1000);
 const smooth = v => {
  const u = Math.min(1, Math.max(0, v));
  return u * u * (3 - 2 * u);
 };
 // Grade the lower street under the freestanding island deck. A second
 // plateau under the gravel would show through the rounded wall as spikes.
 for (let x = -191; x <= -180; x += 0.5)
  for (let z = -131; z <= -118; z += 0.5) {
   const i = (z - data.minZ) * 2 * data.columns + (x - data.minX) * 2;
   const across = x + 188.21 - 0.54 * (z + 120.92);
   if (across < -0.1) continue;
   const road = 34.05 + 0.09 * (x + 188) - 0.03 * (z + 121);
   const border = Math.min(across * 2, (-180 - x) * 2, (z + 131) * 2, -118 - z);
   data.heights[i] = data.heights[i] + (429 + road - data.heights[i]) * smooth(border / 1.8);
  }
 for (const f of data.flights) stairBed(data, f);

 // The two return walls sit over the buried stair trench. Hold the
 // terrace up on their outside, keeping the flight itself recessed.
 for (let x = -206; x <= -190; x += 0.5)
  for (let z = -145; z <= -131; z += 0.5) {
   const t = (x + 201.15) * sn + (z + 141.08) * c;
   const side = (x + 201.15) * c - (z + 141.08) * sn;
   if (t < 0 || t > 8 || Math.abs(side) < 2.54 || Math.abs(side) > 7) continue;
   const i = 2 * ((z - data.minZ) * data.columns + x - data.minX);
   const weight = smooth((7 - Math.abs(side)) / 2) * smooth((8 - t) / 1.2);
   data.heights[i] += (429 + 43.35 - data.heights[i]) * weight;
  }

 // The rear lane falls from the crossing to the first parking bay.
 // Round each end of a constant pitch over 1.6 m. Use a common profile
 // all the way across, even where it passes under the island coping.
 const [[ex, ez], [fx, fz]] = data.retainingEdge;
 const transition = x => (x <= 0 ? 0 : x < 1.6 ? (x * x) / 3.2 : x - 0.8);
 for (let x = -193.5; x <= -179; x += 0.5)
  for (let z = -137; z <= -124; z += 0.5) {
   const wall = ez + ((x - ex) * (fz - ez)) / (fx - ex);
   if (z < wall - 0.17) continue;
   const u = 0.95 * (x + 191.54) - 0.312 * (z + 127.07);
   const v = 0.312 * (x + 191.54) + 0.95 * (z + 127.07);
   const side = (x + 193.27) * c - (z + 126.12) * sn;
   const fall = (transition(u) - transition(u - 9.2)) / 9.2;
   const grade = 37.54 - 2.79 * fall - (0.064 - 0.047 * fall) * (v + 0.17 * u);
   const blend =
    smooth((u + 1.1) / 1.4) * smooth((12.3 - u) / 2.2) * smooth((2.8 - v) / 1.7) * smooth((side - 1.72) / 0.65);
   const i = 2 * ((z - data.minZ) * data.columns + x - data.minX);
   data.heights[i] += (429 + grade - data.heights[i]) * blend;
  }

 // Feather the bottom into the lane. Match the final tread plane
 // within the last half cell so no terrain triangle cuts a riser.
 for (let x = -195; x <= -184; x += 0.5)
  for (let z = -123; z <= -114; z += 0.5) {
   const d = (x + 190.03) * c - (z + 120.1) * sn,
    t = (x + 190.03) * sn + (z + 120.1) * c;
   // Bring the shoulder outside the west cheek down smoothly to the
   // landing, including the last half-metre cell beside the façade.
   if (d < -2.25 && t > -2.6) {
    const i = 2 * ((z - data.minZ) * data.columns + x - data.minX);
    const blend =
     smooth((-d - 2.25) / 0.8) * smooth((d + 5.7) / 1.4) * smooth((t + 2.6) / 1.5) * smooth((4.5 - t) / 2.2);
    const height = 33.988 + Math.max(0, -t) * 0.52 - 0.016 * Math.max(0, t);
    data.heights[i] += (429 + height - data.heights[i]) * blend;
   }
   if (t < -0.72) continue;
   const i = 2 * ((z - data.minZ) * data.columns + x - data.minX);
   const w = smooth((3.85 - Math.abs(d)) / 1.65) * smooth((4.35 - t) / 2.45);
   const level = 429 + 33.988 - 0.016 * Math.max(0, t - 0.38);
   data.heights[i] += (level - data.heights[i]) * w;
  }
 data.heights.forEach((h, i) => grid.writeUInt16LE(Math.round((h - 429) * 1000), i * 2));
 writeFileSync(path, grid);
}
