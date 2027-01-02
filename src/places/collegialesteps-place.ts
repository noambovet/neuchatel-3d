import * as T from 'three';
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
 const lane = (x: number) => -131.68 - 0.413 * (x + 171);
 function line(x: number, z: number, angle: number, length: number, color: number) {
  const count = Math.ceil(length / 0.42);
  for (let j = 0; j < count; j++) {
   const d = length * ((j + 0.5) / count - 0.5),
    u = x + d * Math.cos(angle),
    v = z - d * Math.sin(angle);
   k.at([u, k.height(u, v) + 0.018, v], angle, () => k.box([0, 0, 0], [length / count + 0.005, 0.016, 0.078], color));
  }
 }
 for (const [i, x] of [-178.3, -175.6, -168.8, -166.3, -160.7, -153.3, -150.6, -147.9].entries()) {
  const z = lane(x) - 4.75;
  park(x, z, 1.96 + (i % 3 === 0 ? Math.PI : 0), i + 3);
 }
 for (const x of [-179.5, -174.4, -170, -165, -162, -159.4, -154.5, -146.6])
  line(x, lane(x) - 2.9, 1.96, 1.35, 0xe1c675);
 for (const [i, x] of [-171, -165.6, -155, -149.6, -139].entries()) {
  park(x, lane(x) + 5.85, 0.392, i + 1);
 }
 line(-156, lane(-156) + 4.62, 0.392, 40, 0x477595);
 for (const x of [-173.8, -168.4, -163, -157.6, -152.2, -146.8, -141.4]) line(x, lane(x) + 5.5, 1.963, 1.9, 0x477595);
 for (const [i, x] of [-183, -173, -163, -157.7, -152.5].entries()) {
  const z = -152.8 - 0.527 * (x + 170);
  park(x, z, 0.485, i + 4);
  line(x - 2.4, z + 1.26, 2.056, 2.13, 0xe2b84e);
 }
 for (const x of [-188, -179, -173, -162, -155, -149]) {
  const z = -146.05 - 0.46 * (x + 170);
  k.bench(x, k.height(x, z), z, 0.435, 0x386857);
 }
 for (const [x, z] of [
  [-185, -139.7],
  [-165, -146.3],
  [-204, -140]
 ]) {
  const y = k.height(x, z);
  k.post([x, y + 0.45, z], 0.245, 0.25, 0.93, iron);
  k.post([x, y + 0.93, z], 0.27, 0.27, 0.065, 0x252b2b);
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
 for (const x of [-179, -169, -155, -144]) {
  const z = lane(x) + 0.5;
  k.at([x, k.height(x, z) + 0.02, z], 0.39, () => {
   k.box([0, 0, 0], [0.44, 0.038, 0.38], iron);
   for (let i = -4; i <= 4; i++) k.box([i * 0.045, 0.021, 0], [0.021, 0.012, 0.32], 0x191a19);
  });
 }
}

export const place: Place = {
 limestone: true,
 draw(k) {
  turret(k);
  k.fine(street);
  k.fine(staircase);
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
   const edge = s * (a.y < 38 ? 1.6 : 1.9);
   const post = (t: number, h: number): P =>
    a
     .clone()
     .lerp(b, t)
     .addScaledVector(side, edge)
     .add(new T.Vector3(0, h, 0))
     .toArray();
   k.bar(post(0, 1), post(1, 1), 0.026, iron);
   for (let i = 0; i <= 4; i++) k.bar(post(i / 4, 0.22), post(i / 4, 1), 0.022, iron);
   k.bar(post(0, 0.09), post(1, 0.09), 0.082, 0x897c68, 6);
  }
 }
 const top: P = [-194.2, 42.28, -127.9];
 k.bar([-201, 43.05, -125], top, 0.014, iron);
 k.bar(top, [-188, 43.52, -131], 0.014, iron);
 k.post([-194.2, 42, -127.9], 0.19, 0.28, 0.49, 0xffedc8, 4, 'lamp');
 k.post([-194.2, 42.32, -127.9], 0.36, 0.072, 0.18, iron, 4);
 k.post([-194.2, 41.73, -127.9], 0.18, 0.21, 0.056, iron, 4);
}

function plaza(k: Kit) {
 for (const [x, z] of [
  [-203.7, -140],
  [-214, -155],
  [-186, -144.5]
 ]) {
  const base = k.height(x, z);
  k.post([x, base + 4, z], 0.084, 0.044, 8.05, iron);
  for (const s of [-1, 1]) {
   k.box([x + s * 0.16, base + 7.24, z], [0.32, 0.074, 0.07], iron);
   k.box([x + s * 0.28, base + 7.3, z], [0.26, 0.19, 0.25], 0x2d3033);
   k.box([x + s * 0.28, base + 7.2, z], [0.23, 0.025, 0.21], 0xffedcc, 'lamp');
  }
 }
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
 // Raised gravel behind the curved retaining cheek.
 k.at([-187.4, 37.52, -126.7], 0.46, () => {
  k.box([0, 0.018, 0], [2.73, 0.17, 2.58], 0x806e55);
  for (const i of [-1, 1]) {
   k.box([i * 1.36, 0.15, 0], [0.14, 0.33, 2.77], 0xab9673);
   k.box([0, 0.15, i * 1.34], [2.82, 0.33, 0.14], 0xab9673);
  }
 });
}
