import {ExtrudeGeometry, PlaneGeometry, Shape, ShapeGeometry} from 'three';
import {glass, iron} from './shared/kit';
import {sheetPlace, type Sheet} from './shared/sheet';

// The western part of the lake front. The part that steps forward is hidden in
// the photograph and stays generic. Positions and heights are read off a
// rectified photograph; colours and projections are estimates.
// See docs/places/promenadenoire1.md.
const length = Math.hypot(13.6, 6.17),
 // The roof edge projects 0.563–0.625 m. The back of the stone face bears on the slope.
 roofFront = 0.7,
 white = 0xf2eddc,
 mansard = 0x5f5e5c,
 bays = [2.85, 6.25, 9.65, 12.95],
 centres = [2.85, 6.3, 9.7, 13.1],
 plane = new PlaneGeometry(),
 curve = 'curve' as const;

function roundHead(r: number) {
 const shape = new Shape();
 shape.moveTo(-r, -0.15 - r);
 shape.lineTo(r, -0.15 - r);
 shape.absarc(0, 0, r, 0, Math.PI, false);
 shape.closePath();
 return shape;
}
const body = new ExtrudeGeometry(roundHead(0.37), {depth: 1.2, bevelEnabled: false, curveSegments: 5}),
 surround = new ShapeGeometry(roundHead(0.37), 5),
 pane = new ShapeGeometry(roundHead(0.25), 5);

export const sheet: Sheet = {
 survey: '9EFA5122',
 target: [-70.38, 13.0, 39.28],
 colours: {wall: 0xeadcb8, stone: 0xcaa66e, shutter: 0xd2dade, roof: 0x55565a, frame: 0x4a4032, foot: 0xa9a090},
 walls: [
  {
   left: [-77.18, 36.19],
   right: [-63.58, 42.36],
   wall: [3.98, 19.1],
   foot: [3.98, 6.5],
   bands: [9.95, 14.05, 17.83],
   eaves: {y: 18.5, out: roofFront, brackets: 1.75},
   bays,
   rows: [
    {y: 8.0, w: 1.3, h: 2.2, rise: 0.4, leaf: 0},
    // French windows, down to the balcony.
    {y: 11.9, w: 1.15, h: 2.9, leaf: 0.62},
    {y: 15.7, w: 1.15, h: 2.6, rise: 0.2, leaf: 0}
   ],
   shut: [[0, 1]],
   dormers: {
    y: 19.65,
    w: 1.35,
    h: 1.85,
    out: roofFront - 0.16,
    depth: 1.14,
    list: centres.map(at => ({at, head: curve}))
   }
  }
 ],
 extra(k, _, near) {
  const {stone, shutter, roof} = sheet.colours;
  k.box([0.3, 12.1, 0.09], [0.6, 11.2, 0.16], stone);
  for (const [i, x] of bays.entries())
   for (const side of i === 0 || i === 3 ? [-1] : [-1, 1]) {
    const at = x + (side * (1.15 + 0.62 + 0.1)) / 2;
    k.add(plane, [at, 15.7, 0.275], shutter, 'solid', [0.62, 2.6, 1]);
    near(d => {
     d.box([at, 15.7, 0.23], [0.62, 2.6, 0.08], shutter);
     for (const y of [14.92, 16.48]) d.add(plane, [at, y, 0.29], iron, 'solid', [0.496, 0.04, 1]);
    });
   }
  // The foot of the mansard, from the eaves to the surveyed roof edge.
  k.box([length / 2, 18.9, 0.32], [length, 0.4, 0.64], mansard);
  near(d => {
   for (const x of centres) {
    d.add(body, [x, 23.05, -2.56], roof);
    d.add(surround, [x, 23.05, -1.35], 0x5a5048);
    d.add(pane, [x, 23.05, -1.34], glass, 'glass');
   }
  });
  // Four tall chimney shafts between the dormers, with stone caps.
  const z = roofFront - 0.35;
  k.box([11.6, 20.4, z], [1.15, 2.6, 0.7], white);
  for (const [x, w, from] of [
   [0.45, 0.72, 19.1],
   [4.6, 0.75, 19.1],
   [8, 0.78, 19.1],
   [11.38, 0.72, 21.7]
  ]) {
   k.box([x, (from + 21.9) / 2, z], [w, 21.9 - from, 0.7], white);
   k.box([x, 22.175, z], [w + 0.06, 0.55, 0.76], stone);
   k.box([x, 22.525, z], [w + 0.25, 0.15, 0.95], stone);
  }
  near(d => {
   d.box([8, 22.95, z], [0.45, 0.7, 0.45], 0x7f8a80);
   d.box([11.38, 22.85, z], [0.2, 0.5, 0.2], 0x7f8a80);
  });
  // Two balconies, each a slab and its iron hand rail.
  const from = 4.2,
   to = 13.75;
  for (const [bottom, top] of [
   [10.1, 10.4],
   [13.9, 14.25]
  ]) {
   const rail = top + 0.82;
   k.box([(from + to) / 2, (bottom + top) / 2, 0.2], [to - from, top - bottom, 0.4], stone);
   k.box([(from + to) / 2, rail, 0.37], [to - from, 0.06, 0.06], iron);
   near(d => {
    for (const x of [from + 0.03, to - 0.03]) d.box([x, rail, 0.2], [0.06, 0.06, 0.4], iron);
    const n = Math.round((to - from) / 0.16);
    for (let i = 0; i <= n; i++)
     d.box([from + 0.03 + (i / n) * (to - from - 0.06), (top + rail) / 2, 0.37], [0.025, rail - top, 0.025], iron);
   });
  }
  near(d => {
   for (const [left, right] of [
    [4.5, 7.75],
    [8, 11.2]
   ]) {
    const x = (left + right) / 2;
    d.box([x, 17.62, 0.165], [right - left, 0.2, 0.33], 0x4a4a48);
    d.box([x, 17.45, 0.165], [right - left, 0.14, 0.33], 0xc9cccb);
   }
  });
 }
};

// The sheet locates the foot on the roof. Extend the dormer by the thickness
// of its stone face so the glass clears the overhang without moving the back.
export const place = sheetPlace({
 ...sheet,
 walls: sheet.walls.map(w => ({...w, dormers: w.dormers && {...w.dormers, out: roofFront, depth: 1.3}}))
});
