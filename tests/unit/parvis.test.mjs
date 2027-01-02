import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {roundBend} from '../../src/ground/parvis.ts';

test('the Collégiale walk eases the bend without detaching either end or changing neighbouring kerbs', () => {
 const {curbs} = JSON.parse(readFileSync('public/data/hill.json', 'utf8'));
 const result = curbs.map(roundBend);
 const changed = result.filter((p, i) => p !== curbs[i]);
 assert.equal(changed.length, 2);
 const walk = changed[0],
  source = curbs[result.indexOf(walk)];
 assert.deepEqual(walk[0], source[0]);
 assert.deepEqual(walk.at(-1), source.at(-1));
 const bend = p =>
  Math.max(
   ...p.slice(1, -1).map(([x, z], i) => Math.hypot(p[i][0] + p[i + 2][0] - 2 * x, p[i][1] + p[i + 2][1] - 2 * z))
  );
 assert.ok(bend(walk.slice(-25)) < bend(source.slice(-25)) * 0.5);
 for (const [i, [x, z]] of walk.entries()) assert.ok(Math.hypot(x - source[i][0], z - source[i][1]) < 1.5);
});

test('terrain faces stay below the Collégiale steps and intermediate landing', () => {
 const grid = JSON.parse(readFileSync('public/data/hill.json', 'utf8'));
 const bytes = readFileSync('public/data/hill-heights.bin');
 grid.heights = Array.from(new Uint16Array(bytes.buffer, bytes.byteOffset, bytes.length / 2), v => 429 + v / 1000);
 const flights = grid.flights.filter(f => [31584708, 31584711].includes(f.id));
 assert.equal(flights.length, 2);
 // The shipped grid already includes the stair bed and landing.
 // PlaneGeometry splits each cell at the bottom-left to top-right diagonal.
 function surface(x, z) {
  const u = 2 * (x - grid.minX),
   v = 2 * (z - grid.minZ),
   i = Math.floor(u) + Math.floor(v) * grid.columns;
  const a = u % 1,
   b = v % 1,
   h = grid.heights,
   n = grid.columns;
  return (
   (a + b < 1
    ? h[i] * (1 - a - b) + a * h[i + 1] + b * h[i + n]
    : h[i + n + 1] * (a + b - 1) + (1 - a) * h[i + n] + (1 - b) * h[i + 1]) - 429
  );
 }
 for (const f of flights) {
  const [[x, z], [u, v]] = f.points,
   dx = u - x,
   dz = v - z,
   d = Math.hypot(dx, dz);
  const upper = f.id === 31584708;
  // Across the full plaza joint the stone must be above the paving,
  // but no more than five millimetres proud of it.
  if (upper)
   for (let j = -14; j <= 18; j++) {
    const gap =
     f.start + 0.02 - surface(x - (0.64 * dx) / d + (j * 0.1 * dz) / d, z - (0.64 * dz) / d - (j * 0.1 * dx) / d);
    assert.ok(gap > 0.002 && gap < 0.005, 'threshold gap ' + gap);
   }
  for (let i = 0; i <= 1000; i++) {
   const t = i / 1000,
    progress = upper ? (t <= 0.45 ? t / 0.9 : t < 0.55 ? 0.5 : (t - 0.1) / 0.9) : t;
   const y = f.start + ((f.end - f.start) * Math.floor(progress * f.count)) / f.count + 0.02;
   for (let j = -8; j <= 8; j++) {
    const offset = (j / 8) * (f.width / 2 - 0.16);
    const ground = surface(x + t * dx + (offset * dz) / d, z + t * dz - (offset * dx) / d);
    assert.ok(
     ground < y - (upper && t < 0.025 ? 0.002 : 0.01),
     f.id + ' at ' + t + ' across ' + offset + ' expected ' + ground + ' below ' + y
    );
   }
  }
 }
});

import sharp from 'sharp';
import {frame, parallel, halfRoad, walkWidth} from '../../src/ground/parvisLayout.ts';

test('continuous walking and parking courses along both sides of Rue de la Collégiale', async () => {
 const {data, info} = await sharp('public/data/hill-paving.png').greyscale().raw().toBuffer({resolveWithObject: true});
 const {minX, minZ, depth, width, columns} = JSON.parse(readFileSync('public/data/hill.json'));
 const heights = readFileSync('public/data/hill-heights.bin');
 const scale = info.width / width;
 function at(s, d) {
  const [x, z] = frame(s, d);
  return data[Math.floor((minZ + depth - z) * scale) * info.width + Math.floor((x - minX) * scale)];
 }
 function height(s, d) {
  const [x, z] = frame(s, d);
  return heights.readUInt16LE(2 * (Math.round((x - minX) * 2) + columns * Math.round((z - minZ) * 2)));
 }
 for (let s = parallel.start; s < parallel.start + parallel.count * parallel.length; s += 0.05) {
  assert.equal(at(s, 0), 76);
  assert.equal(at(s, halfRoad + parallel.width / 2), 78);
  for (let t = 0.35; t < walkWidth - 0.15; t += 0.1) {
   assert.equal(at(s, -halfRoad - t), 118);
   assert.equal(at(s, halfRoad + parallel.width + t), 118);
  }
  assert.ok(Math.abs(height(s, 5.6) - height(s, 4.5)) < 65);
 }
});

test('the Hochberg stairhead meets the café walk across the full flight', async () => {
 const {data, info} = await sharp('public/data/hill-paving.png').greyscale().raw().toBuffer({resolveWithObject: true});
 const grid = JSON.parse(readFileSync('public/data/hill.json'));
 const {points, width} = grid.flights.find(f => f.id === 27358278);
 const [[start, centre]] = points;
 const scale = info.width / grid.width;
 for (let z = centre - width / 2; z <= centre + width / 2; z += 0.04)
  for (let x = start - 1.75; x <= start; x += 0.04) {
   const id = data[Math.floor((grid.minZ + grid.depth - z) * scale) * info.width + Math.floor((x - grid.minX) * scale)];
   assert.ok(id === 118 || id === 188, 'landing at ' + x + ',' + z + ' has material ' + id);
  }
});

test('lower stair has a clear apron and a car-sized path around the turn', async () => {
 const {data, info} = await sharp('public/data/hill-paving.png').greyscale().raw().toBuffer({resolveWithObject: true});
 const grid = JSON.parse(readFileSync('public/data/hill.json'));
 const [[a, b], [x, z]] = grid.flights.find(f => f.id === 31584711).points;
 const l = Math.hypot(x - a, z - b),
  c = (z - b) / l,
  s = (x - a) / l,
  scale = info.width / grid.width;
 function at(d, t) {
  const i = Math.floor((x + c * d + s * t - grid.minX) * scale);
  const j = Math.floor((grid.minZ + grid.depth - z + s * d - c * t) * scale);
  return data[j * info.width + i];
 }
 // Sample the walking strip at five-centimetre intervals across the flight.
 for (let i = -30; i <= 30; i++)
  for (let j = 0; j <= 60; j++) assert.ok([118, 188].includes(at(i * 0.05, j * 0.025)), 'landing ' + i + ',' + j);
 // Sweep a 4.2 by 1.8 m rectangle along a cubic through the inside
 // of the bend. This checks the paving layout only.
 for (let j = 0; j <= 60; j++) {
  const t = j / 60,
   u = 1 - t;
  const d = 0.98 * u ** 3 + 3 * u * u * t * 0.98 + 3 * u * t * t * 4 + t ** 3 * 10;
  const h = 10 * u ** 3 + 3 * u * u * t * 4.5 + 3 * u * t * t * 4 + t ** 3 * 1.55;
  const dx = 2 * u * t * (4 - 0.98) + t * t * 6,
   dy = -5.5 * u * u - u * t - 2.45 * t * t;
  const len = Math.hypot(dx, dy);
  for (let i = -21; i <= 21; i++)
   for (let k = -9; k <= 9; k++) {
    const id = at(d + (dx * i - dy * k) / len / 10, h + (dy * i + dx * k) / len / 10);
    assert.ok([76, 78, 246].includes(id), 'vehicle over pavement at ' + j);
   }
 }
});
