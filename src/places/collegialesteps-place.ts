import * as T from 'three';
import {islandTree, treeRandom} from '../ground/planting';
import {angle, frame, halfRoad, walkWidth, parallel, wallBays, bayWidth, bayDepth} from '../ground/parvisLayout';
import {motorcar} from '../moving/motorcar';
import {iron, type Kit, type Place, type P} from './shared/kit';

// Fitted to the two rows of district trees and the occupied parts of
// SWISSIMAGE. Bay occupancy, vehicle shapes and paint are illustrative.
function street(k: Kit) {
 const paint = [0x293442, 0xdddcd4, 0x932e29, 0x51545b, 0x9eabb2, 0x232524, 0xd0bf8a];
 function park(x: number, z: number, a: number, i: number) {
  const c = Math.cos(a),
   s = Math.sin(a);
  const heights = [-1, 1].flatMap(u =>
   [-1, 1].map(v => k.height(x + 1.34 * u * c + 0.85 * v * s, z - 1.34 * u * s + 0.85 * v * c))
  );
  const [l, r, b, d] = heights;
  const normal = new T.Vector3((l + r - b - d) / 5.36, 1, (l + b - r - d) / 3.4).normalize();
  const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), normal);
  k.at([x, (l + r + b + d) / 4 - 0.012, z], a, () => motorcar(k, paint[i % paint.length], i % 3, true), q);
 }

 function line(x: number, z: number, angle: number, length: number, color: number) {
  const count = Math.ceil(length / 0.42);
  for (let j = 0; j < count; j++) {
   const d = length * ((j + 0.5) / count - 0.5),
    u = x + d * Math.cos(angle),
    v = z - d * Math.sin(angle);
   k.at([u, k.height(u, v) + 0.018, v], angle, () => k.box([0, 0, 0], [length / count + 0.005, 0.016, 0.078], color));
  }
 }
 // Keep a clear strip in front of the wall bays. Break the yellow
 // lines at tree pits, and fit blue markings to the same bay ends as the cars.
 const normal = angle + Math.PI / 2;
 for (const [start, count] of wallBays) {
  const front = -halfRoad - walkWidth;
  for (let i = 0; i <= count; i++) {
   const u = start + i * bayWidth;
   line(...frame(u, front - 0.65), normal, 1.3, 0xd3b963);
   if (i < count && !(start > 25 && i === 2))
    park(...frame(u + bayWidth / 2, front - bayDepth / 2), normal + (i % 2) * Math.PI, i + count);
  }
 }
 const {start, count, length, width} = parallel;
 line(...frame(start + (count * length) / 2, halfRoad), angle, count * length, 0x507a99);
 for (let i = 0; i <= count; i++) {
  const u = start + i * length;
  line(...frame(u, halfRoad + width / 2), normal, width, 0x507a99);
  if (i < count && i !== 2) park(...frame(u + length / 2, halfRoad + width / 2), angle, i + 1);
 }
 for (const [i, x] of [-183, -173, -163, -157.7, -152.5].entries()) {
  const z = -152.8 - 0.527 * (x + 170);
  park(x, z, 0.485, i + 4);
  line(x - 2.4, z + 1.26, 2.056, 2.13, 0xe2b84e);
 }
 // Face the overlook. Each pair of feet follows the local parapet,
 // between the tree trunks and clear of the three links to the church.
 for (const [x, z, yaw] of [
  [-188.7, -137.8, 0.39],
  [-179.5, -142.9, 0.39],
  [-172.8, -145.9, 0.39],
  [-162.9, -149.6, 0.35],
  [-155.9, -152.2, 0.32],
  [-149.25, -154.05, 0.32]
 ]) {
  k.bench(x, k.height(x, z), z, yaw, 0x386857);
 }
 for (const [x, z] of [
  [-185, -139.7],
  [-165, -146.3],
  [-204, -140]
 ]) {
  const y = k.height(x, z);
  k.at([x, y, z], 0.49, () => litterBin(k));
 }
 for (const [x, z] of [
  [-171.53, -134.53],
  [-163.6, -137.57],
  [-156.13, -141.07],
  [-141.67, -146.36]
 ]) {
  const y = k.height(x, z);
  k.post([x, y + 0.015, z], 0.89, 0.86, 0.11, 0x685342, 10);
  k.at([x, y, z], 0.39, () => {
   for (const side of [-1, 1]) {
    for (const dx of [-0.32, 0.32]) k.bar([dx, -0.1, 0.78 * side], [dx, 0.67, 0.78 * side], 0.024, iron);
    k.bar([-0.32, 0.67, 0.78 * side], [0.32, 0.67, 0.78 * side], 0.024, iron);
   }
  });
 }
 for (const u of [1, 12, 23, 35]) {
  const [x, z] = frame(u, -halfRoad + 0.12);
  k.at([x, k.height(x, z) + 0.02, z], 0.39, () => {
   k.box([0, 0, 0], [0.44, 0.038, 0.38], iron);
   for (let i = -4; i <= 4; i++) k.box([i * 0.045, 0.021, 0], [0.021, 0.012, 0.32], 0x191a19);
  });
 }
}

// Dark painted steel with an open throat under the rain hood.
function litterBin(k: Kit) {
 const enamel = 0x29403d,
  rim = 0x495750;
 k.post([0, 0.036, 0], 0.238, 0.238, 0.13, iron, 20);
 k.post([0, 0.423, 0], 0.212, 0.232, 0.69, enamel, 24);
 for (let i = 0; i < 20; i++)
  k.at([0, 0, 0], (i * Math.PI) / 10, () => {
   k.bar([0, 0.116, 0.213], [0, 0.708, 0.231], 0.009, rim, 5);
   if (i % 5 === 0) k.box([0, 0.078, 0.24], [0.035, 0.022, 0.014], rim);
  });
 for (const [y, r] of [
  [0.12, 0.225],
  [0.714, 0.241],
  [0.751, 0.248],
  [0.934, 0.274]
 ]) {
  k.post([0, y, 0], r, r, 0.027, rim, 24);
 }
 k.post([0, 0.768, 0], 0.207, 0.207, 0.012, 0x101816, 24);
 for (const s of [-1, 1]) {
  k.box([s * 0.219, 0.843, 0], [0.032, 0.186, 0.065], enamel);
  k.box([s * 0.219, 0.863, 0.037], [0.016, 0.016, 0.009], 0xb7aa82);
 }
 k.post([0, 0.974, 0], 0.276, 0.163, 0.061, enamel, 24);
 k.post([0, 1.008, 0], 0.164, 0.035, 0.016, rim, 24);
 k.box([0, 0.532, 0.238], [0.128, 0.127, 0.016], 0xc0b891);
 k.box([0, 0.532, 0.248], [0.103, 0.102, 0.008], enamel);
 k.box([0, 0.562, 0.254], [0.067, 0.009, 0.004], 0xe4e1c8);
 for (const s of [-1, 0, 1]) k.box([s * 0.018, 0.523, 0.254], [0.012, 0.048, 0.004], 0xe4e1c8);
}

export const place: Place = {
 limestone: true,
 draw(k) {
  turret(k);
  k.fine(street);
  k.fine(staircase);
  k.fine(stairPlanting);
  k.fine(plaza);
 }
};
// Upper chamber centred on the surveyed octagon of BA8C119F.
// The roof has a small flare at the eaves. Separate tile courses follow
// the pitch, with eight hip tiles running up to the measured peak.
function turret(k: Kit) {
 k.at([-200.705, 0, -129.9], 0.014, () => {
  const trim = 0xc7a36a;
  for (let j = 0; j < 8; j++) {
   const a = (j * Math.PI) / 4;
   k.at([0, 0, 0], a, () => {
    k.box([0, 45.98, 2.46], [2.14, 3.42, 0.26], 0xc2a67c);
    for (const x of [-0.52, 0.52]) {
     for (let i = 0; i < 4; i++)
      k.box([x, 43.71 + i * 0.156, 2.385 + i * 0.062], [0.24, 0.16, 0.16 + i * 0.092], 0xad9267);
    }
    k.box([0, 44.38, 2.48], [2.21, 0.14, 0.38], trim);
    k.box([0, 47.7, 2.49], [2.26, 0.24, 0.48], 0x60432d);
    if (j % 2 === 0 || j === 1) {
     k.box([0, 46.13, 2.62], [0.87, 1.27, 0.12], trim);
     k.box([0, 46.13, 2.688], [0.64, 1.01, 0.058], 0x252527);
     for (let i = -2; i <= 2; i++) k.bar([i * 0.127, 45.63, 2.74], [i * 0.127, 46.63, 2.74], 0.016, iron);
     for (const y of [45.9, 46.4]) k.box([0, y, 2.74], [0.67, 0.035, 0.04], iron);
     k.box([0, 45.51, 2.69], [0.98, 0.115, 0.27], trim);
    }
   });
   k.bar(
    [2.98 * Math.sin(((j + 0.5) * Math.PI) / 4), 47.82, 2.98 * Math.cos(((j + 0.5) * Math.PI) / 4)],
    [0, 50.32, 0],
    0.059,
    0x80402b
   );
  }
  for (let j = 0; j < 17; j++) {
   const radius = 3.02 * (1 - j / 17);
   k.at([0, 47.77 + (j + 0.5) * 0.148, 0], Math.PI / 8, () =>
    k.post([0, 0, 0], radius, Math.max(0, radius - 0.195), 0.179, [0x714734, 0x613c2e, 0x784736][j % 3], 8)
   );
  }
 });
}
function staircase(k: Kit) {
 const v = new T.Vector3(-201.15, 43.35, -141.08);
 const foot = new T.Vector3(-195.3, 37.84, -130.23);
 for (const [a, b] of [
  [v, v.clone().lerp(foot, 0.45).setY(40.595)],
  [v.clone().lerp(foot, 0.55).setY(40.595), foot],
  [new T.Vector3(-193.27, 37.54, -126.12), new T.Vector3(-190.03, 33.98, -120.1)]
 ]) {
  const side = new T.Vector3(a.z - b.z, 0, b.x - a.x).normalize();
  for (const s of [-1, 1]) {
   const edge = a.y < 38 ? s * 1.6 : s < 0 ? -1.42 : 1.9;
   const post = (t: number, h: number): P =>
    a
     .clone()
     .lerp(b, t)
     .addScaledVector(side, edge)
     .add(new T.Vector3(0, h, 0))
     .toArray();
   k.bar(post(0, 1), post(1, 1), 0.019, iron);
   for (let i = 0; i <= 4; i++) {
    const t = 0.025 + (0.95 * i) / 4;
    k.bar(post(t, 0.18), post(t, 1), 0.014, iron);
    k.post(post(t, 0.238), 0.05, 0.04, 0.035, iron, 8);
   }
   for (const t of [0, 1]) k.bar(post(t, 1), post(t, 0.89), 0.019, iron);
  }
 }
 // Attach at the tree's central leader, above the first set of forks.
 // The other eye is seated in the surveyed house face at z = -125.
 const [x, z, r, , , base] = islandTree;
 const height = 2.7 + r * 0.82 * (1.47 + 0.72 * treeRandom(...islandTree)());
 const trunk: P = [x + 0.03, base - 0.04 + height * 0.67, z];
 const eye: P = [trunk[0] - 0.102, trunk[1], z];
 k.post(trunk, 0.091, 0.09, 0.115, iron, 12);
 k.bar(trunk, eye, 0.026, iron);
 const hook: P = [-194.2, 42.12, -127.9];
 const bracket: P = [-198.18, 43.05, -125];
 k.bar([-198.41, 43.05, -125], bracket, 0.04, iron);
 for (const end of [bracket, eye]) {
  let previous = hook;
  for (let i = 1; i <= 12; i++) {
   const t = i / 12;
   const p = new T.Vector3(...hook).lerp(new T.Vector3(...end), t);
   p.y -= 0.29 * t * (1 - t);
   k.bar(previous, p.toArray(), 0.018, iron);
   previous = p.toArray();
  }
 }
 k.post(hook, 0.051, 0.047, 0.069, iron);
 k.bar(hook, [-194.2, 41.94, -127.9], 0.022, iron);
 k.at([-194.2, 41.28, -127.9], 0.4, () => {
  k.lantern(0);
  k.post([0, 0, 0], 0.205, 0.225, 0.054, iron, 4);
 });
}

function plaza(k: Kit) {
 for (let i = 0; i < 3; i++) {
  const x = -205.5 - i * 0.94,
   z = -141 + i * 0.45;
  const y = k.height(x, z);
  k.post([x, y + 0.4, z], 0.055, 0.055, 0.8, iron);
  k.post([x, y + 0.68, z], 0.058, 0.058, 0.08, 0xe5d98f);
 }
 // Two bicycles against the garden wall. Their wheels share a template.
 const rim = new T.TorusGeometry(0.33, 0.023, 5, 20);
 for (const [x, z] of [
  [-218, -151],
  [-218.65, -152.35]
 ]) {
  k.at([x, k.height(x, z), z], -1.09, () => {
   for (const u of [-0.52, 0.52]) {
    k.add(rim, [u, 0.35, 0], 0x2d3032);
    for (let i = 0; i < 6; i++)
     k.bar(
      [u, 0.35, 0],
      [u + 0.31 * Math.cos((i * Math.PI) / 3), 0.35 + 0.31 * Math.sin((i * Math.PI) / 3), 0],
      0.007,
      iron,
      4
     );
   }
   const frame: P[] = [
    [-0.52, 0.35, 0],
    [-0.16, 0.84, 0],
    [0.36, 0.85, 0],
    [0, 0.32, 0],
    [-0.52, 0.35, 0]
   ];
   for (let i = 1; i < frame.length; i++) k.bar(frame[i - 1], frame[i], 0.026, 0x34575a);
   k.bar([0, 0.32, 0], [-0.19, 0.94, 0], 0.024, iron);
   k.bar([0.52, 0.35, 0], [0.31, 1.03, 0], 0.023, iron);
   k.bar([0.31, 1.03, -0.22], [0.31, 1.03, 0.22], 0.021, iron);
   k.box([-0.19, 0.94, 0], [0.22, 0.065, 0.14], 0x292627);
  });
 }
 // Short iron grate on the channel beyond the landing.
 const [gx, gz] = [-188.25, -118.93];
 k.at([gx, k.height(gx, gz) + 0.014, gz], 0.495, () => {
  k.box([0, 0, 0], [0.38, 0.027, 0.16], 0x343636);
  for (let i = -4; i <= 4; i++) k.box([i * 0.038, 0.015, 0], [0.014, 0.008, 0.12], 0x161e1d);
 });
 // Fallen leaves around the tree bed. Keep the open corner clear.
 for (let i = 0; i < 85; i++) {
  const a = i * 2.4,
   r = 1.58 + k.random() * 0.45;
  const x = -187.4 + r * Math.cos(a),
   z = -126.7 + r * Math.sin(a);
  if (z < -128.05 || z > -125.1) continue;
  k.at([x, 37.508, z], a, () => k.box([0, 0, 0], [0.052, 0.009, 0.026], [0x9b652b, 0xb99750, 0x786230][i % 3]));
 }
 // Raised gravel behind the curved retaining cheek.
 k.at([-187.4, 37.52, -126.7], 0.46, () => {
  k.box([0, 0.018, 0], [2.36, 0.11, 2.26], 0x655039);
  for (const i of [-1, 1]) {
   k.box([i * 1.21, 0.07, 0], [0.08, 0.19, 2.42], 0xab9673);
   k.box([0, 0.07, i * 1.17], [2.34, 0.19, 0.08], 0xab9673);
  }
 });
}
// Reuse a dark branching core with loose sprays of leaves on the outer
// canopy. Locations are fitted to the strips outside the coping stones.
function stairPlanting(k: Kit) {
 const core = new T.IcosahedronGeometry(1);
 const spray = new T.BufferGeometry(),
  points: number[] = [],
  indices: number[] = [];
 for (let i = 0; i < 84; i++) {
  const angle = i * 2.4,
   y = k.random() * 1.45 - 0.46,
   r = Math.sqrt(1 - y * y);
  const x = Math.cos(angle),
   z = Math.sin(angle),
   w = 0.045 + k.random() * 0.057;
  const start = points.length / 3;
  for (const [length, side, h] of [
   [0.59, 0, -0.16],
   [0.86, -w, 0.01],
   [1 + k.random() * 0.24, 0, k.random() * 0.32],
   [0.86, w, 0.03]
  ]) {
   points.push(x * r * length - z * side, y * length + h, z * r * length + x * side);
  }
  indices.push(start, start + 3, start + 2, start, start + 2, start + 1);
 }
 spray.setAttribute('position', new T.Float32BufferAttribute(points, 3));
 spray.setIndex(indices);
 spray.computeVertexNormals();
 function shrub(p: P, r: number, h: number) {
  k.at(p, k.random() * 6.28, () => {
   k.add(core, [0, h * 0.28, 0], 0x304123, 'leaves', [r * 0.81, h * 0.69, r * 0.79]);
   for (let i = 0; i < 3; i++) {
    const a = i * 2.1;
    const center: P = [Math.cos(a) * r * 0.34, h * (0.32 + k.random() * 0.24), Math.sin(a) * r * 0.34];
    k.add(core, center, 0x415528, 'leaves', [r * 0.54, h * 0.47, r * 0.55]);
    k.add(spray, center, [0x78913c, 0x587331, 0x65833a][i], 'leaves', [r * 0.72, h * 0.63, r * 0.7]);
   }
  });
 }
 // Two flanking groups on the square, clear of the opening.
 k.at([-201.15, 43.35, -141.08], Math.atan2(5.85, 10.85), () => {
  for (const s of [-1, 1]) {
   k.at([s * 2.92, 0, -1.18], 0, () => {
    k.box([0, 0.046, 0], [1.58, 0.16, 0.64], 0x544331);
    for (const end of [-1, 1]) {
     k.box([end * 0.83, 0.06, 0], [0.06, 0.2, 0.78], 0xb7a687);
     k.box([0, 0.06, end * 0.36], [1.61, 0.2, 0.06], 0xb7a687);
    }
    for (let i = 0; i < 4; i++)
     shrub([i * 0.38 - 0.57, 0.13, k.random() * 0.12 - 0.06], 0.31 + k.random() * 0.09, 0.32 + k.random() * 0.23);
   });
  }
 });
 for (const [x, y, z, dx, dy, dz, offset] of [
  [-201.15, 43.35, -141.08, 5.85, -5.51, 10.85, 2.13],
  [-201.15, 43.35, -141.08, 5.85, -5.51, 10.85, -1.72],
  [-193.27, 37.54, -126.12, 3.24, -3.56, 6.02, 2.07]
 ]) {
  const lower = y < 38;
  for (const t of lower
   ? [0.09, 0.13, 0.18, 0.26, 0.52, 0.57, 0.63, 0.84, 0.88]
   : [0.045, 0.078, 0.11, 0.25, 0.29, 0.33, 0.48, 0.52, 0.56, 0.72, 0.76, 0.89, 0.92]) {
   if (offset < 0 && t > 0.52) continue;
   const progress = lower ? t : t < 0.5 ? Math.min(0.5, t / 0.9) : Math.max(0.5, (t - 0.1) / 0.9);
   const side = offset + (lower ? (k.random() - 0.5) * 0.2 : 0);
   shrub(
    [x + t * dx - 0.88 * side, y + dy * progress - 0.07, z + t * dz + 0.475 * side],
    lower ? 0.13 + k.random() * 0.13 : 0.18,
    (lower ? 0.18 : 0.38) + k.random() * 0.25
   );
  }
 }
 // The house recedes from the rail toward the crossing. Keep the
 // plants on the bank, leaving a thin pebble strip along the coping.
 const yaw = Math.atan2(3.24, 6.02),
  pitch = Math.hypot(3.24, 6.02);
 const bank = (s: number, t: number): P => {
  const x = -193.27 + Math.sin(yaw) * t - Math.cos(yaw) * s;
  const z = -126.12 + Math.cos(yaw) * t + Math.sin(yaw) * s;
  return [x, k.height(x, z), z];
 };
 for (const [s, t, r] of [
  [3.39, 0.53, 0.32],
  [3.04, 0.81, 0.23],
  [3.47, 1.13, 0.24],
  [2.76, 1.89, 0.16],
  [3.12, 2.31, 0.21],
  [3.32, 3.92, 0.28],
  [3.01, 4.31, 0.23],
  [2.72, 5.92, 0.19],
  [2.85, 6.28, 0.13]
 ]) {
  shrub(bank(s, t), r, r * 1.3);
 }
 // Return the edging into the house. The granite sill in front of
 // the flight is only 6 mm proud of the apron and spans both rails.
 k.at([-190.03, 33.988, -120.1], yaw, () => {
  for (let j = 0; j < 4; j++) {
   k.box([(j - 1.5) * 0.84, -0.054, 0.148], [0.837, 0.12, 0.32], [0xa6a298, 0xaaa59a][j % 2]);
   k.box([-1.99 - j * 0.62, -0.04, -0.06], [0.617, 0.25, 0.31], [0x968970, 0xa3957d][j % 2]);
  }
 });
 // Short lengths of weathered edging and scattered chips in the bed.
 const tilt = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.atan(3.56 / pitch));
 for (let j = 0; j < 10; j++) {
  const p = bank(2.43, ((j + 0.5) * pitch) / 10);
  k.at(p, yaw, () => k.box([0, -0.08, 0], [0.115, 0.29, 0.765], [0x8e816c, 0x928971, 0x9a8b77][j % 3]), tilt);
 }
 for (let j = 0; j < 115; j++) {
  const t = 0.23 + k.random() * 6.3;
  const p = bank(1.79 + k.random() * (2.39 - 0.128 * t), t);
  const r = 0.035 + k.random() ** 3 * 0.17;
  k.add(core, p, [0x827763, 0x958873, 0x655c4e, 0xa0957d][j % 4], 'solid', [r, r * 0.78, r * 0.84]);
 }
 // A few dry leaves against the sides of the horizontal tread faces.
 k.at([-193.27, 37.54, -126.12], yaw, () => {
  for (let j = 0; j < 63; j++) {
   const i = Math.floor(k.random() * 23);
   const x = (j % 2 ? 1 : -1) * (1.44 - k.random() ** 2 * 0.53);
   k.at([x, 0.024 - (i * 3.56) / 23, ((i + 0.22 + 0.5 * k.random()) * pitch) / 23], j * 2.4, () => {
    k.box([0, 0, 0], [0.046 + k.random() * 0.037, 0.006, 0.032], [0x9a6033, 0xb18c4d, 0x84663c][j % 3]);
   });
  }
 });
}
