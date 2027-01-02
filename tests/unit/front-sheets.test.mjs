import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {
 openFronts,
 drawings,
 overlaps,
 limit,
 manifest,
 survey,
 heightAt,
 project,
 blocked,
 facesIn
} from '../../scripts/front-walls.mjs';

const city = await openFronts();
const {server, Kit, fronts} = city;
const {paintOffset, windowAt} = await server.ssrLoadModule('/src/places/shared/sheet.ts');
const {modelledWalls} = await server.ssrLoadModule('/src/ground/district.ts');
const geometry = await drawings(city, sheet => !problems(sheet).length);
await server.close();

function toSegment([x, z], [a, b], [c, d]) {
 const l = (c - a) ** 2 + (d - b) ** 2,
  t = l ? Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)) : 0;
 return Math.hypot(x - a - t * (c - a), z - b - t * (d - b));
}
/** Everything wrong with the walls of a sheet, in words. */
function problems({walls}) {
 const found = [];
 for (const [n, wall] of walls.entries()) {
  const say = text => found.push(`wall ${n}: ${text}`);
  const length = Math.hypot(wall.right[0] - wall.left[0], wall.right[1] - wall.left[1]);
  const {
   bays = [],
   rows = [],
   shut = [],
   shops = [],
   dormers,
   bands = [],
   corners = [],
   stacks = [],
   pipes = []
  } = wall;
  const inOrder = (what, items) => {
   const sorted = [...items].sort((a, b) => a.at - b.at);
   for (const [i, {at, w}] of sorted.entries()) {
    if (at - w / 2 < 0 || at + w / 2 > length) say(`${what} at ${at} leaves the wall, ${length.toFixed(2)} m long`);
    if (i && at - w / 2 < sorted[i - 1].at + sorted[i - 1].w / 2 - 0.001)
     say(`${what} at ${at} overlaps the one at ${sorted[i - 1].at}`);
   }
  };
  const rising = (what, pair) => pair && !(pair[1] > pair[0]) && say(`${what} must go from low to high`);
  rising('wall', wall.wall);
  rising('ground', wall.ground);
  rising('foot', wall.foot);
  if (!bays.length !== !rows.length) say('bays and rows are only drawn together');
  // A window takes the room of its stone frame, or of its open shutters.
  const room = ({w, leaf = 0.48}) => Math.max(w + 0.34, leaf && w + 2 * leaf + 0.1);
  for (const row of rows) {
   if (row.w < 0.3 || row.h < 0.3) say('a window is under 30 cm');
   inOrder(
    'window',
    bays.map(at => ({at, w: room(row)}))
   );
  }
  const levels = rows
   .map(r => [
    Math.min(
     r.y - r.h / 2,
     ...bays.map((_, b) => {
      const {y, h} = windowAt(r, b);
      return y - h / 2;
     })
    ) - 0.14,
    r.y + r.h / 2 + 0.14 + (r.rise ?? 0) + (r.crown === 'crest' ? 0.34 : r.crown ? 0.6 : 0)
   ])
   .sort(([a], [b]) => a - b);
  for (const [i, [foot, head]] of levels.entries()) {
   if (foot < wall.wall[0] || head > wall.wall[1]) say(`row ${i} leaves the painted wall`);
   if (i && foot < levels[i - 1][1]) say(`row ${i} overlaps the row below, with its frame and ornament`);
   for (const y of bands) if (y + 0.08 > foot && y - 0.08 < head) say(`the band at ${y} crosses row ${i}`);
  }
  for (const [b, r] of shut) if (!(b in bays && r in rows)) say(`there is no window ${b}, ${r} to close`);
  inOrder('shop', shops);
  for (const {at, w, from, to} of shops) {
   if (w < 0.4 || to - from < 0.8) say(`the shop at ${at} is too small to draw`);
   if (levels.length && to > levels[0][0] && bays.some(x => Math.abs(x - at) < (w + room(rows[0])) / 2))
    say(`the shop at ${at} reaches into the windows above`);
  }
  if (dormers) {
   if (dormers.w < 0.6 || dormers.h < 0.6) say('the dormers are too small to draw');
   inOrder(
    'dormer',
    dormers.list.map(({at}) => ({at, w: dormers.w + 0.22}))
   );
  }
  for (const c of corners) {
   rising('corners', [c.from, c.to]);
   if (!(c.step >= 0.2)) say('corner stones need a step of 20 cm or more');
  }
  if (wall.eaves?.brackets !== undefined && !(wall.eaves.brackets >= 0.2)) say('brackets need 20 cm or more');
  for (const at of [...pipes, ...stacks.map(s => s.at)])
   if (at < 0 || at > length) say(`a pipe or chimney at ${at} leaves the wall`);
 }
 return found;
}
function projection({wall, eaves}, faces, length) {
 let worst = 0;
 const steps = Math.ceil(length / 0.05);
 for (const t of [0.1, 0.3, 0.5, 0.7, 0.9]) {
  const y = wall[0] + t * (Math.min(eaves?.y ?? Infinity, wall[1]) - wall[0]);
  for (let i = 0; i < steps; i++) {
   const p = [((i + 0.5) * length) / steps, y];
   // A ray through a short return can also hit another wing of the house.
   let nearest = -Infinity;
   for (const face of faces) {
    const depth = heightAt(face, p);
    if (Math.abs(depth) < Math.abs(nearest)) nearest = depth;
   }
   worst = Math.max(worst, nearest);
  }
 }
 return worst;
}

// Maximum excess in metres on existing fronts, by wall index. Remove as repaired.
const knownRoofExcess = new Map([
 ['chateau11-place.ts', {0: 0.229}],
 ['chateau15-place.ts', {0: 0.043}],
 ['chateau23-place.ts', {0: 0.289}],
 ['collegiale1-place.ts', {0: 0.345, 1: 0.27, 2: 0.069, 3: 0.197, 4: 0.199, 5: 0.3, 6: 0.335, 7: 0.206}],
 ['coqdinde2-place.ts', {4: 0.096}],
 ['coqdinde20-place.ts', {0: 0.247}],
 ['hopital18-place.ts', {0: 0.082}],
 ['hopital68-place.ts', {2: 0.02}],
 ['pommier9-place.ts', {0: 0.172}],
 ['seyon22-place.ts', {3: 0.096}],
 ['tresor2-place.ts', {0: 0.12, 1: 0.059, 3: 0.055, 5: 0.098}]
]);

/** Where a sheet leaves the surveyed walls, or faces into the house. */
function astray({walls}, building, name = building.id) {
 const triangles = survey(building, 'walls'),
  lines = triangles.flatMap(([a, b, c]) => [
   [a, b],
   [b, c],
   [c, a]
  ]),
  roof = survey(building, 'roofs'),
  found = [];
 for (const [n, {left, right, wall, dormers}] of walls.entries()) {
  const length = Math.hypot(right[0] - left[0], right[1] - left[1]),
   dx = (right[0] - left[0]) / length,
   dz = (right[1] - left[1]) / length;
  const faces = project(left, triangles, length, dx, dz);
  const depth = projection(walls[n], faces, length);
  if (blocked(walls[n], building, length, dx, dz))
   found.push(`wall ${n} faces another building within 1.5 m over most of its area`);
  if (depth > paintOffset)
   found.push(`wall ${n}: survey projects ${depth.toFixed(4)} m against ${paintOffset} m of paint`);
  for (const t of [0, 0.25, 0.5, 0.75, 1]) {
   const p = [left[0] + dx * length * t, left[1] + dz * length * t];
   const off = Math.min(...lines.map(([a, b]) => toSegment(p, a, b)));
   if (off > 0.35) found.push(`wall ${n} is ${off.toFixed(2)} m off the survey at ${Math.round(t * 100)} %`);
  }
  if (facesIn(walls[n], roof, length, dx, dz)) found.push(`wall ${n} faces into the house. Swap left and right`);
  const steps = Math.ceil(length / 0.05);
  let lowest = Infinity,
   highest = -Infinity;
  for (let i = 0; i < steps; i++) {
   const at = ((i + 0.5) * length) / steps;
   const p = [left[0] + dx * at - dz * paintOffset, left[1] + dz * at + dx * paintOffset];
   const y = Math.max(...roof.map(t => heightAt(t, p)));
   // A bare end has no roof here. A parapet or taller wing has surveyed wall above it.
   if (!Number.isFinite(y) || faces.some(f => Math.abs(heightAt(f, [at, y + 0.05])) < 0.1)) {
    highest = Infinity;
    continue;
   }
   lowest = Math.min(lowest, y);
   highest = Math.max(highest, y);
  }
  // Allow 5 cm locally, but even 1 cm along the whole run shows as a stripe on Rue Coulon.
  // Château 13 fills in the roof behind its level cornice (docs/places/chateau13.md).
  const filled = name === 'chateau13-place.ts' && n < 3 && wall[1] <= 30.02;
  const excess = wall[1] - lowest;
  const known = knownRoofExcess.get(name)?.[n] ?? 0;
  if (!filled && (excess > 0.05 || wall[1] > highest + 0.01) && Number(excess.toFixed(3)) > known)
   found.push(
    `${name} wall ${n}: painted top at ${wall[1].toFixed(3)} m is ${excess.toFixed(3)} m above the roof at ${lowest.toFixed(3)} m`
   );
  if (!dormers) continue;
  const {list, out, y, h} = dormers;
  for (const {at} of list) {
   const face = [left[0] + dx * at - dz * out, left[1] + dz * at + dx * out];
   const top = Math.max(...roof.map(t => heightAt(t, face)));
   const label = `wall ${n} dormer at ${at}`;
   if (!Number.isFinite(top)) found.push(`${label} misses the roof`);
   else if (y - h / 2 > top + 0.15)
    found.push(`${label} floats ${(y - h / 2 - top).toFixed(2)} m above the roof at ${top.toFixed(2)}`);
   else if (y + h / 2 <= top) found.push(`${label} is buried under the roof at ${top.toFixed(2)}`);
  }
 }
 return found;
}
function measure(draw) {
 const k = new Kit({});
 draw(k);
 const count = kit =>
  Object.values(kit?.batches ?? {}).reduce((sum, batch) => sum + (batch.build()?.index.count ?? 0) / 3, 0);
 const heights = Object.values(k.batches).flatMap(batch => {
  const p = batch.build()?.getAttribute('position');
  return p ? Array.from({length: p.count}, (_, i) => p.getY(i)) : [];
 });
 return {triangles: count(k), near: count(k.close), close: k.close, batches: k.batches, heights};
}

test('some fronts are written as sheets', () => assert.ok(fronts.length >= 2));

const deliberate = new Map([
 ['hopital20-place.ts:0:poteauxPass.ts', 'The Faucon front leaves an opening for the passage and its arch.']
]);

for (const [name, {sheet, place}] of fronts)
 test(name, async t => {
  // Drawing an impossible sheet could run forever, so stop at the first list.
  assert.deepEqual(problems(sheet), []);
  const found = manifest.buildings.filter(b => b.id.startsWith('ID_' + sheet.survey));
  assert.equal(found.length, 1, 'survey must name one building');
  await t.test('leaves existing fronts alone', () => {
   const conflicts = overlaps(sheet, geometry, name)
    .filter(({wall, file, share}) => share > limit && !deliberate.has(`${name}:${wall}:${file}`))
    .map(({wall, file, share}) => `wall ${wall}: ${file} already covers ${(100 * share).toFixed(2)}%`);
   assert.deepEqual(conflicts, []);
  });
  await t.test('stands on the surveyed walls, facing out', () => {
   assert.deepEqual(astray(sheet, found[0], name), []);
   const [, base, , , ridge] = found[0].bounds;
   for (const y of measure(place.draw).heights) assert.ok(y > base - 0.5 && y < ridge + 2, `a piece at ${y}`);
   if (!sheet.target) return;
   const [x, y, z] = sheet.target;
   const off = Math.min(...sheet.walls.map(({left, right}) => toSegment([x, z], left, right)));
   assert.ok(off < 3 && y > base && y < ridge, 'target must be the middle of the front');
  });
  await t.test('stays light, with its small parts near only', () => {
   const full = measure(place.draw),
    far = measure(place.far);
   assert.equal(far.close, undefined, 'extra must draw small pieces through near');
   assert.equal(far.triangles, full.triangles);
   const count = key => sheet.walls.reduce((sum, w) => sum + (w[key]?.list ?? w[key] ?? []).length, 0);
   const windows = sheet.walls.reduce((sum, {bays = [], rows = []}) => sum + bays.length * rows.length, 0);
   const most =
    sheet.walls.length * 90 + windows * 36 + count('shops') * 24 + count('dormers') * 50 + count('stacks') * 24;
   assert.ok(full.triangles <= most, `${full.triangles} triangles always drawn, ${most} allowed`);
   assert.ok(full.near > windows * 20, 'window details are missing from near');
  });
  await t.test('has a light version in the same place', () => {
   const full = measure(place.draw),
    light = measure(place.light);
   assert.equal(light.close, undefined);
   assert.ok(light.triangles < full.triangles * 0.55, `${light.triangles} of ${full.triangles} triangles`);
   for (const [finish, batch] of Object.entries(full.batches)) {
    const a = batch.build(),
     b = light.batches[finish].build();
    assert.equal(!a, !b, finish);
    if (!a) continue;
    a.computeBoundingBox();
    b.computeBoundingBox();
    for (const end of ['min', 'max'])
     assert.ok(a.boundingBox[end].distanceTo(b.boundingBox[end]) < 0.5, `${finish} ends elsewhere`);
   }
  });
 });

test('paint stays below the roof at a low corner and along a whole run of eaves', () => {
 for (const [name, high, low] of [
  ['balance4-place.ts', 19.9, 19.45],
  ['coulon10-place.ts', 19.95, 19.75]
 ]) {
  const {sheet} = fronts.find(([file]) => file === name)[1];
  const building = manifest.buildings.find(b => b.id.startsWith('ID_' + sheet.survey));
  const at = top => astray({walls: sheet.walls.map(w => ({...w, wall: [w.wall[0], top]}))}, building, name).join();
  assert.match(at(high), /wall 1: painted top .* above the roof/);
  assert.doesNotMatch(at(low), /painted top/);
 }
});

test('the checks notice the usual mistakes', () => {
 const chateau12 = {left: [-106.02, -140.24], right: [-85.04, -150.38], wall: [20.1, 33.8]};
 assert.ok(
  overlaps({walls: [chateau12]}, geometry).some(({file, share}) => file === 'escalier4-place.ts' && share > limit)
 );
 const faucon = fronts.find(([name]) => name === 'hopital20-place.ts')[1].sheet;
 assert.ok(overlaps(faucon, geometry, 'hopital20-place.ts').some(({file}) => file === 'poteauxPass.ts'));
 // The former Château 4 sheet stood against 9735B221.
 const chateau = manifest.buildings.find(b => b.id.startsWith('ID_2DE534BB'));
 const party = {left: [-40.99, -153.97], right: [-36.25, -149.54], wall: [12.5, 23.8]};
 assert.match(astray({walls: [party]}, chateau).join(), /faces another building/);
 const sheet = fronts.find(([name]) => name.startsWith('hochberg19'))[1].sheet,
  wall = sheet.walls[0],
  building = manifest.buildings.find(b => b.id.startsWith('ID_' + sheet.survey));
 const wrong = change => problems({walls: [{...wall, ...change}]});
 assert.match(wrong({bays: [3, 4.5, 9]}).join(), /overlaps/);
 assert.match(wrong({bays: undefined}).join(), /only drawn together/);
 assert.match(wrong({bands: [38.2]}).join(), /crosses row/);
 assert.match(wrong({corners: [{...wall.corners[0], step: 0}]}).join(), /step/);
 assert.match(wrong({shut: [[3, 0]]}).join(), /no window/);
 const {left, right} = wall;
 const raised = {...wall, dormers: {...wall.dormers, y: building.bounds[4] + 2}};
 assert.match(astray({walls: [raised]}, building).join(), /floats/);
 const buried = {...wall, dormers: {...wall.dormers, y: building.bounds[1]}};
 assert.match(astray({walls: [buried]}, building).join(), /buried/);
 const length = Math.hypot(right[0] - left[0], right[1] - left[1]);
 const inset = ([x, z]) => [x + (0.1 * (right[1] - left[1])) / length, z - (0.1 * (right[0] - left[0])) / length];
 assert.match(astray({walls: [{...wall, left: inset(left), right: inset(right)}]}, building).join(), /survey projects/);
 assert.match(astray({walls: [{...wall, left: right, right: left}]}, building).join(), /Swap/);
 assert.match(astray({walls: [{...wall, left: [left[0] - 1, left[1]], right}]}, building).join(), /off the survey/);
});

test('a front on an old town house hides the generic windows behind it', () => {
 const {houses} = JSON.parse(readFileSync('public/data/district.json', 'utf8'));
 for (const [name, {sheet}] of fronts) {
  if (!houses.some(house => house.id.startsWith('ID_' + sheet.survey))) continue;
  for (const {left, right} of sheet.walls)
   assert.ok(
    modelledWalls.some(([a, b, c, d]) => [left, right].every(end => toSegment(end, [a, b], [c, d]) < 0.1)),
    `${name}: add the wall ${left} to ${right} to modelledWalls in src/ground/district.ts`
   );
 }
});
