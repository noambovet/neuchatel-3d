import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createServer} from 'vite';

const server = await createServer({
 configFile: false,
 server: {middlewareMode: true, hmr: false, ws: false, watch: null},
 optimizeDeps: {noDiscovery: true}
});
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
 for (const {x, z, r} of plants) assert.ok(clear(x, z) > r);
 assert.equal(new Set(plants.map(p => p.type)).size, 12);
});
