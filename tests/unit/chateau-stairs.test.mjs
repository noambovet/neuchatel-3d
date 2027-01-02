import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import * as T from 'three';
import {chateauStairSurface, fitChateauStairs, treadLevel} from '../../src/ground/chateauStairs.ts';
import {cafeHeight, cafeTables, stairCafeFloor} from '../../src/places/stairCafeLayout.ts';
import {cafeStep} from '../../src/places/cafeVisits.ts';
const json = path => JSON.parse(readFileSync(new URL('../../public/data/' + path, import.meta.url), 'utf8'));

function surveyMeshes(filter, types) {
 const manifest = json('buildings-manifest.json');
 const binary = readFileSync(new URL('../../public/data/buildings.bin', import.meta.url));
 const meshes = [];
 for (const b of manifest.buildings.filter(b => filter.test(b.id))) {
  for (const name of types) {
   const {firstVertex, vertexCount} = b.meshes[name];
   const offset = manifest.meshes[name].positions.offset + firstVertex * 12;
   const coordinates = Array.from({length: vertexCount * 3}, (_, i) => binary.readFloatLE(offset + i * 4));
   const mesh = new T.Mesh(
    new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(coordinates, 3)),
    new T.MeshBasicMaterial({side: T.DoubleSide})
   );
   mesh.name = b.id;
   meshes.push(mesh);
  }
 }
 return meshes;
}

test('the fitted Château stairs join at the turn and clear the surveyed house walls and eaves', () => {
 const {flights, landings} = json('hill.json');
 const flight = fitChateauStairs(flights, landings);
 // Street to fountain: 41 risers, a landing, 18, the long landing across the turn, 43 and 6.
 const pieces = [...flight.keys()];
 assert.deepEqual(
  pieces.map(piece => piece.count ?? 'landing'),
  [41, 'landing', 18, 'landing', 43, 6]
 );
 assert.deepEqual(
  pieces.map(piece => piece.id),
  [27358278, undefined, 27358278, undefined, 498101388, 498101389]
 );
 const turn = flight.get(pieces[3]);
 assert.ok(turn.some(({rampart}) => Math.hypot(rampart.x + 95.07, rampart.z + 163.66) < 3));
 for (let i = 1; i < pieces.length; i++) {
  const above = flight.get(pieces[i - 1]).at(-1),
   below = flight.get(pieces[i])[0];
  assert.equal(above, below);
  assert.deepEqual(above, below);
 }
 const ground = chateauStairSurface(flight);
 const meshes = surveyMeshes(/^ID_(1E977585|92D1257E|A52F4B9C|FED5AA95)/, ['walls', 'roofs']);
 for (const [piece, rows] of flight) {
  const id = piece.id ?? 'landing';
  assert.equal(rows.length - 1, piece.count ?? rows.length - 1);
  for (let i = 0; i < rows.length - 1; i++) {
   const a = rows[i],
    b = rows[i + 1];
   // No tread of the two upper ways is stretched across a landing or pinched in a bend.
   if (piece.id === 27358278 || piece.id === 498101388)
    for (const edge of ['rampart', 'houses']) {
     const going = Math.hypot(a[edge].x - b[edge].x, a[edge].z - b[edge].z);
     assert.ok(going > 0.18 && going < 0.7, `Flight ${id}, tread ${i}, ${edge} going ${going}`);
    }
   const level = treadLevel(a, b);
   for (const along of [0.07, 0.25, 0.5, 0.75, 0.93]) {
    const p = a.rampart.clone().lerp(b.rampart, along),
     q = a.houses.clone().lerp(b.houses, along);
    const direction = q.clone().sub(p).setY(0).normalize();
    const width = Math.hypot(q.x - p.x, q.z - p.z);
    assert.ok(width > 1.62);
    const midpoint = p.clone().lerp(q, 0.5);
    assert.equal(ground.floor(midpoint.x, midpoint.z), level);
    const bed = ground.cut(midpoint.x, midpoint.z, level + 1);
    assert.ok(bed <= level - 0.19 && bed >= level - 0.39);
    for (const height of [0.1, 0.36, 0.77, 1.08, 1.2, 1.38, 1.44, 1.58, 1.81, 2.04, 2.27, 2.43, 2.59]) {
     const ray = new T.Raycaster(p.clone().setY(level + height), direction, 0, width);
     assert.equal(ray.intersectObjects(meshes).length, 0, `Flight ${id}, tread ${i}, height ${height}`);
    }
   }
  }
 }
});

test('the café balcony meets the upper landing and keeps its furniture off the stair flight', () => {
 const {flights, landings} = json('hill.json');
 const fitted = fitChateauStairs(flights, landings);
 const first = fitted.get(flights.find(f => f.id === 27358278));
 const ground = chateauStairSurface(fitted);
 const [start] = first;
 const atRail = stairCafeFloor(start.houses.x, start.houses.z + 0.1);
 assert.ok(Number.isFinite(atRail));
 assert.ok(Math.abs(treadLevel(start, first[1]) - atRail) < 0.04);

 for (const row of first) {
  for (const fraction of [0.04, 0.5, 0.96]) {
   const point = row.rampart.clone().lerp(row.houses, fraction);
   assert.equal(stairCafeFloor(point.x, point.z), undefined);
  }
 }
 // The lower neighbouring roof must never enter the deck or its rail.
 const roofs = surveyMeshes(/^ID_(1E977585|F9C734E0)/, ['roofs']);
 const down = new T.Vector3(0, -1, 0);
 for (let x = -130.4; x < -121.5; x += 0.12) {
  for (let z = -154.85; z < -146; z += 0.12) {
   const level = stairCafeFloor(x, z);
   if (level === undefined) continue;
   const ray = new T.Raycaster(new T.Vector3(x, level + 1.16, z), down, 0, 1.36);
   assert.equal(ray.intersectObjects(roofs).length, 0, `Roof crosses balcony near ${x}, ${z}`);
  }
 }
 for (const [x, z, yaw] of cafeTables) {
  for (const sign of [-1, 1]) {
   const along = sign * 0.94;
   assert.notEqual(stairCafeFloor(x + along * Math.sin(yaw), z + along * Math.cos(yaw)), undefined);
  }
 }
 for (const [x, z] of cafeTables) {
  assert.equal(stairCafeFloor(x, z), cafeHeight(z));
  assert.equal(ground.floor(x, z), undefined);
 }
});

test('every five live minutes café staff and customers exchange with a new group', () => {
 const actor = {point: new T.Vector3(), heading: new T.Vector3(), blend: 0, seat: 0, travel: 0, pace: 0};
 // Two of each six are staff. They come out for a short service round and
 // are otherwise inside, and only the group on duty serves.
 for (let i = 4; i < 6; i++)
  for (const [round, on, off] of [
   [0, i, i + 6],
   [1, i + 6, i]
  ]) {
   let served = 0;
   for (let time = round * 300; time < round * 300 + 300; time += 0.5) {
    assert.equal(cafeStep(off, time, actor), false);
    if (!cafeStep(on, time, actor)) continue;
    served++;
    assert.equal(actor.seat, 0);
   }
   assert.ok(served > 0, 'The staff on duty never come out');
  }
 for (let i = 0; i < 4; i++) {
  assert.ok(cafeStep(i, 0, actor));
  assert.equal(actor.blend, 1);
  assert.equal(stairCafeFloor(actor.point.x, actor.point.z), cafeHeight(actor.point.z));
  assert.equal(cafeStep(i + 6, 0, actor), false);
  assert.ok(cafeStep(i, 301 + i * 1.65, actor));
  assert.equal(actor.blend, 0);
  assert.equal(actor.seat, 0);
  assert.ok(cafeStep(i + 6, 320 + i * 1.65, actor));
  assert.equal(cafeStep(i, 350, actor), false);
  assert.ok(cafeStep(i + 6, 350, actor));
  assert.equal(actor.blend, 1);
  assert.ok(cafeStep(i, 650, actor));
  assert.equal(cafeStep(i + 6, 650, actor), false);
 }
 for (let member = 0; member < 12; member++) {
  for (let time = 300; time < 337; time += 0.125) {
   if (!cafeStep(member, time, actor) || actor.blend) continue;
   for (const [x, z, yaw] of cafeTables) {
    const dx = actor.point.x - x,
     dz = actor.point.z - z;
    const u = dx * Math.cos(yaw) - dz * Math.sin(yaw),
     v = dx * Math.sin(yaw) + dz * Math.cos(yaw);
    assert.ok(Math.abs(u) >= 0.54 || Math.abs(v) >= 0.49, 'A walking route crosses a table');
   }
  }
 }
});
