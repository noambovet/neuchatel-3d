import {BoxGeometry, PlaneGeometry, Shape, ShapeGeometry, ExtrudeGeometry} from 'three';
import {front as run} from './shared/craft';
import {glass, iron, type Kit, type XY} from './shared/kit';
import {sheetPlace, type Row, type Sheet} from './shared/sheet';

// South front and balcony recess on swissBUILDINGS3D walls. Openings measured
// from the author's private photographs; dormers, balconies and colours are
// estimates. See docs/places/coquillon4.md.
const green = 0x1f3b38,
 slab = 0x4c3a36;
const brown = 0x5a4034;
const front = {left: [89.85, -119.35] as [number, number], right: [97.79, -120.68] as [number, number]};
const upper: Row[] = [
 {y: 14.25, w: 1.05, h: 1.8, leaf: 0.56},
 {y: 17.3, w: 1.05, h: 1.86, leaf: 0.56}
];
const plane = new PlaneGeometry();

function arch(width: number, height: number, rise: number) {
 const shape = new Shape();
 shape.moveTo(-width / 2, 0);
 shape.lineTo(width / 2, 0);
 shape.lineTo(width / 2, height - rise);
 shape.quadraticCurveTo(0, height + rise, -width / 2, height - rise);
 shape.closePath();
 return shape;
}
const hood = new ExtrudeGeometry(arch(1.1, 1.56, 0.36), {depth: 1, bevelEnabled: false, curveSegments: 6}),
 pane = new ShapeGeometry(arch(0.75, 0.95, 0.22), 6);

function dormer(k: Kit, x: number) {
 // The roof meets the front between 19.13 and 19.26 m.
 k.add(hood, [x, 19.1, -0.2], brown);
 k.add(pane, [x, 19.28, 0.81], glass, 'glass');
}

export const sheet: Sheet = {
 survey: '4CF6D967',
 target: [93.8, 13, -120],
 colours: {wall: 0xa99068, stone: 0xb0966a, shutter: 0x9a6a50, roof: brown, frame: 0xe8e4da, foot: 0xaea691},
 walls: [
  {
   ...front,
   wall: [5.6, 12.6],
   ground: [5.6, 9.42],
   foot: [5.6, 6.3],
   bays: [1.38, 2.62, 3.9, 6.27],
   rows: [{y: 11.12, w: 0.9, h: 1.7, leaf: 0}]
  },
  {
   ...front,
   wall: [12.6, 18.9],
   bays: [1.29, 3.79, 6.25],
   rows: upper
  },
  {left: [97.79, -120.68], right: [97.56, -122.11], wall: [5.6, 19]},
  {
   left: [97.56, -122.11],
   right: [99.71, -122.61],
   wall: [5.6, 19],
   bays: [0.55],
   rows: [
    {y: 10.85, w: 0.65, h: 2, leaf: 0},
    {y: 13.7, w: 0.65, h: 2, leaf: 0, french: {bays: [0], from: 12.585}},
    {y: 16.75, w: 0.65, h: 2, leaf: 0, french: {bays: [0], from: 15.685}}
   ]
  }
 ],
 extra(k, wall, near) {
  if (wall) return;
  // The shaft is narrower than the survey check's inward probe. Follow its
  // west face, then finish each course against the matching edge of No. 2.
  const angle = Math.atan2(1.33, 7.94),
   c = Math.cos(angle),
   s = Math.sin(angle);
  function local(x: number, z: number): XY {
   const dx = x - front.left[0],
    dz = z - front.left[1];
   return [dx * c - dz * s, dx * s + dz * c];
  }
  run(k, local(100.4, -120.6), local(99.71, -122.61), length => {
   for (const [low, high, colour] of [
    [5.6, 9.92, 0x67676b],
    [9.92, 19.8, 0x999497]
   ])
    k.box([length / 2, (low + high) / 2, 0.015], [length, high - low, 0.09], colour);
  });
  run(k, local(106.69, -121.85), local(100.9, -120.7), () => {
   for (const [low, high, end, out, colour] of [
    [5.6, 9.92, -0.05, 0.05, 0x67676b],
    [9.92, 10.08, -0.09, 0.02, 0x999497],
    [10.08, 12.62, -0.05, 0.02, 0x999497],
    [12.62, 12.78, -0.09, 0.02, 0x999497],
    [12.78, 19.8, -0.05, 0.02, 0x999497]
   ])
    k.add(plane, [(end - 0.56) / 2, (low + high) / 2, out], colour, 'solid', [end + 0.56, high - low, 1]);
  });
  // The soffit continues across the full depth of the balcony recess.
  k.box([5.3, 18.9, 0.37], [10.6, 0.3, 0.94], 0xb9ac90);
  k.box([9.325, 18.9, -0.85], [2.55, 0.3, 1.5], 0xb9ac90);
  // Close the increasing gap under the sloping roof edge.
  const gutter = new BoxGeometry(10.6, 0.08, 0.06),
   rim = gutter.getAttribute('position');
  for (let i = 0; i < rim.count; i++) if (rim.getY(i) > 0) rim.setY(i, 0.04 + 0.02 * (rim.getX(i) + 5.3));
  gutter.computeVertexNormals();
  k.add(gutter, [5.3, 19.01, 0.82], 0x5e4a3c);
  for (const x of [2.2, 4.75, 7.25]) {
   dormer(k, x);
   near(d => {
    d.box([x, 19.21, 0.79], [1.16, 0.11, 0.12], brown);
    d.box([x, 19.75, 0.82], [0.05, 0.94, 0.025], 0xe8e4da);
    d.add(plane, [x, 19.95, 0.825], 0xe8e4da, 'solid', [0.75, 0.04, 1]);
   });
  }
  near(d => {
   d.box([0.06, 12.2, 0.25], [0.1, 13.2, 0.12], 0xb5a98c);
   for (const y of [7, 12, 17.8]) d.box([0.06, y, 0.11], [0.07, 0.06, 0.2], 0xb5a98c);
  });
  // The corner at (100.90, −120.70) is 3.11 m east and 0.02 m north of the bend.
  const bend = Math.hypot(7.94, 1.33),
   [corner, rise] = local(100.9, -120.7),
   span = corner - bend,
   mitre = Math.atan2(1.15, 5.79) - angle;
  k.box([bend / 2, 9.5, 0.15], [bend, 0.24, 0.28], 0xc9c3b2);
  const cornice = new BoxGeometry(),
   p = cornice.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
   const end = p.getX(i) > 0,
    out = p.getZ(i) > 0 ? 0.29 : 0.01;
   // Mitre the end against the grey render, 5 cm out from the survey.
   const offset = Math.max(out, 0.05),
    inset = out < 0.05 ? 0.05 : 0;
   p.setXYZ(
    i,
    end ? span + Math.sin(mitre) * offset - Math.cos(mitre) * inset : 0,
    0.24 * p.getY(i),
    end ? rise + Math.cos(mitre) * offset + Math.sin(mitre) * inset : out
   );
  }
  cornice.computeVertexNormals();
  k.add(cornice, [bend, 9.5, 0], 0xc9c3b2);
  k.box([9.275, 8.94, -0.3], [2.45, 0.88, 0.6], 0x9a8a74);
  k.box([9.275, 7.05, -1.11], [2.45, 2.9, 1.02], 0x8a7c68);
  k.add(plane, [9.4, 7.15, -0.59], 0x2f3d3b, 'glass', [1.1, 1.9, 1]);
  // One stone surround for the three left windows, and the green boards.
  k.box([2.61, 11.2, 0.1], [3.92, 2.2, 0.12], 0xb99b63);
  for (const x of [1.38, 2.62, 3.9, 6.27]) k.box([x, 10.41, 0.25], [1, 0.28, 0.12], green);
  // Plain surrounds without transoms. Keep the door division at every distance.
  for (const x of [1.31, 2.7, 4.08]) {
   k.box([x, 7.34, 0.15], [1.1, 2.02, 0.28], 0xb0966a);
   k.add(plane, [x, 7.34, 0.3], 0x8b9290, 'solid', [0.94, 1.86, 1]);
  }
  k.box([6.29, 7.325, 0.16], [1, 2.05, 0.26], 0xb0966a);
  k.add(plane, [6.29, 7.325, 0.3], 0x4a4a44, 'solid', [0.84, 1.89, 1]);
  k.box([6.3, 7.325, 0.31], [0.05, 1.89, 0.04], iron);
  for (const [a, b] of [
   [0, 0.76],
   [1.86, 2.15],
   [3.25, 3.53],
   [4.63, 5.79],
   [6.79, 8.05]
  ])
   k.add(plane, [(a + b) / 2, 7.925, 0.07], 0xcdbf9f, 'solid', [b - a, 0.85, 1]);
  // Two balconies in the recess, their fronts in line with the wall.
  for (const [y, top, rail] of [
   [12.4, 13.5, iron],
   [15.5, 16.45, 0x7d8480]
  ]) {
   k.box([9.175, y, -0.81], [2.25, 0.37, 1.62], slab);
   k.box([9.175, top - 0.03, -0.05], [2.25, 0.06, 0.06], rail);
   const foot = y + 0.185,
    h = top - foot;
   for (const post of [8.09, 10.26]) k.box([post, foot + h / 2, -0.05], [0.04, h, 0.04], rail);
   near(d => {
    for (let s = 8.15; s < 10.23; s += 0.16) d.box([s, foot + h / 2, -0.05], [0.025, h, 0.025], rail);
   });
  }
  // Signboard panel over the cornice.
  k.at([8.04, 10.05, 0], -Math.atan2(rise, span), () => {
   k.box([0.99, 0, 0.05], [1.98, 0.9, 0.08], green);
  });
 }
};

export const place = sheetPlace(sheet);
