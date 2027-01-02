import {readdirSync, readFileSync} from 'node:fs';
import {Box3, BufferGeometry, Float32BufferAttribute, Color, Group, Vector3} from 'three';
import {createServer} from 'vite';

export async function openFronts() {
 const server = await createServer({
  configFile: false,
  appType: 'custom',
  server: {middlewareMode: true, ws: false, watch: null},
  optimizeDeps: {noDiscovery: true}
 });
 const {Kit} = await server.ssrLoadModule('/src/places/shared/kit.ts');
 const {own, gradePlaces} = await server.ssrLoadModule('/src/places/index.ts');
 const fronts = [];
 for (const id of Object.keys(own)) {
  const name = id + '-place.ts';
  if (/from '\.\/shared\/sheet'/.test(readFileSync('src/places/' + name, 'utf8')))
   fronts.push([name, await server.ssrLoadModule('/src/places/' + name)]);
 }
 return {server, Kit, own, gradePlaces, fronts};
}

const manifest = JSON.parse(readFileSync('public/data/buildings-manifest.json')),
 raw = readFileSync('public/data/buildings.bin');
/** The survey's triangles of one building, seen from above. */
function survey(building, part) {
 const {offset, count} = manifest.meshes[part].positions,
  xyz = new Float32Array(raw.buffer, raw.byteOffset + offset, count),
  {firstVertex, vertexCount} = building.meshes[part],
  triangles = [];
 for (let i = firstVertex; i < firstVertex + vertexCount; i += 3)
  triangles.push([i, i + 1, i + 2].map(j => [xyz[j * 3], xyz[j * 3 + 2], xyz[j * 3 + 1]]));
 return triangles;
}
function heightAt([p, q, r], [x, z]) {
 const side = ([a, b], [c, d]) => (c - a) * (z - b) - (d - b) * (x - a);
 const a = side(q, r),
  b = side(r, p),
  c = side(p, q);
 if (Math.min(a, b, c) < 0 && Math.max(a, b, c) > 0) return -Infinity;
 return a + b + c ? (a * p[2] + b * q[2] + c * r[2]) / (a + b + c) : -Infinity;
}

// Look squarely at this wall. In (along, height, outward) coordinates
// heightAt gives the signed distance of the survey from the sheet line.
function project(left, triangles, length, dx, dz) {
 return triangles
  .map(tri =>
   tri.map(([x, z, y]) => [(x - left[0]) * dx + (z - left[1]) * dz, y, (z - left[1]) * dx - (x - left[0]) * dz])
  )
  .filter(tri => {
   return tri.some(([x]) => x > 0) && tri.some(([x]) => x < length);
  });
}
function blocked({left, right, wall}, building, length, dx, dz) {
 // Start just inside the sheet since surveyed party walls can overlap
 // by the same 35 cm allowed when matching a sheet to its own survey.
 const nearby = manifest.buildings.filter(
  ({id, bounds: [x, , z, X, , Z]}) =>
   id !== building.id &&
   x <= Math.max(left[0], right[0]) + 1.5 &&
   X >= Math.min(left[0], right[0]) - 1.5 &&
   z <= Math.max(left[1], right[1]) + 1.5 &&
   Z >= Math.min(left[1], right[1]) - 1.5
 );
 const faces = nearby.flatMap(b => project(left, survey(b, 'walls'), length, dx, dz));
 let hits = 0;
 const columns = 11,
  rows = 5;
 for (let i = 0; i < columns; i++)
  for (let j = 0; j < rows; j++) {
   const p = [(length * (i + 0.5)) / columns, wall[0] + ((wall[1] - wall[0]) * (j + 0.5)) / rows];
   if (
    faces.some(face => {
     const depth = heightAt(face, p);
     return depth >= -0.35 && depth <= 1.5;
    })
   )
    hits++;
  }
 return hits > (columns * rows) / 2;
}

export {manifest, survey, heightAt, project, blocked};

export function facesIn({left, right}, roof, length, dx, dz) {
 // Facing the wall with its left end on the left, the house is straight ahead.
 // A long probe can cross the whole width of a short return.
 const step = Math.min(length, 1.5);
 const ahead = [(left[0] + right[0]) / 2 + dz * step, (left[1] + right[1]) / 2 - dx * step];
 return !roof.some(t => Number.isFinite(heightAt(t, ahead)));
}

// Keep world-space triangles by owner. The city survey is used only for
// orientation and neighbours, never as another artist's drawing.
export async function drawings({server, Kit, own, gradePlaces, fronts}, valid = () => true) {
 const {loadDistricts, sampleHeight} = await server.ssrLoadModule('/src/data/geography.ts');
 const read = name => JSON.parse(readFileSync('public/data/' + name + '.json'));
 const g = read('geography');
 await loadDistricts(g, read);
 g.coreTerrain = read('terrain-core').terrain;
 g.hill = read('hill');
 const heights = readFileSync('public/data/hill-heights.bin');
 g.hill.heights = Array.from(
  new Uint16Array(heights.buffer, heights.byteOffset, heights.byteLength / 2),
  y => 429 + y / 1000
 );
 g.surfaceAreaIds = new Set();
 gradePlaces(g);
 const all = [];
 function add(file, geometry) {
  if (!geometry) return;
  geometry.computeBoundingBox();
  all.push({file, box: geometry.boundingBox, position: geometry.attributes.position, index: geometry.index});
 }
 function meshes(file, root) {
  root.updateMatrixWorld(true);
  root.traverse(obj => {
   if (obj.isMesh) add(file, obj.geometry.clone().applyMatrix4(obj.matrixWorld));
  });
 }
 function collect(file, k) {
  for (const batch of Object.values(k.batches)) add(file, batch.build());
  for (const obj of k.details) meshes(file, obj);
  for (const sub of [k.close, k.terrace, k.ground]) if (sub) collect(file, sub);
 }
 // Live places paint textures on a canvas. Only their shapes matter here.
 const ink = new Proxy(() => ink, {get: () => ink, set: () => true});
 const previous = globalThis.document;
 const skip = new Set(fronts.filter(([, m]) => !valid(m.sheet)).map(([name]) => name));
 const places = Object.entries(own).map(([id, p]) => [id + '-place.ts', p.draw]);
 for (const id of ['depot', 'breakwater', 'harbourOverview']) {
  const m = await server.ssrLoadModule('/src/places/' + id + '.ts');
  places.push([id + '.ts', m[id]]);
 }
 try {
  globalThis.document = {createElement: () => ({getContext: () => ink})};
  for (const [file, draw] of places) {
   if (skip.has(file)) continue;
   const k = new Kit(g);
   draw(k);
   collect(file, k);
  }
 } finally {
  if (previous === undefined) delete globalThis.document;
  else globalThis.document = previous;
 }
 const ground = {height: (x, z) => sampleHeight(g, x, z, true)};
 for (const file of readdirSync('src/roads')) {
  if (!file.endsWith('.ts') || !/export const passage\b/.test(readFileSync('src/roads/' + file, 'utf8'))) continue;
  const {passage} = await server.ssrLoadModule('/src/roads/' + file);
  const group = new Group(),
   color = new Color();
  const vertices = [];
  const face = (a, b, c, d) => vertices.push(...a, ...b, ...c, ...a, ...c, ...d);
  if (passage.draw) group.add(passage.draw[1](ground, face, g, face));
  passage.structure?.[1]({
   ground,
   group,
   face,
   shut: face,
   folded: face,
   arch: () => {}, // Standard railway portals, outside the hand-drawn fronts.
   iron: color,
   stone: color,
   lining: color
  });
  meshes(file, group);
  if (vertices.length)
   add(file, new BufferGeometry().setAttribute('position', new Float32BufferAttribute(vertices, 3)));
 }
 return all;
}

export const limit = 0.2;
export function overlaps({walls}, geometry, owner) {
 return walls.flatMap(({left: [x, z], right: [X, Z], wall, foot, ground, eaves, shops = []}, n) => {
  const bottom = Math.min(wall[0], foot?.[0] ?? Infinity, ground?.[0] ?? Infinity, ...shops.map(s => s.from));
  const top = eaves?.y ?? wall[1],
   length = Math.hypot(X - x, Z - z),
   dx = (X - x) / length,
   dz = (Z - z) / length;
  const bounds = new Box3().setFromPoints([new Vector3(x, bottom, z), new Vector3(X, top, Z)]).expandByScalar(0.6);
  // Rasterise the union per file. Test depth at the sample itself so a
  // crossing wall counts only where it passes through the narrow slab.
  const masks = new Map(),
   cols = 100,
   rows = 100;
  for (const {file, box, position, index} of geometry) {
   if (file === owner || !bounds.intersectsBox(box)) continue;
   if (!masks.has(file)) masks.set(file, new Uint8Array(cols * rows));
   const mask = masks.get(file);
   const vertex = i => {
    const j = index ? index.getX(i) : i,
     a = position.getX(j) - x,
     b = position.getZ(j) - z;
    return [
     ((a * dx + b * dz) * cols) / length,
     ((position.getY(j) - bottom) * rows) / (top - bottom),
     b * dx - a * dz
    ];
   };
   for (let i = 0; i < (index?.count ?? position.count); i += 3) {
    const tri = [vertex(i), vertex(i + 1), vertex(i + 2)];
    if (tri.every(p => p[2] < -0.2) || tri.every(p => p[2] > 0.6)) continue;
    const [a, b, c] = tri;
    const end = Math.min(cols, Math.max(a[0], b[0], c[0])),
     high = Math.min(rows, Math.max(a[1], b[1], c[1]));
    for (let u = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0]))); u < end; u++)
     for (let v = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); v < high; v++) {
      if (mask[u + v * cols]) continue;
      const depth = heightAt(tri, [u + 0.5, v + 0.5]);
      if (depth >= -0.2 && depth <= 0.6) mask[u + v * cols] = 1;
     }
   }
  }
  return Array.from(masks, ([file, mask]) => ({
   wall: n,
   file,
   share: mask.reduce((a, b) => a + b, 0) / mask.length
  })).filter(m => m.share);
 });
}
