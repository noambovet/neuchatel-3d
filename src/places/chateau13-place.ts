import {CircleGeometry, PlaneGeometry, RingGeometry, Shape, ShapeGeometry} from 'three';
import {glass, iron, type Kit, type P} from './shared/kit';
import {sheetPlace, type Sheet} from './shared/sheet';

// North front. Wall ends from swissBUILDINGS3D, the rest read from photographs
// and estimated. The door bay is a wall of its own. See docs/places/chateau13.md.
const upper = {y: 27.95, w: 1.15, h: 1.9, leaf: 0.52, bars: 2};
const eaves = {y: 29.85, out: 0.45};
const red = 0x6e2a16,
 reveal = 0xb39560,
 dark = 0x2b2725,
 pale = 0xb4ae9e,
 joint = 0x55534c,
 brown = 0x4a3630,
 course = 0xc4bba6,
 lead = 0x3a3230;

export const sheet: Sheet = {
 survey: '9617CAAB',
 target: [-105.4, 26.3, -133.3],
 colours: {wall: 0xae9570, stone: 0xc09f66, shutter: 0x8c897c, roof: 0x4a3a34, frame: 0xd8d2c2, foot: 0x8f866d},
 walls: [
  {
   left: [-100.04, -136.63],
   right: [-104.4, -133.89],
   wall: [21.6, 30.0],
   foot: [21.6, 23.4],
   eaves,
   bays: [1.4, 3.9],
   rows: [{y: 24.55, w: 1.15, h: 2.0, leaf: 0.52, bars: 2}, upper],
   shut: [
    [0, 0],
    [0, 1],
    [1, 1]
   ]
  },
  {
   left: [-104.4, -133.89],
   right: [-106.35, -132.67],
   wall: [21.6, 30.0],
   foot: [21.6, 23.0],
   eaves,
   bays: [1.15],
   rows: [upper]
  },
  {
   left: [-106.35, -132.67],
   right: [-110.77, -129.89],
   wall: [21.6, 30.0],
   foot: [21.6, 23.9],
   eaves,
   bays: [1.15, 3.45],
   // The lower windows have upright iron bars and no white glazing bars.
   rows: [{y: 24.85, w: 1.15, h: 1.5, leaf: 0.52, bars: 0}, upper],
   shut: [
    [0, 1],
    [1, 1]
   ]
  }
 ],
 // x is the distance from the left end of each wall.
 extra(k, wall, near) {
  const {stone, frame} = sheet.colours;
  const {left, right, bays = [], rows = [], shut = []} = sheet.walls[wall];
  const length = Math.hypot(right[0] - left[0], right[1] - left[1]);
  // The band under the upper windows, which stand on it.
  k.box([length / 2, 26.75, 0.1], [length + 0.18, 0.25, 0.32], stone);
  // Closed shutters: one face over both leaves, then a hairline joint. The
  // upper ones are paler than those below.
  for (const [b, r] of shut) {
   const {y, w, h} = rows[r],
    x = bays[b],
    colour = r ? pale : sheet.colours.shutter;
   if (r) flat(k, [x, y, 0.262], w, h, colour);
   near(d => {
    if (!r) flat(d, [x, y, 0.262], w, h, colour);
    flat(d, [x, y, 0.266], 0.015, h, joint);
    for (const s of [-1, 1]) {
     for (const dy of [-0.3, 0.3]) flat(d, [x + s * 0.34, y + dy * h, 0.266], 0.46, 0.03, joint);
     for (const [u, v] of [
      [-0.035, 0],
      [0.035, 0],
      [0, 0.055]
     ])
      d.add(leafCut, [x + s * 0.29 + u, y + 0.17 * h + v, 0.266], dark, 'solid', [0.04, 0.04, 1]);
    }
   });
  }
  // The pale stepped course at the pavement, and the downpipes.
  near(d => {
   for (const [from, to, low, top] of courses[wall])
    d.box([(from + to) / 2, (low + top) / 2, 0.08], [to - from, top - low, 0.12], course);
   for (const x of wall === 0 ? [0.1] : wall === 2 ? [5.05] : []) d.box([x, 25.8, 0.25], [0.1, 8.4, 0.12], brown);
  });
  if (wall === 0) {
   // The surveyed roof falls towards the right end under the level cornice.
   k.add(gap, [0, 30.02, 0], sheet.colours.roof);
   // Two long low dormers, a little behind the gutter.
   for (const x of [5, 9]) {
    k.box([x, 30.275, -1.325], [2.8, 1.35, 1.75], lead);
    k.add(plane, [x, 30.55, -0.445], glass, 'glass', [2.5, 0.5, 1]);
    k.box([x, 31, -0.38], [2.96, 0.1, 0.22], dark);
   }
   k.box([2.725, 23.38, 0.09], [5.45, 0.25, 0.16], stone);
   near(d => {
    grille(d, 3.9, 24.55);
    flat(d, [3.775, 23.12, 0.13], 0.75, 0.24, dark);
    for (const x of [3.6, 3.775, 3.95]) d.box([x, 23.12, 0.15], [0.03, 0.24, 0.03], iron);
   });
  } else if (wall === 1) {
   // The open pair over the door is pale too, and louvred.
   for (const s of [-1, 1]) flat(k, [1.15 + s * 0.885, upper.y, 0.282], upper.leaf, upper.h, 0xb9b5a5);
   near(d => {
    for (const s of [-1, 1])
     for (let i = 0; i < 7; i++)
      flat(d, [1.15 + s * 0.885, upper.y - 0.72 + i * 0.24, 0.286], 0.42, 0.04, sheet.colours.shutter);
   });
   // The door: a stone frame, a lit reveal, the leaf to the left, a hood.
   k.box([1.05, 24.375, 0.1], [1.5, 2.75, 0.18], stone);
   flat(k, [1.05, 24.3, 0.195], 1, 2.6, reveal);
   flat(k, [0.85, 24.3, 0.2], 0.6, 2.6, red);
   k.box([1.275, 25.85, 0.18], [2.15, 0.2, 0.36], stone);
   near(d => {
    flat(d, [1.05, 25.67, 0.2], 0.28, 0.14, frame);
    for (const x of [0.4, 1.7]) d.box([x, 23.2, 0.15], [0.24, 0.4, 0.14], 0xbdb8ab);
   });
  } else {
   k.box([2.385, 23.85, 0.09], [5.67, 0.25, 0.16], stone);
   near(d => {
    flat(d, [0.95, 23.52, 0.13], 1, 0.35, dark);
    for (const x of bays) {
     // Covers the white mullion behind the bars.
     d.add(plane, [x, 24.85, 0.258], glass, 'glass', [0.07, 1.5, 1]);
     for (let i = -2; i <= 2; i++) d.box([x + i * 0.22, 24.85, 0.31], [0.035, 1.5, 0.03], iron);
    }
   });
  }
 }
};

const plane = new PlaneGeometry(),
 leafCut = new CircleGeometry(1, 6),
 ring = new RingGeometry(0.95, 1, 14);
const flat = (k: Kit, p: P, w: number, h: number, colour: number) => k.add(plane, p, colour, 'solid', [w, h, 1]);

// Each step of the pale course, as [from, to, foot, top], following the street.
const courses: [from: number, to: number, low: number, top: number][][] = [
 [
  [0, 1.29, 22.13, 22.55],
  [1.29, 2.58, 22.27, 22.7],
  [2.58, 3.87, 22.42, 22.84],
  [3.87, 5.15, 22.56, 22.99]
 ],
 [
  [0, 0.28, 22.72, 23.08],
  [1.82, 2.3, 22.91, 23.29]
 ],
 [
  [0, 1.3, 22.95, 23.33],
  [1.3, 2.61, 23.1, 23.52],
  [2.61, 3.92, 23.24, 23.67],
  [3.92, 5.22, 23.39, 23.82]
 ]
];

// A flat triangle behind the cornice: nothing at the left end of the house,
// 1.1 m deep at its right end, 12.67 m along.
const wedge = new Shape();
wedge.moveTo(0, 0);
wedge.lineTo(12.67, 0);
wedge.lineTo(12.67, 1.11);
const gap = new ShapeGeometry(wedge).rotateX(-Math.PI / 2);

// Crossed diagonals and two nested tall ovals, held by a rim on the frame.
function grille(d: Kit, x: number, y: number) {
 for (const s of [-1, 1]) {
  d.bar([x - 0.575 * s, y - 1, 0.27], [x + 0.575 * s, y + 1, 0.27], 0.014, iron, 3);
  d.bar([x + 0.575 * s, y - 1, 0.27], [x + 0.575 * s, y + 1, 0.27], 0.014, iron, 3);
  d.bar([x - 0.575, y + s, 0.27], [x + 0.575, y + s, 0.27], 0.014, iron, 3);
 }
 d.add(ring, [x, y, 0.272], iron, 'solid', [0.45, 0.99, 1]);
 d.add(ring, [x, y, 0.272], iron, 'solid', [0.25, 0.62, 1]);
}

export const place = sheetPlace(sheet);
