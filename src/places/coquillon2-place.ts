import {BoxGeometry, PlaneGeometry} from 'three';
import {glass, iron, type Kit} from './shared/kit';
import {sheetPlace, type Row, type Sheet} from './shared/sheet';

// South front and east return on swissBUILDINGS3D walls. Openings measured from
// the author's private photographs; depths, roof dressing and colours are
// estimates. See docs/places/coquillon2.md.
const yellow = 0xc9a763,
 black = 0x1c1d20,
 zinc = 0x3a3b3f,
 ochre = 0xb08c4c;
const south: Row[] = [
 {y: 10.95, w: 1.03, h: 1.45, leaf: 0},
 {y: 13.65, w: 1.03, h: 1.45, leaf: 0},
 {y: 16.1, w: 1.03, h: 1.3, leaf: 0},
 {y: 18.8, w: 1.05, h: 1.12, leaf: 0}
];
const east: Row[] = [
 {y: 10.95, w: 1, h: 1.42, leaf: 0.6},
 {y: 13.7, w: 1, h: 1.5, leaf: 0.6},
 {y: 16.25, w: 1, h: 1.35, leaf: 0.6}
];
const shared = {foot: [5.6, 6.45] as [number, number], bands: [10, 12.7]};

// How far the surveyed roof stands out from each face at height y. `s` runs
// from the south-west corner on the south, from the south-east on the east.
const southRoof = (s: number, y: number) => 0.14482 + 0.024306 * (s - 2.9) - (y - 20.05) * 0.346,
 eastRoof = (s: number, y: number) => 0.07175 + 0.006297 * (s - 2.4) - (y - 20.05) * 0.314;
const plane = new PlaneGeometry();

type Edge = (y: number) => number;
type Slope = (s: number, y: number) => number;

// Keep the exposed edges of each strip. The back sits inside the roof.
function strip(
 k: Kit,
 left: Edge,
 right: Edge,
 low: number,
 high: number,
 roof: Slope,
 colour: number,
 ends: number[] = [0, 1],
 lift = 0.04
) {
 const box = new BoxGeometry(),
  p = box.getAttribute('position');
 // Box faces 0 and 1 close the right and left ends respectively.
 const faces = [4, ...ends];
 if (low === 19.6) faces.push(3);
 if (high === 23.4) faces.push(2);
 const index = Array.from(box.index!.array);
 box.setIndex(faces.flatMap(f => index.slice(6 * f, 6 * f + 6)));
 for (let i = 0; i < p.count; i++) {
  const y = p.getY(i) < 0 ? low : high,
   s = p.getX(i) < 0 ? left(y) : right(y);
  p.setXYZ(i, s, y, roof(s, y) + lift - (p.getZ(i) < 0 ? 0.1 : 0));
 }
 box.computeVertexNormals();
 k.add(box, [0, 0, 0], colour);
}

function mansard(k: Kit, near: (fn: (d: Kit) => void) => void, lane: boolean) {
 const roof = lane ? eastRoof : southRoof,
  along = (a: number, b: number) => (y: number) => a + ((b - a) * (y - 19.7)) / 3.7,
  // The projecting faces meet just outside the surveyed hip.
  left = lane ? along(-0.47, 0.818) : () => -0.6,
  right = lane ? along(9.86, 8.76) : along(9.688, 8.558),
  centres = lane ? [2.4, 5.75] : [2.9],
  width = lane ? 1.95 : 1.85,
  face = lane ? 0.25 : 0.3,
  top = 22.1,
  panel = lane ? 0x4c4e54 : 0x969a98;
 if (lane) {
  strip(k, left, () => 6.9, 19.6, 20.05, roof, 0x36383c);
  strip(k, () => 8.5, right, 19.6, 20.05, roof, 0x36383c);
 } else strip(k, left, right, 19.6, 20.05, roof, 0x36383c);

 let start = left;
 for (const x of centres) {
  strip(k, start, () => x - width / 2, 20.05, top, roof, panel, start === left ? [1] : []);
  start = () => x + width / 2;
  // Fold the foot back to the surveyed slope below the projecting glass.
  const foot = new BoxGeometry(),
   p = foot.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
   const s = x + p.getX(i) * width,
    low = p.getY(i) < 0;
   p.setXYZ(i, s, low ? 20.05 : 20.2, (low ? roof(s, 20.05) : face) - (p.getZ(i) < 0 ? 0.16 : 0));
  }
  foot.computeVertexNormals();
  k.add(foot, [0, 0, 0], ochre);
  k.box([x, 21.15, face - 0.08], [width, 1.9, 0.16], ochre);
  k.box([x, 21.15, face - 0.74], [width, 1.9, 1.16], zinc);
  k.add(plane, [x, 21.055, face + 0.01], glass, 'glass', [width - 0.36, 1.69, 1]);
  k.box([x, top + 0.06, face - 0.55], [width + 0.1, 0.12, 1.16], zinc);
  near(d => d.box([x, 21.055, face + 0.025], [0.06, 1.69, 0.04], 0xe8e6de));
 }
 strip(k, start, right, 20.05, top, roof, panel, [0]);
 strip(k, left, right, top, 22.2, roof, 0x36383c);
 strip(k, left, right, 22.2, 23.4, roof, 0x55595c);
 near(d => {
  for (let s = 0.25; s < 9.8; s += 0.5) {
   if (s < left(top) + 0.02 || s > right(top) - 0.02 || centres.some(x => Math.abs(x - s) < width / 2 + 0.02)) continue;
   strip(
    d,
    () => s - 0.015,
    () => s + 0.015,
    20.05,
    top,
    roof,
    0x596064,
    [],
    0.052
   );
  }
 });
}

function awning(k: Kit, from: number, to: number) {
 const cloth = new BoxGeometry(to - from, 0.05, 1.4);
 const p = cloth.getAttribute('position');
 for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - (p.getZ(i) * 0.5) / 1.4);
 cloth.computeVertexNormals();
 const x = (from + to) / 2;
 k.add(cloth, [x, 8.75, 0.7], 0xd9dad2);
 k.box([x, 9, 0.09], [to - from, 0.12, 0.12], 0x2c2d31);
}

export const sheet: Sheet = {
 survey: 'F693E470',
 target: [106, 13.5, -122],
 colours: {wall: 0x999497, stone: yellow, shutter: 0xb4bebf, roof: 0x70787c, frame: 0xe8e6de, foot: 0xb3ac9c},
 walls: [
  {
   ...shared,
   left: [100.9, -120.7],
   right: [106.69, -121.85],
   wall: [5.6, 19.7],
   bays: [1.64, 4.24],
   rows: south,
   shops: [
    {at: 2.4375, w: 2.975, frame: black, from: 6.15, to: 8.6, panes: 2},
    {at: 4.42, w: 0.95, frame: black, from: 6.15, to: 8.6}
   ]
  },
  {
   ...shared,
   left: [106.69, -121.85],
   right: [110.21, -122.55],
   wall: [5.6, 19.7]
  },
  {
   left: [110.21, -122.55],
   right: [108.69, -131],
   wall: [5.6, 19.7],
   colour: 0x8f8580,
   foot: [5.6, 6.3],
   bands: [10, 12.7],
   bays: [2, 5.4],
   rows: east,
   shops: [{at: 3.45, w: 4.4, from: 6.65, to: 8.5, frame: 0x2c2d31}]
  }
 ],
 extra(k, wall, near) {
  const L = [5.903, 3.589, 8.59][wall],
   from = wall === 2 ? 6.3 : 6.45,
   start = wall === 2 ? -0.1 : -0.05,
   end = wall === 1 ? L + 0.1 : L;
  k.box(
   [(start + end) / 2, (from + 9.92) / 2, -0.075],
   [end - start, 9.92 - from, 0.25],
   wall === 2 ? 0x857c77 : 0x67676b
  );
  if (wall !== 1) mansard(k, near, wall === 2);
  if (wall === 2) {
   near(d => {
    d.box([0.4, 12.65, 0.25], [0.1, 14.1, 0.12], 0x736e64);
    for (const y of [7, 15, 19.5]) d.box([0.4, y, 0.11], [0.07, 0.06, 0.2], 0x736e64);
   });
   // Yellow cornice over the top shutters.
   k.box([L / 2, 17.3, 0.11], [L, 0.4, 0.32], yellow);
   // The loggia is an opening in the wall, in an ochre frame.
   k.box([7.7, 18.875, 0.125], [1.6, 2.35, 0.25], 0x26282b);
   for (const x of [6.97, 8.43]) k.add(plane, [x, 18.85, 0.26], 0xa8956a, 'solid', [0.14, 2.3, 1]);
   for (const y of [17.77, 19.93]) k.add(plane, [7.7, y, 0.26], 0xa8956a, 'solid', [1.32, 0.14, 1]);
   near(d => d.box([7.7, 18.6, 0.28], [1.4, 0.05, 0.05], iron));
   return;
  }

  if (!wall) {
   awning(k, 0.65, 5);
   awning(k, 5, 8.9);
   k.box([4.15, 9.485, 0.065], [1.1, 0.87, 0.05], 0xeeece6);
   k.box([0.97, 7.35, 0.16], [0.2, 2.5, 0.24], yellow);
   near(d => d.box([0.385, 7.6, 0.065], [0.67, 1, 0.05], 0xeeece6));
   return;
  }
  near(d => d.box([9.13 - 5.9, 9.575, 0.065], [0.54, 0.25, 0.05], 0x2b4a8c));
  // The right shop has a single pane inside a black frame.
  k.box([1.36, 7.59, 0.15], [2.7, 2.22, 0.24], yellow);
  k.box([1.36, 7.715, 0.27], [2.2, 1.97, 0.04], black);
  k.add(plane, [1.36, 7.715, 0.3], glass, 'glass', [2.08, 1.85, 1]);
  // One broad light, with a pale glass guard across the lower half.
  k.box([2, 18.5, 0.15], [2, 2.04, 0.3], yellow);
  k.add(plane, [2, 18.5, 0.31], glass, 'glass', [1.66, 1.7, 1]);
  k.box([2, 18.075, 0.325], [1.7, 0.85, 0.06], 0x9fb8bd);
 }
};

export const place = sheetPlace(sheet);
