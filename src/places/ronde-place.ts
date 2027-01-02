import {treeRandom} from '../ground/planting';
import {createIndividualLeaves} from '../ground/foliageGeometry';
import {BoxGeometry, ExtrudeGeometry, IcosahedronGeometry, Quaternion, Shape, Vector3} from 'three';
import {flights, ronde} from '../ground/ronde';
import {unitBox} from './shared/batch';
import {type Kit, type Place, cream, stone, iron} from './shared/kit';

// Keep the rails, stairs and walking surface on one profile. Local +z
// faces the castle. The same section is seen from both sides of the ravine.
export const place: Place = {live: true, draw: walk};

// The two uphill flights share a single section. Extrude across the stair
// so the bevel ends at the inner face of the stone, even at the first rise.
function towerStair(k: Kit, length: number, rise: number, n: number, outside: boolean) {
 const run = length / n,
  step = rise / n;
 const face = new Shape();
 face.moveTo(0, -0.24);
 for (let j = 0; j < n; j++) {
  const x = j * run,
   y = (j + 1) * step;
  face.lineTo(x, y - 0.005);
  face.lineTo(x + 0.005, y);
  face.lineTo(x + run, y);
 }
 face.lineTo(length, rise - 0.24);
 k.add(new ExtrudeGeometry(face, {depth: 1.34, bevelEnabled: false}), [0, 0, -0.67], 0xc8bca6);

 // Vertical ends sit square on the landing. The last tread levels out
 // against the stone turn inside and runs flush into the gravel outside.
 const side = new Shape();
 side.moveTo(0, -0.35);
 side.lineTo(0, step + 0.04);
 side.lineTo(length - run, rise + 0.04);
 side.lineTo(length, rise + (outside ? 0 : 0.04));
 side.lineTo(length, rise - 0.35);
 const curb = new ExtrudeGeometry(side, {depth: 0.15, bevelEnabled: false});
 for (const s of [-1, 1]) {
  const z = s * 0.745;
  k.add(curb, [0, 0, z - 0.075], cream);
  if (!outside) continue;
  // Set both end posts in from the ends of the stone. Return the rail
  // to its jamb at this height, allowing for the deeper right oak foot.
  const inset = 0.075;
  const rail = (x: number) => 1.03 + (x / length) * rise;
  k.bar([inset, rail(inset), z], [s > 0 ? -0.29 : -0.105, rail(inset), s * 0.91], 0.028, iron, 8);
  k.bar([inset, rail(inset), z], [length - inset, rail(length - inset), z], 0.028, iron, 8);
  for (const x of [inset, length / 2, length - inset]) {
   const top = rail(x);
   const base = Math.min((x / length) * rise + step + 0.04, rise + ((length - x) / run) * 0.04);
   k.post([x, (top + base) / 2, z], 0.024, 0.024, top - base, iron, 8);
   k.post([x, base, z], 0.053, 0.053, 0.076, iron, 8);
  }
 }
}

// The two portals cut the passage at different angles. Use the same
// section for the backing, the dressed stone and the timber soffit.
function towerPoint(t: number, offset: number, y: number) {
 const z = -187.89 - 0.456 * offset + t * (5.584 - 0.118 * offset);
 return [-85.8065 + 0.115 * (z + 182.2935) + offset, y, z] as const;
}

function towerFinish(k: Kit) {
 function piece(
  left: number,
  right: number,
  start: number,
  end: number,
  base: number,
  top: number,
  color: number,
  slope: 'flat' | 'plate' | 'roof' = 'flat'
 ) {
  const box = new BoxGeometry();
  const p = box.attributes.position;
  for (let i = 0; i < p.count; i++) {
   const t = p.getX(i) > 0 ? end : start;
   const d = p.getZ(i) > 0 ? right : left;
   const high = p.getY(i) > 0;
   const y = (high ? top : base) + (slope === 'roof' || (high && slope === 'plate') ? 0.9 * t : 0);
   p.setXYZ(i, ...towerPoint(t, d, y));
  }
  box.computeVertexNormals();
  k.add(box, [0, 0, 0], color);
 }

 // Stagger the joints over the recessed mortar. The last course
 // supports a tapered oak plate under the rising ceiling.
 const tones = [0xcbbda5, 0xd2c5ae, 0xc6b79e, 0xcebea4, 0xd5c8b1];
 for (const side of [-1, 1]) {
  const a = side < 0 ? -0.9 : 0.863,
   b = side < 0 ? -0.863 : 0.9;
  for (let row = 0; row < 9; row++) {
   const y = 29.55 + row * 0.31;
   for (let j = 0; j < 7 + (row % 2); j++) {
    const t = (j - (row % 2) * 0.5) / 7;
    piece(a, b, Math.max(0, t) + 0.001, Math.min(1, t + 1 / 7) - 0.001, y, y + 0.3, tones[(row * 3 + j * 2) % 5]);
   }
  }
  piece(a, b, 0.001, 0.999, 32.34, 32.5, 0x805436, 'plate');
 }
 for (let i = 0; i < 24; i++) {
  piece(
   -0.88,
   0.88,
   i / 24 + 0.0007,
   (i + 1) / 24 - 0.0007,
   32.485,
   32.53,
   [0x996845, 0xa3724e, 0x94613f, 0x9d704e][i % 4],
   'roof'
  );
 }
 for (const t of [0.04, 0.34, 0.64]) piece(-0.87, 0.87, t, t + 0.024, 32.405, 32.49, 0x704329, 'roof');
}

function walk(k: Kit) {
 towerFinish(k);
 const steel = 0x343336,
  wood = 0x473128,
  edge = 0xb6aa93;
 const pebble = new IcosahedronGeometry(1),
  stem = new Vector3(0, 0, 1);
 const leaves = createIndividualLeaves(22, 0.24).deleteAttribute('color'),
  bloom = createIndividualLeaves(10, 0.42).deleteAttribute('color');
 const crown = new IcosahedronGeometry(1, 1);
 const greens = [0x748544, 0x566d32, 0x8a934e, 0x5b743e];
 for (let i = 0; i < ronde.length - 1; i++) {
  const [a, y, b] = ronde[i],
   [u, w, v] = ronde[i + 1];
  const L = Math.hypot(u - a, v - b),
   rise = w - y;
  const bridge = i === 2 || i === 3,
   gallery = i === 4,
   garden = i >= 14 && i < 22;
  const width = gallery ? 1.84 : bridge ? 1.43 : i === 22 ? 1.94 : i > 22 ? 1.49 : 1.65;
  const h = width / 2;
  // Join the two square flight ends. Only this horizontal slab turns.
  if (i === 24) {
   for (const side of [-1, 0, 1]) {
    const landing = new Shape();
    for (const flight of [i - 1, i + 1]) {
     const [x, , z] = ronde[flight],
      [ex, , ez] = ronde[flight + 1];
     const angle = Math.atan2(ex - x, ez - z);
     const inner = flight < i;
     for (const sign of inner ? [-1, 1] : [1, -1]) {
      const d = side * h + sign * (side ? 0.075 : 0.67);
      const px = (inner ? ex : x) + Math.cos(angle) * d,
       pz = (inner ? ez : z) - Math.sin(angle) * d;
      if (inner && sign < 0) landing.moveTo(px, pz);
      else landing.lineTo(px, pz);
     }
    }
    const slab = new ExtrudeGeometry(landing, {depth: 0.27, bevelEnabled: false}).rotateX(Math.PI / 2);
    k.add(slab, [0, y + (side ? 0.04 : 0), 0], side ? cream : 0xc8bca6);
   }
   continue;
  }
  k.at([a, y, b], Math.atan2(b - v, u - a), () => {
   const level = (x: number) => (rise * x) / L;
   const pitch = new Quaternion().setFromAxisAngle(stem, Math.atan2(rise, L));
   function strip(z: number, height: number, depth: number, width: number, tone: number, lap = 0.04) {
    k.add(
     unitBox,
     [L / 2, rise / 2 + height - depth / 2, z],
     tone,
     'solid',
     [Math.hypot(L, rise) + lap, depth, width],
     pitch
    );
   }
   const n = flights[i];
   if (i >= 23) return towerStair(k, L, rise, n, i === 25);
   if (n) {
    for (let j = 0; j < n; j++) {
     const at = ((j + 0.5) * L) / n,
      top = (rise * (rise > 0 ? j + 1 : j)) / n;
     k.box([at, top - 0.19, 0], [L / n + 0.002, 0.38, width], 0xa3937b);
     k.box([at, top - 0.027, 0], [L / n + 0.023, 0.057, width + 0.025], 0xc8bca6);
    }
   } else {
    // The tower walls run slightly west of the walking line at the garden end.
    const shift = i === 22 ? 0.06 : 0;
    strip(shift, -0.012, bridge || gallery ? 0.24 : i < 2 ? 0.65 : 2.45, width + 0.06, bridge ? steel : 0x928471, 0.21);
    const count = Math.ceil(L / (bridge ? 0.48 : gallery ? 1.2 : i === 22 ? 0.65 : 1.35));
    for (let j = 0; j < count; j++) {
     const x = ((j + 0.5) * L) / count;
     k.add(
      unitBox,
      [x, level(x) - 0.033, shift],
      bridge ? 0xc3bbae : gallery ? 0xa79e90 : garden ? 0x92816a : i === 22 ? 0xc8bca6 : 0x99958e,
      'solid',
      [Math.hypot(L, rise) / count - 0.008, 0.068, width],
      pitch
     );
    }
   }
   // Stone apron through the gap in the west wall. The bearing sits
   // below the first panel, leaving the upper surface clear.
   if (i === 1) {
    k.box([L, -0.36, 0], [0.45, 0.59, 1.71], edge);
    k.box([L, -0.49, 0], [0.62, 0.16, 1.85], stone);
    k.box([L, -0.071, 0], [0.22, 0.08, 1.48], steel);
    return;
   }
   if (bridge) {
    for (const s of [-1, 1]) {
     const z = s * h;
     strip(z, 1.08, 0.09, 0.088, steel);
     strip(z, 0.072, 0.078, 0.072, steel);
     const bays = Math.ceil(L / 1.75);
     for (let j = 0; j < bays; j++) {
      const x = (j * L) / bays,
       m = ((j + 1) * L) / bays;
      k.box([x, 0.51, z], [0.076, 1.14, 0.077], steel);
      k.bar([x, 0.1, z - s * 0.034], [(x + m) / 2, 1.02, z - s * 0.034], 0.035, 0x605b56, 4);
      k.bar([m, 0.1, z - s * 0.034], [(x + m) / 2, 1.02, z - s * 0.034], 0.035, 0x605b56, 4);
      for (let f = 1; f < 16; f++) k.box([x + ((m - x) * f) / 16, 0.53, z], [0.038, 1, 0.038], steel);
      if (s === 1 && j % 2 === 0) {
       k.box([x, -0.25, 0.45], [0.17, 0.16, 2.62], steel);
       k.bar([x, -0.25, -0.52], [x, -1.68, 1.38], 0.1, steel, 4);
      }
     }
    }
    return;
   }
   if (gallery) {
    strip(0.73, 0.18, 0.32, 0.35, edge);
    strip(1.12, 2.72, 2.74, 0.5, 0xe1d6bd);
    strip(0.86, 0.42, 0.31, 0.07, 0x938b82);
    strip(-h, 1.09, 0.13, 0.26, cream);
    strip(-h, 0.14, 0.18, 0.21, edge);
    // The lean-to falls away from the wall. Tile courses overlap the fascia.
    const tilt = new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -0.36);
    const roof = (x: number, z: number, y: number, length: number, depth: number, width: number, color: number) =>
     k.add(unitBox, [x, y + 0.13 + z * 0.376, z], color, 'solid', [length, depth, width], tilt);
    roof(L / 2, 0, 2.44, L + 0.35, 0.095, 2.86, wood);
    for (let r = 0; r < 12; r++) {
     const z = -1.29 + r * 0.225;
     roof(L / 2, z, 2.535, L + 0.42, 0.077, 0.257, r % 3 === 1 ? 0x754231 : 0x673e30);
    }
    strip(-1.31, 2.19, 0.17, 0.13, wood);
    strip(0.06, 2.53, 0.15, 0.14, wood);
    k.bar([-0.18, 2.16, -1.43], [L + 0.18, 2.16, -1.43], 0.075, 0x55413a);
    k.bar([0.92, 2.15, -1.43], [0.92, 1.73, -2.61], 0.067, 0x55413a);
    for (let j = 0; j <= 16; j++) {
     const x = (L * j) / 16;
     roof(x, 0, 2.33, 0.105, 0.14, 2.74, wood);
     k.box([x, 2.24, 0.82], [0.14, 1.23, 0.16], wood);
     k.bar([x, 1.78, 0.82], [x, 2.41, 0.06], 0.09, wood, 4);
     k.box([x, 0.55, -h], [0.105, 1.06, 0.13], cream);
     if (j % 4 === 0) k.box([x, 1.32, 0.86], [0.41, 2.69, 0.26], stone);
     if (j === 16) continue;
     for (let q = 0; q < 9; q++) {
      const p = x + (q * L) / 144;
      for (const s of [-1, 1]) {
       const off = (s * L) / 32;
       k.bar([p, 0.13, -h], [p + off, 0.99, -h], 0.008, iron, 4);
      }
     }
    }
    return;
   }
   if (i >= 8 && i <= 13) {
    // Bank on the castle side and a low shoulder under the wire fence.
    strip(1.93, -0.06, 3.2, 2.3, 0x686c3e);
    strip(-1.18, -0.18, 2.92, 0.78, 0x64613a);
   }
   // Overlapping sprays on a dark woody core, with taller seed heads
   // scattered along the sunny edge of the garden.
   if (garden || (i >= 8 && i <= 13 && i !== 11)) {
    for (const side of garden ? [-1, 1] : [1]) {
     if (garden) strip(side * 1.22, -0.02, 1.7, 0.74, 0x706247);
     const random = treeRandom(a, b, side);
     for (let x = 0.12; x < L; x += 0.26 + random() * 0.42) {
      const r = 0.29 + random() * 0.19,
       z = side * (garden ? 1.19 + random() * 0.15 : 1.46 + random() * 0.45);
      const height = r * (side > 0 ? 1.1 + random() : 0.65 + random() * 0.63);
      const y = level(x) + height * 0.36;
      const tone = greens[Math.floor(random() * 4)];
      k.add(crown, [x, y, z], side > 0 ? 0x394927 : 0x53592a, 'leaves', [r, height * 0.73, r * 0.81]);
      k.fine(d => {
       for (let q = 0; q < 5; q++) {
        const angle = q * 2.4 + x,
         dy = random() * 0.68;
        const tip: [number, number, number] = [
         x + r * 0.68 * Math.cos(angle),
         y + height * dy,
         z + r * 0.55 * Math.sin(angle)
        ];
        d.add(pebble, tip, dy > 0.38 ? 0x53622b : 0x3b4b24, 'leaves', [r * 0.51, height * 0.35, r * 0.42]);
        d.add(leaves, tip, dy > 0.4 ? tone : 0x536531, 'leaves', [r * 0.78, height * 0.68, r * 0.65]);
       }
       if (side > 0 || random() < 0.46) return;
       for (let j = 0; j < 5; j++) {
        const u = x + random() * 0.36 - 0.18,
         top = y + height * (1 + random() * 0.7);
        d.bar([x, y, z], [u, top, z + 0.09], 0.006, 0x827044, 3);
        d.add(bloom, [u, top, z + 0.09], random() < 0.28 ? 0xe0c58d : 0xab784a, 'leaves', [0.09, 0.074, 0.085]);
       }
      });
     }
    }
   }
   if (i === 11) {
    // The fenced stair peels away to the north beside the open gate.
    k.at([0.09, 0, -0.6], Math.PI / 2, () => {
     for (let j = 0; j < 12; j++) {
      const x = 0.15 + j * 0.29,
       y = -j * 0.16;
      k.box([x, y - 0.26, 0], [0.302, 0.5, 1.12], edge);
      if (j % 3 === 0) k.post([x, y + 0.43, -0.52], 0.026, 0.026, 1.16, iron);
     }
     k.bar([0.15, 1, -0.52], [3.38, -0.76, -0.52], 0.03, iron);
    });
   }
   if (i === 11 || i === 22) return;
   const posts = Math.ceil(L / 1.65);
   // Close the inside wedge of each bend with a stone landing.
   if (!n && i > 6 && i < 22) k.post([0, -0.35, 0], h, h, 0.39, edge, 16);
   for (const s of [-1, 1]) {
    const z = s * h;
    if (n) {
     // Cover the exposed tread ends with a continuous stone stringer.
     strip(z, 0.11, 0.46, 0.14, edge, 0);
     strip(z, 0.16, 0.055, 0.155, cream, 0);
    } else strip(z, 0.105, 0.31, 0.135, edge);
    if (s > 0 && !n && i !== 5) continue;
    const fence = i === 0 || garden || (i >= 8 && !n);
    for (let j = 0; j <= posts; j++) {
     const x = (j * L) / posts;
     k.post([x, level(x) + 0.52, z], 0.024, 0.024, 1.04, iron, 6);
     if (j === posts) continue;
     const next = x + L / posts;
     k.bar([x, level(x) + 1.03, z], [next, level(next) + 1.03, z], 0.028, iron, 6);
     if (fence) {
      for (let q = 1; q <= 5; q++) {
       const t = 0.105 + q * 0.15;
       k.bar([x, level(x) + t, z], [next, level(next) + t, z], 0.008, 0x344a38, 4);
      }
      for (let q = 1; q < 10; q++) {
       const p = x + ((next - x) * q) / 10;
       k.box([p, level(p) + 0.49, z], [0.012, 0.82, 0.012], 0x344a38);
      }
     }
    }
   }
   if (!garden) return;
   // Rounded stones laid in offset rows. Leave the short stair runs bare.
   if (!n)
    k.fine(d => {
     const rows = Math.ceil(L / 0.174);
     for (let j = 0; j < rows; j++)
      for (let q = 0; q < 8; q++) {
       const x = ((j + 0.5) * L) / rows,
        z = (q - 3.5) * 0.184 + 0.045 * (j % 2);
       d.add(
        pebble,
        [x, level(x) - 0.017, z],
        [0xb5a485, 0x998a78, 0xaaa392, 0xc7b699, 0x9b9489][Math.floor(d.random() * 5)],
        'solid',
        [0.105, 0.043 + d.random() * 0.02, 0.119]
       );
      }
    });
  });
 }
 // Shape the returns to the two oblique façades. Keep the end faces
 // inside the surveyed shell, including the kink at the north gate.
 for (const tower of [true, false]) {
  const half = 0.92;
  for (const side of [-1, 0, 1]) {
   const lining = new BoxGeometry(1, 1, 1, 1, 1, tower || side ? 1 : 12);
   const p = lining.attributes.position;
   for (let j = 0; j < p.count; j++) {
    const end = p.getX(j) > 0;
    const offset = side ? side * half + 0.06 * p.getZ(j) : 2 * half * p.getZ(j);
    const z = -241.82 + offset;
    const x = end ? -120.41 + 0.585 * Math.max(0, z + 241.877) : -121.35 + 0.585 * Math.max(0, z + 241.59);
    const top = tower ? (end ? 33.45 : 32.55) : 40.5;
    const y = side && p.getY(j) < 0 ? (tower ? 29.3 : 37.7) : top + 0.06 * p.getY(j);
    if (tower) p.setXYZ(j, ...towerPoint(Number(end), offset, y));
    else p.setXYZ(j, x, y, z);
   }
   lining.computeVertexNormals();
   k.add(lining, [0, 0, 0], side ? 0xa3957b : 0x978b76);
  }
 }
 // The oak surround follows the terrace wall, independently of the stair axis.
 // Seat the posts in the reveal and step their feet over the thicker plinth.
 k.at([-85.8065, 33.58, -182.2935], Math.atan(0.614), () => {
  const oak = 0x704329,
   shade = 0x452719,
   worn = 0x90603c;
  k.box([0, 0.19, -0.06], [2.56, 0.38, 0.32], oak);
  k.box([0, 0.391, 0.015], [2.61, 0.035, 0.21], worn);
  k.box([0, -0.081, -0.098], [1.85, 0.17, 0.31], shade);
  k.box([0, 0.034, 0.105], [2.43, 0.045, 0.032], shade);
  for (const s of [-1, 1]) {
   const x = s * 1.065;
   k.box([x, -1.25, -0.07], [0.31, 2.5, 0.3], oak);
   k.box([s * 0.932, -1.22, 0.077], [0.046, 2.44, 0.045], worn);
   // Project the lower shoes only as far as the stepped stone base.
   const foot = 0.36 + s * 0.105;
   k.box([x, -1.62, foot / 2], [0.323, 1.6, foot], oak);
   k.box([x, -0.835, foot / 2], [0.34, 0.075, foot + 0.025], shade);
   k.box([x, -0.063, -0.025], [0.36, 0.124, 0.265], shade);
   k.box([x, -0.142, 0.064], [0.33, 0.036, 0.065], worn);
   // Forged straps bridge the joint, with paired pegs in the lintel.
   k.box([x, 0.005, 0.113], [0.078, 0.48, 0.025], steel);
   for (const y of [-0.185, 0.076, 0.195]) k.add(pebble, [x, y, 0.131], iron, 'solid', [0.028, 0.028, 0.018]);
   for (const y of [0.12, 0.266]) k.add(pebble, [s * 0.93, y, 0.105], shade, 'solid', [0.029, 0.029, 0.013]);
  }
 });
 // Open iron leaf folded against the return, pivoting at the masonry.
 k.at([-120.88, 38.12, -241.04], 0, () => {
  for (let j = 0; j < 12; j++) k.box([j * 0.14, 1.1, 0], [0.032, 2.15, 0.032], steel);
  for (const h of [0.22, 1.92]) {
   k.box([0.77, h, 0], [1.6, 0.052, 0.052], steel);
   k.box([0, h, 0.08], [0.08, 0.11, 0.2], iron);
  }
  for (let j = 0; j < 24; j++) k.box([-0.63, 0.077, j * 0.066 - 1.54], [0.14, 0.018, 0.038], iron);
 });
}
