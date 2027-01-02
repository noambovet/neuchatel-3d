import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {CylinderGeometry} from 'three';
import {createServer, parseAst} from 'vite';
import config from '../../vite.config.mjs';

test('Batched cylinders share cap centres without changing triangles or shading', async () => {
 const server = await createServer({
  configFile: false,
  server: {middlewareMode: true, hmr: false, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 try {
  const {cylinder} = await server.ssrLoadModule('/src/places/shared/batch.ts');
  for (const sides of [3, 4, 7, 12, 48]) {
   const original = new CylinderGeometry(1, 1, 1, sides);
   const shape = cylinder(sides);
   assert.equal(cylinder(sides), shape);
   assert.ok(shape.attributes.position.count < original.attributes.position.count);
   const [a, b] = [original, shape].map(g => g.toNonIndexed());
   for (const key of ['position', 'normal']) assert.deepEqual(a.attributes[key].array, b.attributes[key].array);
  }
 } finally {
  await server.close();
 }
});

test('Production Three keeps standard lighting and shadow maps and rejects unsupported materials', async () => {
 const id = fileURLToPath(import.meta.resolve('three')).replaceAll('\\', '/');
 const plugin = config.plugins.find(p => p.name === 'three-shaders');
 const {code} = await plugin.transform(readFileSync(id, 'utf8'), id);
 const vars = parseAst(code).body.flatMap(n => n.declarations ?? []);
 const byName = Object.fromEntries(vars.map(n => [n.id.name, n.init?.value]));
 const chunks = Object.fromEntries(
  vars.find(n => n.id.name === 'ShaderChunk').init.properties.map(p => [p.key.name, byName[p.value.name]])
 );
 for (const [name, source] of Object.entries(chunks)) {
  if (source === '')
   assert.match(
    name,
    /^(clearcoat|iridescence|transmission|gradientmap|lights_toon|lights_phong|linedashed|meshmatcap|meshphong|meshtoon|shadow|sprite)_/
   );
 }
 assert.equal(chunks.meshphong_frag, '');
 assert.match(chunks.meshphysical_frag, /#define STANDARD/);
 assert.match(chunks.lights_physical_pars_fragment, /BRDF_GGX/);
 assert.doesNotMatch(chunks.lights_physical_pars_fragment, /#ifdef USE_IRIDESCENCE/);
 assert.ok(chunks.shadowmap_pars_fragment.length > 0);
 await assert.rejects(plugin.transform('new T.MeshPhysicalMaterial()', '/src/example.ts'), /Review/);
});
