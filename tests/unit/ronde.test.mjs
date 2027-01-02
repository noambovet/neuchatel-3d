import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {flights, ronde, rondeFloor, rondeGrade} from '../../src/ground/ronde.ts';

test('The 24 m span stays level and the floor follows every turn and rise', () => {
 const [a, b] = ronde.slice(2, 4);
 assert.ok(Math.abs(Math.hypot(a[0] - b[0], a[2] - b[2]) - 24) < 0.02);
 assert.equal(a[1], b[1]);
 for (let i = 0; i < ronde.length - 1; i++) {
  const [x, y, z] = ronde[i],
   [u, w, v] = ronde[i + 1];
  for (let j = 0; j <= 50; j++) {
   const t = j / 50,
    h = y + t * (w - y);
   const floor = rondeFloor(x + t * (u - x), h + 1.8, z + t * (v - z));
   assert.ok(Math.abs(floor - h) < 0.001, 'segment ' + i + ' sample ' + j);
  }
  if (flights[i]) assert.ok(Math.abs(w - y) / flights[i] < 0.19);
 }
 assert.equal(rondeFloor(a[0], a[1] - 5, a[2]), undefined);
 assert.equal(rondeFloor(a[0], a[1] + 10, a[2]), undefined);
 assert.equal(rondeFloor(-180, 45.88, -192), undefined);
});

test('Only lower the backing near the walk and preserve the opposite side of the hill', () => {
 const hill = JSON.parse(readFileSync('public/data/hill.json', 'utf8'));
 const raw = readFileSync('public/data/hill-heights.bin');
 const before = Array.from(new Uint16Array(raw.buffer, raw.byteOffset, raw.length / 2), n => 429 + n / 1000);
 hill.heights = before.slice();
 rondeGrade(hill);
 assert.equal(hill.heights.length, before.length);
 let changes = 0;
 for (const [i, y] of hill.heights.entries()) {
  if (y === before[i]) continue;
  assert.ok(y < before[i]);
  assert.ok(hill.minZ + (Math.floor(i / hill.columns) * hill.depth) / (hill.rows - 1) <= -181);
  changes++;
 }
 assert.ok(changes > 0 && changes < 1500);
});
