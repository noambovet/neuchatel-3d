import {ExtrudeGeometry, PlaneGeometry, RingGeometry, Shape, ShapeGeometry} from 'three';
import {glass, iron} from './shared/kit';
import {sheetPlace, type Sheet} from './shared/sheet';

// Courtyard wall and eaves from swissBUILDINGS3D. See docs/places/dupeyrou7.md.
const stone = 0xd3af6c,
 trim = 0xc4985a,
 wood = 0xa8592f,
 bays = [2.54, 6.45, 10.48, 18.3, 22.35, 26],
 row = {y: 17.66, w: 1.43, h: 2.36, leaf: 0, bars: 1};
export const sheet: Sheet = {
 survey: 'E7C7516C',
 target: [356.74, 20.5, -414.32],
 colours: {wall: 0xecd9a8, stone, shutter: 0x4a4a46, roof: 0x5f5043, frame: 0xe4ded0, foot: 0xaba28c},
 walls: [
  {
   left: [346.04, -405.55],
   right: [367.43, -423.1],
   wall: [14.66, 25.98],
   ground: [14.66, 19.31],
   foot: [14.66, 15.97],
   eaves: {y: 25.8, out: 0.45},
   corners: [
    {ends: ['left'], from: 15.97, to: 24.51, w: 0.7, step: 0.46, strip: true},
    {ends: ['right'], from: 15.97, to: 24.51, w: 0.47, step: 0.46, strip: true}
   ],
   bays,
   rows: [row]
  }
 ],
 extra(k, _, near) {
  const plane = new PlaneGeometry();
  k.box([13.835, 19.47, 0.13], [27.67, 0.32, 0.26], stone);
  k.box([13.835, 24.76, 0.075], [27.67, 0.5, 0.15], stone);
  for (const x of [0.91, 4.58, 8.44, 12.38, 16.32, 20.1, 23.7, 27.01]) {
   const w = x < 1 || x > 26 ? 0.38 : 0.66;
   k.box([x, 21.815, 0.06], [w, 4.37, 0.12], stone);
   k.add(plane, [x, 24.255, 0.2], 0xc0a069, 'solid', [w + 0.06, 0.51, 1]);
   near(d => {
    d.box([x, 19.73, 0.1], [w + 0.1, 0.2, 0.2], stone);
    d.box([x, 24.255, 0.09], [w + 0.06, 0.51, 0.18], 0xc0a069);
    d.box([x, 24.46, 0.12], [w + 0.16, 0.1, 0.24], stone);
    for (const s of [-1, 1]) d.box([x + s * (w / 2 - 0.08), 24.34, 0.21], [0.14, 0.17, 0.08], stone);
   });
  }
  const head = new Shape();
  head.moveTo(-0.95, 0);
  head.lineTo(0.95, 0);
  head.lineTo(0, 0.55);
  const gable = new ShapeGeometry(head);
  for (const x of [6.48, 14.45, 22.05]) {
   k.add(plane, [x, 22.2, 0.1], trim, 'solid', [1.36, 2.36, 1]);
   k.add(plane, [x, 21.935, 0.12], 0xf3e4bb, 'solid', [0.93, 1.83, 1]);
   k.add(gable, [x, 23.35, 0.22], trim);
   k.add(plane, [x, 20.9, 0.2], trim, 'solid', [1.42, 0.24, 1]);
   near(d => {
    // Keep only the sides. The front triangle is already present at every distance.
    const depth = new ExtrudeGeometry(head, {depth: 0.22, bevelEnabled: false});
    const sides = depth.groups[1];
    depth.setIndex(Array.from({length: sides.count}, (_, i) => sides.start + i));
    d.add(depth, [x, 23.35, 0], trim);
    d.box([x, 20.9, 0.09], [1.42, 0.24, 0.18], trim);
    d.box([x, 23.31, 0.11], [1.9, 0.08, 0.22], trim);
    for (const s of [-1, 1]) {
     d.box([x + s * 0.5725, 22.2, 0.09], [0.215, 2.36, 0.18], trim);
     d.box([x + s * 0.6, 20.6, 0.08], [0.2, 0.36, 0.16], trim);
     d.box([x + s * 0.75, 22.985, 0.08], [0.14, 0.73, 0.16], trim);
    }
   });
  }
  for (const x of bays) {
   k.add(plane, [x, 17.505, 0.18], trim, 'solid', [row.w + 0.4, 3.07, 1]);
   near(d => d.box([x, 17.505, 0.085], [row.w + 0.4, 3.07, 0.17], trim));
   k.add(plane, [x, row.y, 0.2], glass, 'glass', [row.w, row.h, 1]);
  }
  const door = 14.58;
  k.add(plane, [door, 17.19, 0.16], stone, 'solid', [2.92, 4.62, 1]);
  k.add(plane, [door, 16.88, 0.18], wood, 'solid', [1.9, 4, 1]);
  k.add(plane, [door, 18.39, 0.2], 0x292724, 'solid', [1.9, 0.98, 1]);
  for (const x of [door - 0.46, door + 0.46]) k.add(plane, [x, 16.8, 0.2], iron, 'solid', [0.63, 1.6, 1]);
  k.box([door, 19.635, 0.175], [3.2, 0.27, 0.35], stone);
  near(d => {
   for (let i = 0; i < 20; i++) d.add(plane, [13.245 + (2.74 * i) / 19, 20, 0.16], iron, 'solid', [0.09, 0.3, 1]);
   d.box([door, 16.39, 0.19], [0.045, 3.02, 0.04], 0x68351f);
   d.box([door, 17.9, 0.21], [1.9, 0.14, 0.06], wood);
   d.box([door, 18.415, 0.21], [0.1, 0.93, 0.06], wood);
   const ring = new RingGeometry(0.18, 0.2, 8);
   d.box([27.6, 20.83, 0.31], [0.1, 9.74, 0.1], iron);
   for (const s of [-1, 1]) {
    d.box([door + s * 1.4, 19.05, 0.125], [0.2, 0.9, 0.25], stone);
    const x = door + s * 0.5;
    for (const sign of [-1, 1]) d.bar([x - sign * 0.45, 17.97, 0.225], [x + sign * 0.45, 18.88, 0.225], 0.014, iron, 4);
    d.add(ring, [x, 18.425, 0.24], iron);
   }
   // Recess the joints behind the surrounds and the door.
   const courses = [15.97, 16.5, 17, 17.47, 17.93, 18.42, 18.87, 19.31];
   for (const [i, y] of courses.entries()) {
    if (i > 0 && i < courses.length - 1) d.add(plane, [13.835, y, 0.065], 0xb08c50, 'solid', [27.67, 0.03, 1]);
    if (i === 0) continue;
    const h = y - courses[i - 1];
    for (let x = 0.65 + (i % 2) * 0.65; x < 27.2; x += 1.3)
     d.add(plane, [x, y - h / 2, 0.064], 0xb08c50, 'solid', [0.025, h, 1]);
   }
   for (const x of bays) {
    d.add(plane, [x, row.y, 0.22], sheet.colours.frame, 'solid', [0.06, row.h, 1]);
    d.add(plane, [x, row.y, 0.22], sheet.colours.frame, 'solid', [row.w, 0.05, 1]);
    for (let i = -4; i <= 4; i++) d.add(plane, [x + i * 0.15, row.y, 0.29], iron, 'solid', [0.032, row.h, 1]);
    for (const y of [16.94, 18.18]) d.box([x, y, 0.28], [row.w, 0.04, 0.06], iron);
    for (let i = -2; i <= 2; i++) d.box([x + i * 0.37, 19.075, 0.13], [0.36, 0.47, 0.2], trim);
   }
   for (const x of [4.37, 12.62, 16.73, 24.46]) {
    d.post([x, 18.555, 0.29], 0.08, 0.13, 0.39, 0x8f7550, 8);
    d.post([x, 18.815, 0.29], 0.21, 0, 0.13, iron, 8);
    d.box([x, 18.35, 0.17], [0.08, 0.05, 0.34], iron);
   }
  });
 }
};

// The flat surrounds reach the plinth. Skip the standard windows with projecting sills.
export const place = sheetPlace({...sheet, walls: sheet.walls.map(w => ({...w, bays: undefined, rows: undefined}))});
