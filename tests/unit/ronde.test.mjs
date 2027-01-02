import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3} from 'three';
import {createServer} from 'vite';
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
 assert.equal(level, 31.435);
 for (const i of [23, 25]) {
  const [px, py, pz] = ronde[i],
   [qx, qy, qz] = ronde[i + 1];
  assert.ok(Math.abs((qy - py) / flights[i] - 0.175) < 1e-6);
  assert.ok(Math.abs(Math.hypot(qx - px, qz - pz) / flights[i] - 0.278) < 1e-6);
 }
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
  const width = side > 0 ? 1.922 : 0.65;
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
    const along = (x - a) * tangent[2] - (z - b) * tangent[0];
    if (kind === 'stone') rim.push(along);
    if (along < 0.06) assert.ok(d > 1.32, 'clear of the oak post');
   }
   assert.ok(points.length && Math.min(...points) > 0.98 && Math.max(...points) < 1.01 + width);
   if (kind === 'stone') assert.ok(Math.abs(Math.max(...points) - Math.min(...points) - width) < 0.002);
  }
  assert.ok(Math.abs(Math.max(...rim) - Math.min(...rim) - 2.75) < 0.002);
  assert.ok(Math.abs(Math.min(...rim) + 0.352) < 0.005);
 }
});

test('The rendered stair ends meet the flat turn across its width and stay between the curbs', async () => {
 const server = await createServer({
  configFile: false,
  appType: 'custom',
  server: {middlewareMode: true, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
  const {place} = await server.ssrLoadModule('/src/places/ronde-place.ts');
  const kit = new Kit({});
  place.draw(kit);
  const mesh = new Mesh(kit.batches.solid.build(), new MeshBasicMaterial({side: DoubleSide}));
  function height(x, z, level, up = false) {
   const ray = new Raycaster(new Vector3(x, level + 0.5, z), new Vector3(0, up ? 1 : -1, 0));
   return ray.intersectObject(mesh)[0]?.point.y;
  }
  function point(i, t, offset) {
   const [a, , b] = ronde[i],
    [u, , v] = ronde[i + 1];
   const length = Math.hypot(u - a, v - b);
   return [a + (u - a) * t + (offset * (v - b)) / length, b + (v - b) * t - (offset * (u - a)) / length];
  }
  // Probe both margins beyond the old paving edge and under the oak crosspieces.
  for (const t of [0.3, 0.58, 0.89]) {
   const level = ronde[22][1] + t * (ronde[23][1] - ronde[22][1]);
   for (const offset of [-0.8, 0, 0.8]) {
    const [, z] = point(22, t, 0);
    const x = -85.8065 + 0.115 * (z + 182.2935) + offset;
    assert.ok(Math.abs(height(x, z, level) - level) < 0.005, 'paving reaches the sides');
    assert.ok(height(x, z, level, true) > level + 2.3, 'clear under the oak');
   }
  }
  for (const i of [23, 25]) {
   for (const offset of [-0.62, 0.62]) {
    for (let j = 0; j <= 200; j++) {
     const [x, z] = point(i, j / 200, offset);
     const [u, v] = point(i, j / 200, 0);
     const y = ronde[i][1] + 1.8;
     assert.ok(Math.abs(rondeFloor(x, y, z) - rondeFloor(u, y, v)) < 1e-5, 'same pitch across each tread');
    }
   }
   for (let j = 0; j < flights[i]; j++) {
    const h = ronde[i][1] + (j + 1) * 0.175;
    const t = (j + 0.5) / flights[i];
    for (const offset of [-0.668, 0, 0.668]) assert.ok(Math.abs(height(...point(i, t, offset), h) - h) < 0.0001);
    const left = height(...point(i, t, -0.68), h);
    const right = height(...point(i, t, 0.68), h);
    assert.ok(left > h && Math.abs(left - right) < 0.0001);
   }
  }
  const level = ronde[24][1];
  for (const offset of [-0.62, 0, 0.62]) {
   const [x, z] = point(23, 1, offset),
    [u, v] = point(25, 0, offset);
   for (const t of [0.005, 0.5, 0.995]) {
    const px = x + t * (u - x),
     pz = z + t * (v - z);
    assert.ok(Math.abs(height(px, pz, level) - level) < 0.0001, 'flat and closed across the turn');
    assert.equal(rondeFloor(px, level + 1.6, pz), level);
    const ceiling = height(px, pz, level, true);
    if (ceiling !== undefined) assert.ok(ceiling - level > 1.9, 'clear under the lintel');
   }
  }
 } finally {
  await server.close();
 }
});
