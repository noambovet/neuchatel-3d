import {blocked, drawings, facesIn, limit, manifest, openFronts, overlaps, project, survey} from './front-walls.mjs';

function fail(message) {
 console.error(message);
 process.exit(1);
}
const [id, ...args] = process.argv.slice(2);
const [x, z, X, Z] = args.map(Number);
const length = Math.hypot(X - x, Z - z);
if (!id || args.length !== 4 || !Number.isFinite(length) || !length)
 fail('Usage: node scripts/front-free.mjs SURVEY LEFT_X LEFT_Z RIGHT_X RIGHT_Z');
const buildings = manifest.buildings.filter(b => b.id.startsWith('ID_' + id.toUpperCase().replace(/^ID_/, '')));
if (buildings.length !== 1) fail('Survey ID must identify one building');
const [building] = buildings;
const left = [x, z],
 right = [X, Z],
 dx = (X - x) / length,
 dz = (Z - z) / length;

// Slice the surveyed wall vertically. Median limits avoid taking the
// ridge of a gable or a single stepped corner for the whole front.
const faces = project(left, survey(building, 'walls'), length, dx, dz);
const lows = [],
 highs = [];
for (let i = 0; i < 11; i++) {
 const at = (length * (i + 0.5)) / 11;
 const heights = [];
 for (const tri of faces) {
  for (const [j, a] of tri.entries()) {
   const b = tri[(j + 1) % 3];
   const t = (at - a[0]) / (b[0] - a[0]);
   if (t >= 0 && t <= 1 && Math.abs(a[2] + t * (b[2] - a[2])) <= 0.35) heights.push(a[1] + t * (b[1] - a[1]));
  }
 }
 if (heights.length >= 2) {
  lows.push(Math.min(...heights));
  highs.push(Math.max(...heights));
 }
}
const median = values => values.sort((a, b) => a - b)[Math.floor(values.length / 2)];
const wall = {left, right, wall: [median(lows), median(highs)]};
if (lows.length < 6 || wall.wall[1] <= wall.wall[0]) fail('No matching surveyed wall at these ends');
const inward = facesIn(wall, survey(building, 'roofs'), length, dx, dz);
const neighbour = blocked(wall, building, length, dx, dz);
console.log(
 'Open air:',
 inward ? 'no (swap left and right)' : neighbour ? 'no (another building within 1.5 m)' : 'yes'
);
const city = await openFronts();
try {
 const hits = overlaps({walls: [wall]}, await drawings(city));
 if (!hits.length) console.log('No other drawing found');
 for (const {file, share} of hits) console.log(file, (100 * share).toFixed(2) + '%');
 const free = !inward && !neighbour && !hits.some(hit => hit.share > limit);
 console.log(free ? 'Free' : 'Not free');
 if (!free) process.exitCode = 1;
} finally {
 await city.server.close();
}
