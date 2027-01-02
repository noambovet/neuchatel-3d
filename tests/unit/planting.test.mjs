import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'vite';

test('editing district and landmark planting preserves every other branch, crown and colour', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {districtPlanting} = await server.ssrLoadModule('/src/ground/district.ts');
  const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
  const g = {hill: {minX: 0, minZ: 0, width: 90, depth: 90, rows: 2, columns: 2, heights: [430, 430, 430, 430]}};
  const district = [20, 15, 3];
  const first = [20, 15, 3, 1, 71];
  const second = [20, 15, 3, 1, 95];
  const small = [20, 15, 2];
  const variable = [32, 12, 2, 0.5];
  const other = [41, 14, 3, 1];
  const original = [district, first, variable, second, small, [20, 15, 1.25, 2]];
  function build(rows) {
   const k = new Kit(g);
   for (const row of rows) {
    if (row === variable || row === other) k.tree(...row);
    else k.trees.push(row);
   }
   const {cells, flowers} = districtPlanting({trees: k.trees, shrubs: [[18, 14]]}, g);
   assert.equal(cells.size, 1);
   const [{wood, leaves}] = cells.values();
   return [wood.matrices, wood.colors, leaves.matrices, leaves.colors, flowers.matrices, flowers.colors];
  }
  const shrub = build([]);
  const single = row => build([row]).map((values, i) => values.slice(0, values.length - shrub[i].length));
  const reference = new Map([...original, other].map(row => [row, single(row)]));
  assert.notDeepEqual(reference.get(first)[2], reference.get(second)[2]);
  assert.notDeepEqual(reference.get(first)[3], reference.get(second)[3]);
  for (const rows of [original, [other, ...original], original.slice(1), original.toReversed(), original]) {
   const expected = shrub.map((tail, i) => [...rows.flatMap(row => reference.get(row)[i]), ...tail]);
   assert.deepEqual(build(rows), expected);
  }
 } finally {
  await server.close();
 }
});

test('the crossing cable reaches the island tree through its metal clamp', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {islandTree} = await server.ssrLoadModule('/src/ground/planting.ts');
  const {districtPlanting} = await server.ssrLoadModule('/src/ground/district.ts');
  const {place} = await server.ssrLoadModule('/src/places/collegialesteps-place.ts');
  const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
  const {Vector3} = await import('three');
  const g = {
   hill: {minX: -262, minZ: -230, width: 196, depth: 136, columns: 2, rows: 2, heights: [472, 472, 472, 472]}
  };
  const {cells} = districtPlanting({trees: [islandTree], shrubs: []}, g);
  const [{wood}] = cells.values();
  const lines = [];
  const k = new Kit(g);
  k.close = new Kit(g);
  k.close.bar = (a, b, r) => lines.push({a, b, r});
  place.draw(k);
  const wire = lines.filter(({r}) => r === 0.018);
  const eye = wire.at(-1).b;
  const clamp = lines.find(({b, r}) => r === 0.026 && new Vector3(...b).distanceTo(new Vector3(...eye)) < 0.001);
  assert.ok(clamp, 'wire terminates in clamp');
  // Inverse instance transforms put the anchor in the unit cylinder
  // of a real branch, independent of leaf size or winter visibility.
  assert.ok(
   wood.matrices.some(m => {
    const p = new Vector3(...clamp.a).applyMatrix4(m.clone().invert());
    return Math.abs(p.y) < 0.5 && Math.hypot(p.x, p.z) < 0.8;
   }),
   'clamp enters the wood'
  );
 } finally {
  await server.close();
 }
});
