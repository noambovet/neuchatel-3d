import * as T from 'three';
import {treeRandom} from './planting';
import {seasonAppearance} from './season';
import {foliageTime} from './vegetation';
import type {lawnMask} from './lawnMask';
import type {CameraGround} from './cameraGround';

const V = T.Vector3,
 tau = 2 * Math.PI;
type Point = T.Vector3;
// Habit, pigment, mature height, corolla radius, petals, inflorescence size.
// Illustrative garden cultivars. Dimensions in metres.
export const flowers = [
 ['ray', 0xfffdf2, 0.37, 0.049, 17, 1],
 ['ray', 0xff672f, 0.46, 0.084, 12, 1],
 ['ray', 0xffc423, 0.54, 0.066, 14, 2],
 ['star', 0xd44594, 0.45, 0.078, 7, 2],
 ['ray', 0xffdf38, 0.59, 0.091, 13, 2],
 ['goblet', 0xff3422, 0.52, 0.062, 6, 1],
 ['cup', 0xef3825, 0.49, 0.081, 5, 3],
 ['goblet', 0xffc018, 0.41, 0.052, 7, 1],
 ['bud', 0xe64a41, 0.58, 0.038, 5, 6],
 ['cup', 0x39c5f2, 0.34, 0.066, 7, 3],
 ['bell', 0x8444a1, 0.58, 0.043, 6, 9],
 ['bell', 0xfffaf2, 0.42, 0.027, 6, 13],
 ['bell', 0xff80ae, 0.43, 0.042, 5, 5],
 ['lily', 0xfffbea, 0.52, 0.085, 1, 2],
 ['lily', 0xffefd4, 0.32, 0.064, 1, 3],
 ['spike', 0x9c55cb, 0.63, 0.022, 5, 19],
 ['spike', 0x563288, 0.57, 0.04, 5, 10],
 ['spike', 0xef4a29, 0.7, 0.021, 6, 24],
 ['spire', 0xfd7920, 0.64, 0.045, 5, 6],
 ['reed', 0xce344e, 0.48, 0.018, 4, 5],
 ['cluster', 0x76ccfa, 0.52, 0.032, 4, 17],
 ['cluster', 0xffabc8, 0.46, 0.04, 5, 12],
 ['cluster', 0xfffdfa, 0.47, 0.045, 6, 11],
 ['cluster', 0xf8ae20, 0.32, 0.033, 5, 9],
 ['cluster', 0x5edbf2, 0.29, 0.034, 5, 10],
 ['star', 0xffb51b, 0.32, 0.054, 6, 5],
 ['star', 0x5c49ac, 0.41, 0.065, 5, 2],
 ['star', 0x42cdea, 0.28, 0.031, 5, 7],
 ['spire', 0xffb41b, 0.55, 0.046, 6, 4],
 ['star', 0x78dfef, 0.48, 0.066, 6, 2]
] as const;

// Shared mesh builder for the stalks, folded leaves, curved petals and pine boughs.
export class Sprig {
 xyz: number[] = [];
 rgb: number[] = [];
 indices: number[] = [];
 vertex(p: Point, color: T.Color, light = 1) {
  this.xyz.push(...p);
  this.rgb.push(color.r * light, color.g * light, color.b * light);
  return this.xyz.length / 3 - 1;
 }
 strip(a: Point, b: Point, c: Point, d: Point, col: T.Color, v = 1, w = 1) {
  const i = this.vertex(a, col, v);
  this.vertex(b, col, v);
  this.vertex(c, col, w);
  this.vertex(d, col, w);
  this.indices.push(i, i + 1, i + 2, i + 2, i + 1, i + 3);
 }
 stem(a: Point, b: Point, r: number, col: T.Color, tip = r * 0.73, sides = 4) {
  const axis = b.clone().sub(a).normalize();
  const u = axis
    .clone()
    .cross(Math.abs(axis.y) > 0.9 ? new V(1, 0, 0) : new V(0, 1, 0))
    .normalize(),
   v = axis.clone().cross(u);
  for (let j = 0; j <= sides; j++) {
   const t = (j * tau) / sides,
    n = u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v, Math.sin(t));
   const i = this.vertex(a.clone().addScaledVector(n, r), col, 0.72);
   this.vertex(b.clone().addScaledVector(n, tip), col);
   if (j) this.indices.push(i - 2, i, i - 1, i - 1, i, i + 1);
  }
 }
 finish() {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(this.xyz, 3));
  g.setAttribute('color', new T.Float32BufferAttribute(this.rgb, 3));
  g.setIndex(this.indices);
  g.computeVertexNormals();
  return g;
 }
}
function radial(a: number, y = 0) {
 return new V(Math.cos(a), y, Math.sin(a));
}
export function flowerGeometry(type: number, fine = true) {
 const [habit, ink, h, r, n, count] = flowers[type];
 const rand = treeRandom(type, 446),
  mesh = new Sprig();
 const foliage = new T.Color([0x62942f, 0x477d39, 0x54983b, 0x447747][type % 4]);
 const petal = new T.Color(ink),
  eye = new T.Color(type === 6 || type === 4 ? 0x412226 : 0xffab09);
 const spike = habit === 'spike' || habit === 'spire',
  bell = habit === 'bell',
  cluster = habit === 'cluster';
 const closed = habit === 'reed' || habit === 'bud' || habit === 'goblet';
 const base = new V(0, -0.025, 0);
 // Veined blades curve down from the rosette.
 for (let j = 0; j < (fine ? 7 : 3); j++) {
  const a = 2.4 * j + type;
  const wide = habit === 'lily' || cluster || bell;
  const length = (0.16 + rand() * 0.14) * (closed ? 0.61 : 1);
  const w = wide ? 0.073 : closed ? 0.022 : 0.038;
  const axis = radial(a),
   side = radial(a + Math.PI / 2);
  const root = base.clone();
  let prev = root,
   left = root,
   right = root;
  for (let k = 1; k <= (fine ? 4 : 2); k++) {
   const t = k / (fine ? 4 : 2),
    width = Math.sin(t * Math.PI) * w;
   const mid = root.clone().addScaledVector(axis, t * length);
   mid.y = h * (0.42 + 0.22 * rand()) * t * (closed ? 1.35 : 0.8) + Math.sin(t * 2.8) * 0.09;
   const l = mid.clone().addScaledVector(side, -width),
    b = mid.clone().addScaledVector(side, width);
   l.y -= width * 0.3;
   b.y -= width * 0.25;
   mesh.strip(left, prev, l, mid, foliage, 0.36 + t * 0.5, 0.5 + t * 0.62);
   mesh.strip(prev, right, mid, b, foliage, 0.42 + t * 0.53, 0.56 + t * 0.66);
   prev = mid;
   left = l;
   right = b;
  }
 }
 function flower(p: Point, axis: Point, size: number, j: number) {
  const q = new T.Quaternion().setFromUnitVectors(new V(0, 1, 0), axis.normalize());
  const color = petal.clone().lerp(new T.Color(0xfff7df), rand() * 0.11);
  const bud = closed || habit === 'cup' || bell;
  const petals = fine ? n : Math.min(6, n);
  for (let k = 0; k < petals; k++) {
   const a = (tau * k) / petals + j * 2.4;
   const dir = radial(a).applyQuaternion(q),
    across = radial(a + Math.PI * 0.5).applyQuaternion(q);
   const lily = habit === 'lily';
   const steps = lily ? (fine ? 12 : 5) : fine ? 3 : 1;
   let left = p,
    right = p;
   for (let m = 1; m <= steps; m++) {
    const t = m / steps,
     star = habit === 'star';
    const width =
     (fine ? Math.sin((star ? 0.97 : 0.84) * t * Math.PI) : 0.86) *
     size *
     (bud ? 0.72 : star ? 0.34 : Math.min(0.56, 2.88 / n));
    const length = bud ? 0.56 * Math.sin(t * 2.43) + (bell ? 0.47 * t * t : 0) : t;
    const height = bud ? t * (closed ? 1.85 : bell ? 1.18 : 0.72) : 0.08 * Math.sin(t * 3.14) + t * t * 0.13;
    const mid = p
     .clone()
     .addScaledVector(dir, length * size)
     .addScaledVector(axis, height * size);
    let l = mid.clone().addScaledVector(across, -width),
     u = mid.clone().addScaledVector(across, width);
    if (lily) {
     const edge = (b: number) =>
      p
       .clone()
       .addScaledVector(radial(b).applyQuaternion(q), size * (0.69 + 0.3 * Math.cos(b)))
       .addScaledVector(axis, size * (1.33 + 0.67 * Math.cos(b)));
     l = p;
     u = edge(t * tau);
     left = p;
     right = edge(((m - 1) / steps) * tau);
    }
    mesh.strip(left, right, l, u, color, 0.48 + 0.62 * (t - 1 / steps), 0.6 + 0.62 * t);
    left = l;
    right = u;
   }
  }
  if (!closed && !bell) {
   const z = habit === 'lily' ? 1.24 : habit === 'cup' ? 0.34 : 0.22;
   mesh.stem(
    p,
    p.clone().addScaledVector(axis, size * z),
    size * (habit === 'lily' ? 0.14 : 0.29),
    eye,
    size * 0.09,
    fine ? 7 : 3
   );
  }
 }
 const stalk = new V(0.02, h, 0);
 if (spike || cluster) mesh.stem(base, stalk, 0.006, foliage);
 for (let j = 0; j < count; j++) {
  const t = (j + 0.5) / count,
   a = j * 2.4 + type;
  let p = radial(a).multiplyScalar(count > 1 ? 0.06 + 0.12 * rand() : 0.033);
  p.y = h * (1 - (0.21 * j) / count);
  let axis = radial(a, 0.95 + rand() * 2),
   scale = r;
  if (bell) {
   const side = j % 2 ? -1 : 1;
   const u = (Math.floor(j / 2) + 1) / Math.ceil(count / 2);
   const arc = (s: number) => new V(side * 0.18 * s, h * (1.65 * s - 0.78 * s * s), 0.042 * s);
   const top = arc(u);
   mesh.stem(arc(Math.max(0, u - 1 / Math.ceil(count / 2))), top, 0.004, foliage);
   p = top.clone().add(new V(0.041 * side, -0.026, 0));
   mesh.stem(top, p, 0.0026, foliage);
   axis = new V(0.46 * side, -1, 0.1);
  } else if (spike) {
   const core = base.clone().lerp(stalk, 0.53 + 0.47 * t);
   p = core.clone().addScaledVector(radial(a), r * (1.38 - t));
   mesh.stem(core, p, 0.003, foliage);
   axis = radial(a, 0.47);
   scale *= 1.28 - 0.59 * t;
  } else if (cluster) {
   axis = radial(a, t * 1.75);
   p = stalk.clone().addScaledVector(axis.normalize(), 0.087);
   mesh.stem(stalk, p, 0.0023, foliage);
  } else {
   const mid = p.clone().multiplyScalar(0.48);
   mid.x += 0.029;
   mesh.stem(base, mid, 0.005, foliage);
   mesh.stem(mid, p, 0.004, foliage);
   if (closed) axis = radial(a, 4.6);
  }
  flower(p, axis, scale, j);
 }
 return mesh.finish();
}

type Plant = {x: number; y: number; z: number; r: number; h: number; type: number};
// One candidate per square metre. Decide conflicts from the same eight
// neighbours even at tile edges, so crossing a boundary never moves a stem.
const tile = 12;
function sample(x: number, z: number, salt: number) {
 let n = Math.imul(x, 73856093) ^ Math.imul(z, 19349663) ^ salt;
 n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
 n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
 return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}
type Stem = {matrix: T.Matrix4; type: number; summer: boolean};
export function planting(
 ground: Pick<CameraGround, 'height' | 'roofs'>,
 mask: Pick<ReturnType<typeof lawnMask>, 'sample'>,
 bushes: Plant[],
 growth: (x: number, z: number) => number
) {
 const obj = new T.Object3D();
 return (cx: number, cz: number) => {
  const result: Stem[] = [];
  const nearby = bushes.filter(
   p => Math.abs(p.x - cx - tile / 2) < tile / 2 + 3 && Math.abs(p.z - cz - tile / 2) < tile / 2 + 3
  );
  for (let i = cx; i < cx + tile; i++) {
   candidate: for (let j = cz; j < cz + tile; j++) {
    const x = i + 0.03 + 0.94 * sample(i, j, 57),
     z = j + 0.03 + 0.94 * sample(i, j, 113);
    const lift = mask.sample(x, z);
    if (lift < 0) continue;
    const priority = sample(i, j, 321);
    const patch = 0.5 + 0.26 * Math.sin(x * 0.34 + Math.sin(z * 0.31)) + 0.24 * Math.cos(z * 0.46 - x * 0.19);
    // Denser planting across the Princes lawns. Let the grass show through
    // on public greens and in residential gardens elsewhere in the city.
    const park = x > -377 && x < -248 && z > -174 && z < -101;
    if (priority > (park ? 0.72 : 0.27) + patch * 0.34) continue;
    for (let a = i - 1; a <= i + 1; a++)
     for (let b = j - 1; b <= j + 1; b++) {
      if (sample(a, b, 321) >= priority) continue;
      const dx = a + 0.03 + 0.94 * sample(a, b, 57) - x,
       dz = b + 0.03 + 0.94 * sample(a, b, 113) - z;
      if (dx * dx + dz * dz < 0.87 * 0.87) continue candidate;
     }
    if (growth(x, z) < 0.79 || (ground.roofs?.floor(x, z) ?? -Infinity) > -Infinity) continue;
    if (nearby.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < (0.86 * p.r + 0.08) ** 2)) continue;
    const y = ground.height(x, z);
    if (y < 0.18 || Math.abs(y - ground.height(x + 0.4, z)) + Math.abs(y - ground.height(x, z + 0.4)) > 0.43) continue;
    const scale = (park ? 1 : 0.83) * (0.81 + 0.41 * sample(i, j, 59));
    obj.position.set(x, y + lift, z);
    obj.rotation.set(0, tau * sample(i, j, 18), 0);
    obj.scale.setScalar(scale);
    obj.updateMatrix();
    // A common hue across a loose pocket, interspersed with other varieties.
    const family = sample(Math.floor((x + 1.1 * Math.sin(z)) / 4), Math.floor((z + Math.sin(x)) / 4), 428);
    const type = Math.floor(flowers.length * (sample(i, j, 51) < 0.53 ? family : sample(i, j, 195)));
    result.push({matrix: obj.matrix.clone(), type, summer: sample(i, j, 417) < 0.27 + 0.09 * patch});
   }
  }
  return result;
 };
}

export function borders(
 parent: T.Group,
 layer: T.Object3D,
 tips: T.Matrix4[][],
 phone: boolean,
 mask: ReturnType<typeof lawnMask>,
 scatter: ReturnType<typeof planting>
) {
 const range = phone ? 48 : 100;
 const mat = new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide, roughness: 0.82});
 mat.onBeforeCompile = s => {
  s.uniforms.clock = foliageTime;
  s.uniforms.floral = seasonAppearance;
  s.vertexShader =
   'uniform float clock;uniform vec3 floral;\n' +
   s.vertexShader.replace(
    '#include <begin_vertex>',
    `
 #include <begin_vertex>
 vec3 stem=instanceMatrix[3].xyz;
 float dist=distance(cameraPosition,stem);
 float growth=(1.-smoothstep(.04,.48,floral.z))*(1.-smoothstep(.14,.99,floral.y))*(1.-smoothstep(${(range * 0.77).toFixed(2)},${range}.,dist));
 transformed*=growth*(1.+.38*smoothstep(19.,58.,dist));
 transformed.x+=.028*transformed.y*transformed.y*sin(clock*2.+stem.x+stem.z);
 vColor.rgb*=mix(vec3(1.),vec3(1.15,.82,.64),floral.y);
 `
   );
  s.fragmentShader = s.fragmentShader.replace(
   '#include <lights_fragment_end>',
   `
 #include <lights_fragment_end>
 reflectedLight.indirectDiffuse*=1.38;
 `
  );
 };
 const batches = tips.map((bed, type) =>
  [true, false].map(fine => {
   const m = new T.InstancedMesh(flowerGeometry(type, fine), mat, bed.length + (fine ? 160 : phone ? 320 : 1100));
   m.name = 'Princes flowers ' + type;
   m.receiveShadow = true;
   // Like the flowers of the city, petals a few centimetres wide stay out of
   // the half-size occlusion pass, which reads the direct children of the layer.
   m.userData.excludeFromAO = true;
   m.instanceMatrix.setUsage(T.DynamicDrawUsage);
   layer.add(m);
   return m;
  })
 );
 let hidden = false,
  full = false;
 const last = new V(Infinity, 0, 0),
  p = new V();
 let cache = new Map<number, Stem[]>();
 return (eye: Point, refresh: boolean) => {
  if (refresh) cache.clear();
  if (seasonAppearance.value.z > 0.48 || seasonAppearance.value.y >= 0.99) {
   if (!hidden) for (const pair of batches) for (const m of pair) m.visible = false;
   hidden = true;
   parent.userData.flowersVisible = 0;
   parent.userData.flowerCounts = flowers.map(() => 0);
   return;
  }
  const spring = seasonAppearance.value.x > 0.5;
  if (!refresh && !hidden && spring === full && last.distanceToSquared(eye) < 2.25) return;
  full = spring;
  hidden = false;
  last.copy(eye);
  mask.update(eye.x, eye.z);
  const counts = flowers.map(() => 0);
  for (const pair of batches) for (const m of pair) m.count = 0;
  function draw(type: number, matrix: T.Matrix4) {
   const d = p.setFromMatrixPosition(matrix).distanceToSquared(eye);
   if (d > range * range) return;
   const mesh = batches[type][d < (phone ? 9 : 18) ** 2 ? 0 : 1];
   if (mesh.count >= mesh.instanceMatrix.count) return;
   mesh.setMatrixAt(mesh.count++, matrix);
   counts[type]++;
  }
  // Flowering shrub tips occupy the same branches in both seasons.
  tips.forEach((bed, type) =>
   bed.forEach((matrix, i) => {
    if (spring || i % 4 === 0) draw(type, matrix);
   })
  );
  const next = new Map<number, Stem[]>();
  for (let x = Math.floor((eye.x - range) / tile) * tile; x <= eye.x + range; x += tile)
   for (let z = Math.floor((eye.z - range) / tile) * tile; z <= eye.z + range; z += tile) {
    const key = x * 100000 + z;
    const stems = cache.get(key) ?? scatter(x, z);
    next.set(key, stems);
    for (const stem of stems) if (spring || stem.summer) draw(stem.type, stem.matrix);
   }
  cache = next;
  parent.userData.flowerCounts = counts;
  parent.userData.flowersVisible = counts.reduce((sum, n) => sum + n, 0);
  for (const pair of batches)
   for (const m of pair) {
    m.visible = m.count > 0;
    if (!m.visible) continue;
    m.boundingSphere = null;
    m.instanceMatrix.clearUpdateRanges();
    m.instanceMatrix.addUpdateRange(0, 16 * m.count);
    m.instanceMatrix.needsUpdate = true;
   }
 };
}
