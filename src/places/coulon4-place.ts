import {Euler, PlaneGeometry, Quaternion, Shape, ShapeGeometry} from 'three';
import {glass} from './shared/kit';
import type {Sheet, Wall} from './shared/sheet';
import {balcony, closeShutters, colours, dormer, terraced, windows} from './coulon8-place';

const stone = colours.stone,
 // The stone jambs drawn in `extra` leave 75 cm of this glass.
 win = {w: 0.89, leaf: 0.52, bars: 1},
 upper = [
  {...win, y: 11.24, h: 1.92},
  {...win, y: 14.53, h: 1.82},
  {...win, y: 17.87, h: 1.7}
 ],
 base: Pick<Wall, 'wall' | 'foot' | 'bands' | 'eaves'> = {
  // Under the raised gutter, and below the surveyed roof (19.88 or more).
  wall: [4.35, 19.81],
  foot: [4.35, 6.25],
  bands: [9.5],
  eaves: {y: 19.75, out: 0.6, brackets: 0.6}
 };
export const sheet: Sheet = {
 survey: 'F3887BD3',
 target: [718.72, 13, -353.32],
 colours: {...colours, shutter: 0xa24a48, roof: 0x7a3c3c, foot: 0xe0dcd0},
 walls: [
  {
   ...base,
   left: [721.07, -349.75],
   right: [717.959, -354.466],
   bays: [1.3, 4.35],
   rows: [
    {...win, y: 7.94, h: 1.82},
    {...upper[0], french: {bays: [1], from: 9.85}},
    {...upper[1], french: {bays: [1], from: 12.75}},
    upper[2]
   ],
   shut: [[0, 3]]
  },
  {
   ...base,
   left: [717.959, -354.466],
   right: [716.36, -356.89],
   bays: [1.6],
   rows: upper,
   shut: [[0, 2]],
   shops: [{at: 1.35, w: 1.2, from: 4.75, to: 9.1, panes: 1, frame: stone}]
  }
 ],
 extra(k, n, near) {
  if (n) return;
  const plane = new PlaneGeometry();
  for (const [y, head] of [
   [9.5, 8.99],
   [12.65, 12.34]
  ])
   balcony(k, near, 3.15, 5.55, y, head, [3.45, 5.25], 0xd8d4c8);
  k.add(plane, [4.35, 9.675, 0.225], glass, 'glass', [win.w, 0.35, 1]);
  k.box([7, 6.325, 0.29], [0.9, 3.15, 0.04], 0x493329);
  // The lattice band, and a return closing the step up from No. 6's eaves.
  k.box([4.275, 19.25, 0.025], [8.55, 0.3, 0.05], stone);
  k.box([0.06, 19.7, 0.3], [0.16, 0.24, 0.6], stone);
  closeShutters(near, sheet);
  near(d => {
   for (const {x, y, h, shut} of windows(sheet)) {
    for (const s of [-1, 1]) {
     d.box([x + s * 0.435, y, 0.25], [0.12, h, 0.04], stone);
     if (!shut) d.box([x + s * 0.345, y, 0.25], [0.06, h, 0.03], colours.frame);
    }
    d.box([x, y + h / 2 + 0.1, 0.21], [1.05, 0.2, 0.14], stone);
   }
   // The same jambs beside the foot of the French window.
   for (const s of [-1, 1]) d.box([4.35 + s * 0.435, 9.675, 0.25], [0.12, 0.35, 0.04], stone);
  });
  for (const x of [1.3, 4.35, 7.25]) {
   dormer(k, near, x, true);
   k.box([x, 16.05, 0.14], [1.8, 0.2, 0.28], stone);
   // Only the sides of the middle apron and cornice clear the French window.
   if (x !== 4.35) {
    k.add(plane, [x, 13.475, 0.13], stone, 'solid', [1.35, 0.75, 1]);
    k.box([x, 13, 0.14], [1.7, 0.2, 0.28], stone);
    k.add(plane, [x, 12.55, 0.13], stone, 'solid', [1.35, 0.7, 1]);
   } else
    for (const s of [-1, 1]) {
     k.add(plane, [x + s * 0.59, 13.475, 0.18], stone, 'solid', [0.17, 0.75, 1]);
     k.box([x + s * 0.69, 13, 0.14], [0.32, 0.2, 0.28], stone);
    }
   near(d => {
    for (const s of [-1, 1]) {
     d.box([x + s * 0.56, 17.175, 0.24], [0.14, 0.35, 0.2], stone);
     if (x === 4.35) d.box([x + s * 0.62, 12.825, 0.13], [0.16, 0.15, 0.22], stone);
     else d.box([x + s * 0.61, 12.75, 0.16], [0.14, 0.3, 0.24], stone);
    }
    if (x === 7.25) return;
    for (let i = -3; i <= 3; i++) {
     d.box([x + i * 0.19, 6.8, 0.19], [0.11, 0.14, 0.19], stone);
     const wedge = new Shape();
     wedge.moveTo((i - 0.46) * 0.14, 0);
     wedge.lineTo((i + 0.46) * 0.14, 0);
     wedge.lineTo((i + 0.46) * 0.2, 0.4);
     wedge.lineTo((i - 0.46) * 0.2, 0.4);
     d.add(new ShapeGeometry(wedge), [x, 9.1, 0.16], stone);
    }
   });
  }
  near(d => {
   d.add(plane, [1.3, 5.65, 0.14], glass, 'glass', [0.75, 0.35, 1]);
   for (let i = 1; i < 10; i++) d.box([i * 0.85, 5.3, 0.125], [0.018, 1.9, 0.01], 0xbab6aa);
   const diamond = new Quaternion().setFromEuler(new Euler(0, 0, Math.PI / 4));
   for (const y of [19.175, 19.325])
    for (let i = 0; i < 47; i++) d.add(plane, [0.12 + i * 0.18, y, 0.06], 0x985e34, 'solid', [0.07, 0.07, 1], diamond);
  });
 }
};
export const place = terraced(sheet, 3.15, 5.55, 0, true);
