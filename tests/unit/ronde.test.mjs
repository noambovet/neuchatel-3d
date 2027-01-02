import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {setTerraceSurfaces, terraceHeight, ox, oz} from '../../src/ground/terraceHeight.ts';
import {advance, walkingHeight} from '../../src/app/walking.ts';
import {flights, ronde, rondeFloor, rondeGrade} from '../../src/ground/ronde.ts';

test('The 24 m span stays level and the floor follows every turn and rise', () => {
 const [a, b] = ronde.slice(2, 4);
 assert.ok(Math.abs(Math.hypot(a[0] - b[0], a[2] - b[2]) - 24) < 0.02);
 assert.equal(a[1], b[1]);
 for (let i = 0; i < ronde.length - 1; i++) {
  const [x, y, z] = ronde[i],
   [u, w, v] = ronde[i + 1];
  let previous = y;
  for (let j = 0; j <= 50; j++) {
   const t = j / 50,
    h = y + t * (w - y);
   const floor = rondeFloor(x + t * (u - x), h + 1.8, z + t * (v - z));
   const easing = flights[i] && j > 0 && j < 50;
   assert.ok((floor - previous) * (w - y) >= -1e-10);
   previous = floor;
   assert.ok(Math.abs(floor - h) < (easing ? 0.014 : 0.001), 'segment ' + i + ' sample ' + j);
  }
  if (flights[i]) {
   const rise = Math.abs(w - y) / flights[i];
   assert.ok(rise < 0.19);
   for (const end of [0, 1]) {
    const t = end + ((end ? -1 : 1) * 0.1) / flights[i];
    const floor = rondeFloor(x + t * (u - x), y + t * (w - y) + 1.8, z + t * (v - z));
    assert.ok(Math.abs(floor - (end ? w : y)) < rise * 0.05);
   }
  }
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
 const walker = {point: {x: -86.095, z: -184.8}, current: {heading: 0}};
 assert.ok(advance(walker, new Set(['KeyW']), ground, 0.05));
 assert.ok(advance(walker, new Set(['KeyS']), ground, 0.05));
 walker.point.x = -80;
 assert.equal(advance(walker, new Set(['KeyW']), ground, 0.05), false);
});

test('The terrace stair is normal to the tower, with clear landings and paired planters outside the rails', () => {
 const {groups, surfaces} = JSON.parse(readFileSync('src/ground/hochberg-terraces.mesh.json', 'utf8'));
 setTerraceSurfaces(surfaces);
 const castle = JSON.parse(readFileSync('public/data/landmarks.json', 'utf8')).landmarks.find(r => r.key === 'chateau');
 const {p0, tangent, minU, maxU} = castle.facades[54];
 const across = (x, z) => (x - p0[0]) * tangent[0] + (z - p0[2]) * tangent[2] - (minU + maxU) / 2;
 const [[a, low, b], [u, high, v]] = ronde.slice(-2);
 const [x, level, z] = ronde.at(-3);
 assert.equal(level, low);
 assert.equal(rondeFloor((a + x) / 2, low + 1.6, (b + z) / 2), low);
 assert.ok(Math.abs(terraceHeight(a, b) - low) < 0.001);
 assert.ok(Math.abs(terraceHeight(u + 0.08, v + 0.13) - high) < 0.001);
 for (const [x, , z] of ronde.slice(-2)) assert.ok(Math.abs(across(x, z)) < 0.01);
 for (const side of [-1, 1]) {
  for (const t of [0.1, 0.5, 0.9]) {
   const offset = d => terraceHeight(a + (u - a) * t + tangent[0] * side * d, b + (v - b) * t + tangent[2] * side * d);
   assert.ok(Math.abs(offset(0.74) - 31.4) < 0.01);
   assert.ok(Math.abs(offset(0.97) - 33.36) < 0.01);
  }
 }
 // The soil lies inside the bevelled limestone rim on each side.
 for (const side of [-1, 1]) {
  // The paving meets the façade beside both jambs without covering the passage.
  for (const d of [1, 1.4, 1.85]) {
   const x = p0[0] + tangent[0] * ((minU + maxU) / 2 + side * d);
   const z = p0[2] + tangent[2] * ((minU + maxU) / 2 + side * d);
   assert.ok(Math.abs(terraceHeight(x, z) - high) < 0.001);
  }
  const width = side > 0 ? 1.922 : 0.5;
  const rim = [];
  for (const kind of ['soil', 'stone']) {
   const p = groups[kind].p;
   const points = [];
   for (let j = 0; j < p.length; j += 3) {
    const x = ox + p[j],
     z = oz - p[j + 1],
     d = side * across(x, z);
    if (d < 0.9 || d > 2.94 || Math.hypot(x - a, z - b) > 4.25 || p[j + 2] + 35 < 33.37 || p[j + 2] + 35 > 33.59)
     continue;
    points.push(d);
    if (kind === 'stone') rim.push((x - a) * tangent[2] - (z - b) * tangent[0]);
   }
   assert.ok(points.length && Math.min(...points) > 0.98 && Math.max(...points) < 1.01 + width);
   if (kind === 'stone') assert.ok(Math.abs(Math.max(...points) - Math.min(...points) - width) < 0.002);
  }
  assert.ok(Math.abs(Math.max(...rim) - Math.min(...rim) - (side > 0 ? 2.75 : 2.2)) < 0.002);
  assert.ok(Math.abs(Math.min(...rim) - (side > 0 ? -0.36 : 0.19)) < 0.005);
 }
});
