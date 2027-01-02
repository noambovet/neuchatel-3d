import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 server: {middlewareMode: true, hmr: false, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
const {tuft, shootGeometry} = await server.ssrLoadModule('/src/ground/princesGarden.ts');
const {paving, coverAt} = await server.ssrLoadModule('/src/ground/lawnMask.ts');
const T = await import('three');
const {greens} = await server.ssrLoadModule('/src/ground/meadow.ts');
const {bole, treeBases} = await server.ssrLoadModule('/src/ground/treeBases.ts');
const {planting, flowerGeometry, flowers} = await server.ssrLoadModule('/src/ground/princesFlowers.ts');
const {boughs} = await server.ssrLoadModule('/src/ground/princesPines.ts');
const {outcrops} = await server.ssrLoadModule('/src/ground/princesRock.ts');
const {princesDeck} = await server.ssrLoadModule('/src/roads/raisedWalks.ts');
const {parkBends} = await server.ssrLoadModule('/src/roads/paths.ts');

test.after(() => server.close());
const {margins, shrubs} = await server.ssrLoadModule('/src/ground/princesGarden.ts');
const g = JSON.parse(readFileSync('public/data/geography.json', 'utf8'));
const clear = margins(g);
test('the Princes garden leaves the gravel walks and bridge landing open', () => {
 for (const {id, points} of g.roads) {
  if (![32148545, 114540663, 114540664, 1148539921, 1148540616, 1148540617].includes(id)) continue;
  for (const [x, z] of points) assert.ok(clear(x, z) < 0);
 }
 const ground = {height: () => 35};
 const plants = shrubs(clear, ground);
 assert.deepEqual(plants, shrubs(clear, ground));
 assert.ok(plants.length >= 270 && plants.length < 350);
 for (const {x, z, r} of plants) assert.ok(clear(x, z) > r);
 assert.equal(new Set(plants.map(p => p.type)).size, 20);
});

test('folded blades stay inside the 38 cm street clearance including gusts', () => {
 for (const folded of [true, false]) {
  const grass = tuft(folded),
   p = grass.attributes.position;
  assert.equal(p.count, folded ? 520 : 90);
  for (let i = 0; i < p.count; i++) {
   const reach = Math.hypot(p.getX(i), p.getZ(i)) + 1.46 * 0.009 * p.getY(i) ** 2;
   assert.ok(reach < 0.38 - 0.071);
  }
  if (folded)
   assert.ok(
    Math.abs(p.getX(1) - (p.getX(0) + p.getX(2)) / 2) + Math.abs(p.getZ(1) - (p.getZ(0) + p.getZ(2)) / 2) > 0.001
   );
 }
});
test('folded leaves and woody stems have finite faces for each leaf family', () => {
 for (let family = 0; family < 3; family++) {
  const geo = shootGeometry(family),
   p = geo.attributes.position;
  assert.ok(geo.index.count > 800);
  assert.ok(geo.index.array.every(i => i < p.count));
  assert.ok(geo.attributes.normal.array.every(Number.isFinite));
  assert.equal(geo.attributes.color.count, p.count);
 }
});
test('street mask projects a road triangle and the two widths of a tapering pavement', () => {
 const geo = new T.BufferGeometry();
 geo.setAttribute('position', new T.Float32BufferAttribute([0, 1, 0, 0, 2, 8, 3, 2, 8], 3));
 geo.setIndex([0, 1, 2]);
 const roads = new T.Mesh(geo),
  walk = new T.Mesh(new T.InstancedBufferGeometry());
 walk.name = 'Street pavements';
 roads.add(walk);
 walk.geometry.instanceCount = 1;
 for (const [name, values] of Object.entries({
  startPoint: [0, 1, 0, 0],
  endPoint: [0, 2, 8, 0],
  startShape: [-1800, 0, 0, 0],
  endShape: [-750, 0, 0, 0]
 }))
  walk.geometry.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(values), 4));
 const paint = paving(roads),
  shapes = [];
 paint(0, 0, 10, poly => shapes.push(poly));
 assert.deepEqual(shapes, [
  [
   [0, 0],
   [0, 8],
   [3, 8]
  ],
  [
   [0, 0],
   [0, 8],
   [-0.75, 8],
   [-1.8, 0]
  ]
 ]);
 paint(100, 100, 10, () => assert.fail('remote roads entered mask'));
});
test('courtyard paving takes precedence over a coarser grass field', () => {
 const data = new Uint8Array(2000 * 1340 * 2);
 data[2 * (833 * 2000 + 1000)] = 255;
 assert.ok(coverAt(data, 0, 0));
 const i = 2 * (400 * 2000 + 300) + 1;
 data[i + 2400000] = 128;
 assert.ok(!coverAt(data, 0, 0));
 data[i] = 255;
 assert.ok(coverAt(data, 0, 0));
});
test('meadow colour is continuous across tiles and remains green at city scale', () => {
 const colours = new Set();
 for (let x = -2800; x < 2800; x += 43) {
  const c = greens(x, x / 3, new T.Color());
  const neighbour = greens(x + 0.001, x / 3, new T.Color());
  assert.ok(Math.abs(c.g - neighbour.g) < 0.001);
  assert.ok(c.g > c.r && c.g > c.b);
  colours.add(c.getHex());
 }
 assert.ok(colours.size > 80);
});
test('survey and garden bases flare at ground level and have finite normals', () => {
 for (const [garden, upright] of [
  [true, true],
  [true, false],
  [false, false]
 ]) {
  const geometry = bole(garden, upright);
  const p = geometry.attributes.position;
  assert.ok(geometry.attributes.normal.array.every(Number.isFinite));
  const radius = i => Math.hypot(p.getX(i), p.getZ(i));
  assert.ok(radius(0) > radius(p.count - 36) * 2);
  assert.equal(geometry.attributes.bend.count, p.count);
 }
});
test('roots follow soft ground and stop on hard paving', () => {
 const group = new T.Group();
 group.userData.districtTrees = 1;
 group.userData.leafEmitters = [[0, 0, 0, 10, 4]];
 let open = false;
 const bases = treeBases(group, {height: () => 0}, {update() {}, sample: () => (open ? 0 : -1)}, false, [[0, 0, 4, 1]]);
 const roots = group.getObjectByName('Flared roots');
 bases.update(new T.Vector3(0, 2, 0));
 assert.equal(roots.count, 0);
 open = true;
 bases.update(new T.Vector3(2, 2, 0));
 assert.equal(roots.count, 24);
 assert.ok(bases.growth(0, 0) < bases.growth(2, 0));
});

test('spring flowers leave open grass between stems and stay clear of the paths', () => {
 const ground = {height: () => 35};
 const wood = shrubs(clear, ground);
 const scatter = planting(ground, {sample: (x, z) => (clear(x, z) >= 0.69 ? 0 : -1)}, wood, () => 1);
 const spring = [];
 for (let x = -384; x < -240; x += 12) for (let z = -180; z < -96; z += 12) spring.push(...scatter(x, z));
 const summer = spring.filter(p => p.summer);
 assert.equal(flowers.length, 30);
 for (const bed of [spring, summer]) {
  assert.equal(new Set(bed.map(p => p.type)).size, 30);
  const occupied = new Set(
   bed.map(({matrix: m}) => Math.floor(m.elements[12] / 5) * 10000 + Math.floor(m.elements[14] / 5))
  );
  assert.ok(occupied.size > (bed === spring ? 200 : 150));
 }
 const stems = spring.map(({matrix}) => new T.Vector3().setFromMatrixPosition(matrix));
 assert.ok(stems.length > 1200 && summer.length > 300 && summer.length < spring.length * 0.4);
 for (const [i, p] of stems.entries()) {
  assert.ok(clear(p.x, p.z) >= 0.59);
  for (let j = 0; j < i; j++) assert.ok(p.distanceTo(stems[j]) >= 0.869);
 }
 for (const type of flowers.keys())
  for (const fine of [true, false]) {
   const g = flowerGeometry(type, fine);
   assert.ok(g.attributes.normal.array.every(Number.isFinite));
   g.computeBoundingBox();
   assert.ok(g.boundingBox.max.y > 0.12);
  }
});

test('the surveyed pine retains its height at both levels of detail', () => {
 const tree = {x: -341.25, y: 33, z: -120.75, h: 20, r: 6.3};
 for (const touch of [false, true]) {
  const {wood, foliage} = boughs(tree, touch);
  wood.computeBoundingBox();
  assert.ok(Math.abs(wood.boundingBox.max.y - tree.h) < 0.05);
  assert.equal(foliage.attributes.uv.count, foliage.attributes.position.count);
  assert.ok(foliage.attributes.normal.array.every(Number.isFinite));
 }
});

test('the full rampart ledge stays below the bridge walking surface', () => {
 const [x, z, dx, dz, y, rise, half] = princesDeck;
 const L = Math.hypot(dx, dz);
 const mesh = outcrops({height: () => 45});
 mesh.geometry.computeBoundingBox();
 assert.ok(mesh.geometry.boundingBox.min.z < -179 && mesh.geometry.boundingBox.max.z > -116);
 const p = mesh.geometry.attributes.position;
 let under = 0;
 for (let i = 0; i < p.count; i++) {
  const u = p.getX(i) - x,
   v = p.getZ(i) - z;
  const t = (u * dx + v * dz) / (L * L);
  if (t >= 0 && t <= 1 && Math.abs(u * dz - v * dx) < half * L) {
   under++;
   assert.ok(p.getY(i) < y + t * rise - 0.45);
  }
 }
 assert.ok(under > 0);
});
test('the principal gravel path rounds its bends and preserves the fork and bridge landing', () => {
 const road = g.roads.find(r => r.id === 32148545);
 const {points} = parkBends(road);
 assert.ok(points.length > road.points.length);
 assert.deepEqual(points.at(-1), road.points.at(-1));
 for (const [x, z] of [
  [-283.93, -133.89],
  [-331.75, -128.8],
  [-279.02, -142.45]
 ])
  assert.ok(points.some(p => p[0] === x && p[1] === z));
});

test('city flower patches are stable on return and exclude paving, roofs and tree bases', () => {
 const ground = {height: () => 12, roofs: {floor: x => (x < 535 ? 13 : -Infinity)}};
 const scatter = planting(ground, {sample: (_, z) => (z < -307 ? -1 : 0.144)}, [], x => (x > 540 ? 0 : 1));
 const patch = scatter(532, -312);
 assert.ok(patch.length > 4);
 scatter(836, -168);
 assert.deepEqual(scatter(532, -312), patch);
 for (const {matrix} of patch) {
  const [x, y, z] = matrix.elements.slice(12, 15);
  assert.ok(x >= 535 && x <= 540 && z >= -307);
  assert.ok(Math.abs(y - 12.144) < 1e-5);
 }
});
