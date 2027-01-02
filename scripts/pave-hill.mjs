// Finish the single south-up material ID grid after prepare-hill.py.
// Run with node --experimental-strip-types scripts/pave-hill.mjs.
// All sections are in local metres. No imagery enters this raster.
import sharp from 'sharp';
import {readFileSync, writeFileSync} from 'node:fs';
import {roundBend} from '../src/ground/parvis.ts';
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
const promenade = [
 [-195.7, -136.38],
 [-186.75, -140.33],
 [-183.69, -142.07],
 [-162.81, -153.14],
 [-159.74, -154.78],
 [-142.35, -164.11],
 [-135.4, -155.3]
];
fill(32, promenade.concat(data.retainingEdge.slice().reverse()));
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
 [-191.3, -130.5],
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
// Continue up the split paths on either side of the stairhead.
for (const path of [inner, west, outer, east]) {
 const house = path === outer;
 const offset = (x, z) => (house && z < -115 ? setback(along(x, z)) : 0);
 const width = (x, z) => offset(x, z) + walkWidth;
 if (house) band(bays, path, 0, offset);
 band(walk, path, offset, width);
 band(kerb, path, offset, (x, z) => offset(x, z) + 0.16);
 band(gutter, path, -0.14, 0);
}
// Turn the inside walk across the stair foot. The cobbled crossing is
// flush, with its granite edging on the road side only.
const apron = [
 inner.at(-3),
 inner.at(-2),
 inner.at(-1),
 [-189.16, -119.46],
 [-190.1, -118.7],
 west[0],
 west[1],
 west[2]
];
band(walk, apron, 0, walkWidth);
band(kerb, apron, 0, 0.16);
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
const output = await sharp(ids, {raw: {width: w, height: h, channels: 1}})
 .toColourspace('b-w')
 .png({compressionLevel: 9})
 .toBuffer();
writeFileSync(file, output);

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
 writeFileSync(path, grid);
}
