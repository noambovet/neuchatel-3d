import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {advance, walkingHeight} from '../../src/app/walking.ts';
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

test('Walk both ways under the roofs, across the bridge and through both gates', () => {
 const ground = {height: () => 12, roofs: {floor: () => 60}};
 for (const path of [ronde, [...ronde].reverse()]) {
  const [[x, , z], ...targets] = path;
  const walker = {point: {x, z}, current: {heading: 0}};
  for (const [u, y, v] of targets) {
   walker.destination = {x: u, z: v};
   for (let j = 0; walker.destination && j < 200; j++) assert.ok(advance(walker, new Set(), ground, 0.05));
   assert.ok(Math.hypot(u - walker.point.x, v - walker.point.z) < 1e-6);
   assert.ok(Math.abs(walkingHeight(ground, u, v) - y) < 1e-6);
  }
 }
 const walker = {point: {x: -86.44, z: -184.8}, current: {heading: 0}};
 assert.ok(advance(walker, new Set(['KeyW']), ground, 0.05));
 assert.ok(advance(walker, new Set(['KeyS']), ground, 0.05));
 walker.point.x = -80;
 assert.equal(advance(walker, new Set(['KeyW']), ground, 0.05), false);
});
