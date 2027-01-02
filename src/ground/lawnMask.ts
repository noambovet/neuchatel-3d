import type * as T from 'three';
import type {Geography} from '../data/geography';
import {lawn, paths, beds, pond} from '../places/jardinData';
import {grassCells} from './centreImagery';
import {donjonApron, lawns} from './green';

// Broad phase over the spatially ordered road triangles. Keep the original
// indices (including junction fans, rail beds, ramps and inset footways).
export function paving(roads: T.Mesh) {
 const {position: p} = roads.geometry.attributes,
  indices = roads.geometry.index!.array;
 const runs: number[][] = [];
 for (let i = 0; i < indices.length; i += 768) {
  let left = Infinity,
   right = -Infinity,
   top = Infinity,
   bottom = -Infinity;
  const end = Math.min(indices.length, i + 768);
  for (let j = i; j < end; j++) {
   const x = p.getX(indices[j]),
    z = p.getZ(indices[j]);
   left = Math.min(left, x);
   right = Math.max(right, x);
   top = Math.min(top, z);
   bottom = Math.max(bottom, z);
  }
  runs.push([left, top, right, bottom, i, end]);
 }
 const pavement = roads.getObjectByName('Street pavements') as T.Mesh<T.InstancedBufferGeometry>;
 return (x: number, z: number, r: number, draw: (polygon: number[][]) => void) => {
  for (const [a, b, c, d, start, end] of runs) {
   if (a > x + r || b > z + r || c < x - r || d < z - r) continue;
   for (let i = start; i < end; i += 3) {
    const u = indices[i],
     v = indices[i + 1],
     w = indices[i + 2];
    if (
     Math.min(p.getX(u), p.getX(v), p.getX(w)) > x + r ||
     Math.max(p.getX(u), p.getX(v), p.getX(w)) < x - r ||
     Math.min(p.getZ(u), p.getZ(v), p.getZ(w)) > z + r ||
     Math.max(p.getZ(u), p.getZ(v), p.getZ(w)) < z - r
    )
     continue;
    draw([
     [p.getX(u), p.getZ(u)],
     [p.getX(v), p.getZ(v)],
     [p.getX(w), p.getZ(w)]
    ]);
   }
  }
  // Pavement instances are already culled by the road layer. Match its
  // millimetre cross sections, including the tapers around driveways.
  if (!pavement) return;
  const {startPoint: a, endPoint: b, startShape: c, endShape: d} = pavement.geometry.attributes;
  for (let i = 0; i < pavement.geometry.instanceCount; i++) {
   const u = a.getX(i),
    v = a.getZ(i),
    s = b.getX(i),
    t = b.getZ(i);
   if (
    Math.min(u, s) > x + r + 12 ||
    Math.max(u, s) < x - r - 12 ||
    Math.min(v, t) > z + r + 12 ||
    Math.max(v, t) < z - r - 12
   )
    continue;
   draw([
    [u, v],
    [s, t],
    [s + d.getX(i) * 0.001, t + d.getY(i) * 0.001],
    [u + c.getX(i) * 0.001, v + c.getY(i) * 0.001]
   ]);
  }
 };
}

const districts = [
 [-2040, 940],
 [-1630, 90],
 [1940, -1220],
 [2790, -2030],
 [-940, -1110],
 [-870, 250]
];
// Same two-channel cover as courtyard and terrain shading. Resolve grass
// separately from the exposure bit, so paving never becomes a verge.
export function coverAt(data: Uint8Array, x: number, z: number) {
 const u = Math.floor(x) + 300,
  v = Math.floor(z) + 400;
 if (u >= 0 && u < 1200 && v >= 0 && v < 600) {
  const i = 2 * (v * 2000 + u) + 1;
  if (data[i + 2400000] > 0) return data[i] > 200;
 }
 for (let i = 0; i < districts.length; i++) {
  const a = Math.floor(x) - districts[i][0] + 200,
   b = Math.floor(z) - districts[i][1] + 140;
  if (a < 0 || a >= 400 || b < 0 || b >= 280) continue;
  const code = data[2 * ((1200 + (b >> 1)) * 2000 + i * 200 + (a >> 1)) + 1] >> (2 * (a & 1) + 4 * (b & 1));
  if (code & 2) return !!(code & 1);
 }
 if (x < -3000 || x >= 3000 || z < -2500 || z >= 1520) return false;
 const cell = Math.floor((z + 2500) / 3) * 2000 + Math.floor((x + 3000) / 3);
 return (
  data[2 * cell] > 228 || (data[2 * cell] === 128 && !!grassCells && !!(grassCells[cell >> 3] & (1 << (cell & 7))))
 );
}

export function lawnMask(
 g: Geography,
 roads: T.Mesh,
 cover: T.DataTexture,
 vines: number[][][],
 distance = 0,
 paintRoads = paving(roads)
) {
 const canvas = document.createElement('canvas');
 const radius = distance ? distance + 29 : 38,
  scale = distance ? 3 : 10,
  n = 2 * radius * scale;
 canvas.width = canvas.height = n;
 const ctx = canvas.getContext('2d', {willReadFrequently: true})!;
 let cx = Infinity,
  cz = Infinity,
  version = -1,
  bytes: Uint8ClampedArray;
 function path(poly: number[][], width = 0, fill = true) {
  ctx.beginPath();
  for (const [x, z] of poly) ctx.lineTo(x, z);
  if (fill) {
   ctx.closePath();
   ctx.fill();
  }
  if (width) {
   ctx.lineWidth = width;
   ctx.stroke();
  }
 }
 let field: Uint8Array | undefined;
 function current() {
  return version === cover.version && field === grassCells;
 }
 function update(x: number, z: number) {
  if (Math.abs(cx - x) < 9 && Math.abs(cz - z) < 9 && current()) return;
  field = grassCells;
  cx = Math.round(x);
  cz = Math.round(z);
  version = cover.version;
  ctx.setTransform(scale, 0, 0, scale, (radius - cx) * scale, (radius - cz) * scale);
  ctx.clearRect(cx - radius, cz - radius, 2 * radius, 2 * radius);
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.fillStyle = '#00ff00';
  const data = cover.image.data as Uint8Array;
  for (let u = cx - radius; u < cx + radius; u++)
   for (let v = cz - radius; v < cz + radius; v++) {
    if (coverAt(data, u + 0.5, v + 0.5)) ctx.fillRect(u, v, 1, 1);
   }
  if (g.hill) {
   const {minX, minZ, width, depth} = g.hill;
   ctx.fillStyle = 'black';
   ctx.fillRect(minX, minZ, width, depth);
   ctx.fillStyle = '#00ff00';
  }
  for (const ring of [...(g.parks ?? []), ...lawns, donjonApron]) {
   if (![-56.84, 385.89, 1045.95, 80.62, 741.08, 306.45, 358.62].includes(ring[0][0])) path(ring);
  }
  // The central atlas also supplies hard relief slabs and gravel.
  ctx.fillStyle = 'black';
  for (let u = cx - radius; u < cx + radius; u++)
   for (let v = cz - radius; v < cz + radius; v++) {
    if (u < -300 || u >= 900 || v < -400 || v >= 200) continue;
    const i = 2 * ((v + 400) * 2000 + u + 300) + 1;
    if (data[i + 2400000] && data[i] < 128) ctx.fillRect(u - 0.28, v - 0.28, 1.56, 1.56);
   }
  ctx.fillStyle = '#ff0000';
  path(lawn);
  ctx.fillStyle = ctx.strokeStyle = 'black';

  // Conservative half-width includes the diagonal of the tuft, lean,
  // animation displacement and half a raster sample.
  const buffer = distance ? 1.38 : 0.76;
  for (const poly of [...g.water, ...beds, ...vines]) path(poly, buffer);
  path(
   pond.map(([x, z]) => [602.8 + (x - 602.8) * 2.06, -390.1 + (z + 390.1) * 2.06]),
   buffer
  );
  paths.forEach((p, i) => path(p, (i ? 3.25 : 4.65) + buffer, false));
  for (const {points, kind, tunnel, width, id} of g.roads) {
   if (tunnel && tunnel !== 'no') continue;
   if (!points.some(([a, b]) => Math.abs(a - cx) < radius + 100 && Math.abs(b - cz) < radius + 100)) continue;
   const span =
    id === 27158123 || id === 233145642
     ? 9
     : typeof width === 'number'
       ? width
       : /foot|path|cycle|steps|pedestrian/.test(kind)
         ? 1.55
         : kind === 'service'
           ? 3.6
           : 5.6;
   path(points, span + buffer, false);
  }
  paintRoads(cx, cz, radius, poly => path(poly, buffer));
  bytes = ctx.getImageData(0, 0, n, n).data;
 }
 function sample(x: number, z: number) {
  const a = Math.floor((x - cx + radius) * scale),
   b = Math.floor((z - cz + radius) * scale);
  if (a < 0 || b < 0 || a >= n || b >= n) return -1;
  const i = (a + b * n) * 4;
  return bytes[i] === 255 ? 0.144 : bytes[i + 1] === 255 ? 0 : -1;
 }
 return {update, sample, current};
}
