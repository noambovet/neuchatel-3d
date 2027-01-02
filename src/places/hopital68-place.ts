import {CircleGeometry, PlaneGeometry, RingGeometry, Shape, ShapeGeometry} from 'three';
import {glass, iron, type Kit} from './shared/kit';
import {sheetPlace, type Sheet} from './shared/sheet';

const stone = 0xc9ad7c,
 paint = 0x6d746b;
const upper = {wall: [12.8, 17] as [number, number]};
const corner = {from: 12.9, to: 16.4, w: 0.64, step: 3.5, strip: true};
const windowRow = {y: 14.3, w: 1, h: 1.82, leaf: 0.55, bars: 3};
const lower = {wall: [6.3, 12.8] as [number, number], foot: [6.3, 7.15] as [number, number]};
const porch = {wall: lower.wall, colour: stone};
const rows = [
 {y: 8.38, w: 1.15, h: 1.76, leaf: 0.65, bars: 2},
 {y: 10.25, w: 1.15, h: 1.34, rise: 0.2, leaf: 0.65, bars: 2}
];
const wing = {
 ...lower,
 rows,
 corners: [{ends: ['left', 'right'] as ('left' | 'right')[], from: 7.2, to: 11.5, w: 0.5, step: 4.3, strip: true}]
};
const plane = new PlaneGeometry(),
 round = new CircleGeometry(0.33, 16);

function joinery(d: Kit, n: number, x: number) {
 if (n < 5) {
  const from = n === 2 ? 13 : 13.39;
  for (const s of [-1, 1])
   for (let y = from + 0.08; y < 15.18; y += 0.1)
    d.add(plane, [x + s * 0.825, y, 0.285], 0x596158, 'solid', [0.5, 0.026, 1]);
  return;
 }
 // The two open leaves follow opposite halves of the arched head.
 const leaf = new Shape();
 leaf.moveTo(0, 0);
 leaf.lineTo(0.65, 0);
 leaf.lineTo(0.65, 0.2);
 leaf.quadraticCurveTo(0.325, 0.2, 0, 0);
 const cap = new ShapeGeometry(leaf, 6);
 for (const s of [-1, 1]) {
  d.add(cap, [x + s * 0.625, 10.92, 0.275], paint, 'solid', [s, 1, 1]);
  d.add(plane, [x + s * 0.2875, 10.325, 0.25], sheet.colours.frame, 'solid', [0.045, 1.49, 1]);
 }
 d.add(plane, [x, 11.07, 0.25], sheet.colours.frame, 'solid', [0.06, 0.1, 1]);
}

export const sheet: Sheet = {
 survey: 'C3FFAA06',
 target: [590.5, 12, -437],
 colours: {wall: 0xd8c6b6, stone, shutter: paint, roof: 0x5c5b63, frame: 0xeeeae0, foot: 0xaeaaa2},
 walls: [
  // Keep both short returns of the surveyed upper storey.
  {
   ...upper,
   left: [597.01, -440.95],
   right: [592.73, -438.34],
   bands: [13.17], // Top at the sill, 13.25 m.
   corners: [{ends: ['left'], ...corner}],
   stacks: [
    {at: 4.1, back: 3.5, from: 18.4, to: 20.3},
    {at: 4.8, back: 3.5, from: 18.4, to: 20}
   ],
   bays: [2.56],
   rows: [windowRow]
  },
  {...upper, left: [592.73, -438.34], right: [592.45, -438.81]},
  {
   ...upper,
   left: [592.45, -438.81],
   right: [587.94, -436.08],
   bays: [2.6],
   rows: [{...windowRow, bars: 0, french: {bays: [0], from: 13}}]
  },
  {...upper, left: [587.94, -436.08], right: [588.24, -435.59]},
  {
   ...upper,
   left: [588.24, -435.59],
   right: [583.85, -432.84],
   bands: [13.17],
   corners: [{ends: ['right'], ...corner}],
   bays: [2.46],
   rows: [windowRow]
  },
  // Left pavilion, recess, porch, recess and right pavilion.
  {...wing, left: [599.47, -445.2], right: [595.53, -442.79], bays: [2.31]},
  {...lower, left: [595.53, -442.79], right: [596.484, -441.221]},
  {...lower, left: [596.484, -441.221], right: [592.9, -439.03], bays: [2.31], rows},
  {...porch, left: [592.9, -439.03], right: [591.81, -440.8]},
  {
   ...porch,
   left: [591.81, -440.8],
   right: [586.44, -437.54]
  },
  {...porch, left: [586.44, -437.54], right: [587.55, -435.75]},
  {...lower, left: [587.55, -435.75], right: [583.98, -433.52], bays: [1.83], rows},
  {...lower, left: [583.98, -433.52], right: [583.01, -435.08]},
  {...wing, left: [583.01, -435.08], right: [579.32, -432.78], bays: [2.17]}
 ],
 extra(k, n, near) {
  const {left, right, bays} = sheet.walls[n],
   w = Math.hypot(right[0] - left[0], right[1] - left[1]),
   x = w / 2;
  if (bays) near(d => joinery(d, n, bays[0]));
  if (n === 0) {
   k.box([0.2, 18.05, -3.5], [1, 2.3, 0.6], sheet.colours.wall);
   k.box([0.2, 19.2, -3.5], [1.16, 0.16, 0.76], sheet.colours.roof);
   near(d => {
    // Surveyed front slope rises about 0.53 m per metre back.
    const pane = new PlaneGeometry(0.65, 0.9).rotateX(-Math.atan(1 / 0.53));
    for (const at of [5.6, 7.7, 9.8]) d.add(pane, [at, 18.38, -2], glass, 'glass');
   });
  }
  if (n === 2) {
   // Carry the middle projection across both recessed end bays.
   k.box([x, 16.63, -0.17], [15.65, 0.3, 1.02], stone);
   k.box([x, 16.88, -0.1], [16, 0.16, 1.1], 0xcbbca4);
   near(d => {
    for (let i = -19; i <= 19; i++) d.box([x + i * 0.4, 16.69, 0.44], [0.12, 0.18, 0.36], stone);
   });
  }
  if (n === 0 || n === 4 || n === 7)
   near(d => {
    const at = n === 0 ? 4.07 : n === 4 ? 0.86 : 3.77;
    const [from, to] = n === 7 ? [6.3, 12.8] : [12.8, 16.5];
    d.box([at, (from + to) / 2, 0.25], [0.1, to - from, 0.12], 0xd8cfc4);
    if (n === 7) d.box([at, to, -0.01], [0.1, 0.1, 0.62], 0xd8cfc4);
   });
  if (n < 5) return;
  const entrance = n >= 8 && n <= 10,
   recess = n === 7 || n === 11;
  // Flat bands along the nine short runs. Only the mouldings need depth up close.
  function band(y: number, h: number, out: number) {
   k.add(plane, [x, y, out], stone, 'solid', [w + 0.18, h, 1]);
   near(d => d.box([x, y, out / 2 - 0.01], [w + 0.18, h, out], stone));
  }
  if (entrance) {
   k.add(plane, [x, 6.725, 0.12], 0x5a5c5e, 'solid', [w, 0.85, 1]);
   band(11.64, 0.16, 0.2);
   band(12.15, 0.9, 0.11);
   k.box([x, 12.775, 0.22], [w + 0.88, 0.15, 0.44], stone);
   near(d => {
    d.box([x, 6.725, 0.05], [w + 0.2, 0.85, 0.12], 0x5a5c5e);
    d.box([x, 12.65, 0.17], [w + 0.34, 0.1, 0.34], stone);
    d.box([x, 12, 0.09], [w + 0.18, 0.06, 0.18], stone);
    for (let i = 0; i < 10; i++) {
     const y = 7.2 + i * 0.44;
     d.add(plane, [x, y, 0.035], 0xbda474, 'solid', [w, 0.016, 1]);
     for (let at = i % 2 ? 0.55 : 1.1; at < w; at += 1.1)
      d.add(plane, [at, y + 0.22, 0.035], 0xbda474, 'solid', [0.014, 0.42, 1]);
    }
   });
  } else {
   band(11.55, 0.16, 0.26);
   band(12.3, 0.16, 0.26);
   if (!recess) k.box([x, 12.75, 0.16], [w + 0.64, 0.3, 0.32], stone);
  }
  if (bays) k.add(plane, [bays[0], 9.74, 0.265], 0xede5d5, 'solid', [1.15, 0.32, 1]);
  if (recess) {
   k.box([x, 12.35, 0.125], [w + 0.25, 0.5, 0.25], stone);
   return;
  }
  const y = entrance ? 12.85 : 12.9;
  for (const dy of [0.08, 0.675]) k.add(plane, [x, y + dy, 0.16], stone, 'solid', [w + 0.32, 0.15, 1]);
  near(d => {
   for (const dy of [0.08, 0.675]) d.box([x, y + dy, 0], [w + 0.32, 0.15, 0.3], stone);
   if (entrance) d.box([x, 13.9, 0], [w, 0.04, 0.04], iron);
   const piers = n === 9 ? [0, 1.5, 4.5, w] : [0, w];
   for (const at of piers) {
    if ((at === 0 && [6, 10, 13].includes(n)) || (at === w && n === 8)) continue;
    d.box([at, y + 0.375, 0], [0.5, 0.48, 0.5], stone);
    if (entrance) d.box([at, 13.75, 0], [0.04, 0.3, 0.04], iron);
   }
   const count = Math.round(w / 0.29);
   for (let i = 0; i <= count; i++) {
    const at = (w * i) / count;
    if (piers.every(p => Math.abs(p - at) > 0.25)) {
     d.post([at, y + 0.24, 0], 0.055, 0.1, 0.18, stone, 6);
     d.post([at, y + 0.465, 0], 0.1, 0.045, 0.27, stone, 6);
    }
   }
  });
  if (n !== 9) return;
  k.add(plane, [3.1, 8.25, 0.24], paint, 'solid', [1.47, 2.7, 1]);
  k.add(plane, [3.1, 8.8, 0.27], glass, 'glass', [1.31, 1.2, 1]);
  k.add(plane, [3.1, 7.55, 0.31], paint, 'solid', [1.47, 1.3, 1]);
  k.add(plane, [3.1, 10.3, 0.16], paint, 'solid', [1.6, 1.4, 1]);
  near(d => {
   d.box([3.1, 8.8, 0.29], [0.07, 1.2, 0.06], paint);
   d.box([3.1, 6.6, 0.32], [1.9, 0.6, 0.64], stone);
   for (const at of [0, w]) {
    d.post([at, 13.68, 0], 0.17, 0.1, 0.16, 0xede5d5);
    d.post([at, 13.9, 0], 0.1, 0.25, 0.28, 0xede5d5);
    d.post([at, 14.145, 0], 0.25, 0.17, 0.21, 0xede5d5);
   }
   for (const at of [0.35, 1.7, 4.45, 5.85]) {
    d.box([at, 9.4, 0.08], [0.5, 4.4, 0.12], stone);
    d.box([at, 11.48, 0.15], [0.7, 0.24, 0.2], stone);
    for (const s of [-1, 1]) d.bar([at + s * 0.27, 11.38, 0.17], [at + s * 0.27, 11.38, 0.29], 0.1, stone, 8);
   }
   for (const at of [2.2, 4]) d.box([at, 8.95, 0.12], [0.2, 4.1, 0.2], stone);
   d.box([3.1, 11.08, 0.12], [2, 0.16, 0.2], stone);
   d.box([3.1, 7.55, 0.32], [0.045, 1.3, 0.04], iron);
   d.box([3.1, 9.45, 0.3], [1.47, 0.1, 0.06], paint);
   d.box([3.1, 9.6, 0.37], [0.19, 0.32, 0.24], iron);
   d.add(plane, [3.1, 9.6, 0.5], 0xeee2bc, 'solid', [0.13, 0.23, 1]);
   const ring = new RingGeometry(0.33, 0.435, 16);
   const flap = new CircleGeometry(0.435, 12, Math.PI, Math.PI);
   for (const at of [1, 5.24]) {
    d.add(round, [at, 11.05, 0.05], at === 1 ? iron : 0xede5d5);
    d.add(ring, [at, 11.05, 0.09], 0xd8c099);
    d.add(plane, [at, 10.5175, 0.065], paint, 'solid', [0.87, 0.365, 1]);
    d.add(flap, [at, 10.335, 0.065], paint);
   }
  });
 }
};

export const place = sheetPlace(sheet);
