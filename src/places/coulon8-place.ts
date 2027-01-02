import {
 BoxGeometry,
 CircleGeometry,
 Shape,
 ShapeGeometry,
 CylinderGeometry,
 Euler,
 PlaneGeometry,
 Quaternion,
 RingGeometry
} from 'three';
import {glass, type Kit, type XY} from './shared/kit';
import {sheetPlace, windowAt, type Sheet, type Wall} from './shared/sheet';

type Near = Parameters<NonNullable<Sheet['extra']>>[2];
const stone = 0xcf9f55,
 iron = 0x2e2f31;

/** Every window of a house, with x counted from the left end of its first wall. */
export function windows({walls}: Sheet) {
 let start = 0;
 return walls.flatMap(({left, right, bays = [], rows = [], shut = []}) => {
  const from = start;
  start += Math.hypot(right[0] - left[0], right[1] - left[1]);
  return bays.flatMap((x, b) =>
   rows.map((row, r) => ({...windowAt(row, b), x: from + x, shut: shut.some(([i, j]) => i === b && j === r)}))
  );
 });
}

// The sheet draws a 6 cm dark bar down closed shutters. Leave 1 cm of it.
export function closeShutters(near: Near, sheet: Sheet) {
 near(d => {
  for (const {x, y, h, shut} of windows(sheet))
   if (shut) for (const s of [-1, 1]) d.box([x + s * 0.0175, y, 0.25], [0.025, h, 0.02], sheet.colours.shutter);
 });
}

// The sheet adds 5 cm at each end for corners. Stop the paint at the party
// walls instead. Draw one cornice and interrupt the band at the first slab.
// A `tall` cornice has long brackets on the bare wall and no plain moulding.
export function terraced(sheet: Sheet, start: number, end: number, neighbourLip: number, tall = false) {
 const walls = sheet.walls.map((wall, i) => {
  const {left, right, bays, pipes, awning} = wall,
   dx = right[0] - left[0],
   dz = right[1] - left[1],
   length = Math.hypot(dx, dz);
  const at = (x: number): XY => [left[0] + (dx * x) / length, left[1] + (dz * x) / length];
  if (i) return {...wall, right: at(length - 0.05), bands: undefined, eaves: undefined};
  return {
   ...wall,
   left: at(0.05),
   bays: bays?.map(x => x - 0.05),
   pipes: pipes?.map(x => x - 0.05),
   awning: awning && {...awning, from: awning.from - 0.05, to: awning.to - 0.05},
   bands: undefined,
   eaves: undefined
  };
 });
 const [a, b] = sheet.walls,
  span = Math.hypot(b.right[0] - a.left[0], b.right[1] - a.left[1]);
 return sheetPlace({
  ...sheet,
  walls,
  extra(k, n, near) {
   if (n) return;
   k.at([-0.05, 0, 0], 0, () => {
    const {y, out, brackets = 0.4} = a.eaves!,
     band = a.bands![0];
    for (const [l, r] of [
     [0, start],
     [end, span]
    ])
     k.box([(l + r) / 2, band, 0.13], [r - l, 0.16, 0.26], stone);
    // Nos. 6 and 12 already project a moulding and roof past their ends.
    const side = Math.sign(neighbourLip);
    if (!tall) k.box([(span + side * 0.06) / 2, y - 0.185, 0.12], [span - 0.06, 0.43, 0.36], stone);
    k.box(
     [(span + neighbourLip) / 2, y + 0.13, out / 2],
     [span - Math.abs(neighbourLip), 0.16, out],
     sheet.colours.roof
    );
    near(d => {
     const count = Math.round(span / brackets);
     const [at, h, z, deep] = tall ? [y - 0.19, 0.5, 0.285, 0.53] : [y - 0.06, 0.2, 0.44, 0.36];
     for (let i = 0; i < count; i++) d.box([((i + 0.5) * span) / count, at, z], [0.16, h, deep], stone);
    });
    sheet.extra?.(k, n, near);
   });
  }
 });
}

export function balcony(
 k: Kit,
 near: Near,
 left: number,
 right: number,
 y: number,
 head: number,
 consoles: number[],
 slab: number,
 rail = iron
) {
 const w = right - left,
  mid = (left + right) / 2;
 k.box([mid, y - 0.1, 0.45], [w, 0.2, 0.9], slab);
 k.box([mid, y + 1.02, 0.87], [w, 0.06, 0.06], rail);
 for (const x of [left + 0.03, right - 0.03]) k.box([x, y + 0.51, 0.87], [0.055, 1.02, 0.055], rail);
 near(d => {
  d.box([mid, y + 0.1, 0.87], [w, 0.05, 0.05], rail);
  for (const x of [left + 0.03, right - 0.03]) {
   for (const h of [0.1, 1.02]) d.box([x, y + h, 0.45], [0.05, 0.05, 0.84], rail);
   for (const z of [0.22, 0.43, 0.64]) d.box([x, y + 0.52, z], [0.03, 1, 0.03], rail);
  }
  const plane = new PlaneGeometry(),
   n = Math.round(w / 0.32),
   step = (w - 0.06) / n,
   loop = new RingGeometry(0.41, 0.51, 10);
  // Bow the ironwork out between the rails.
  const p = loop.attributes.position;
  for (let i = 0; i < p.count; i++) p.setZ(i, 0.1 * (1 - (p.getY(i) * 2) ** 2));
  for (let i = 0; i < n; i++) {
   const x = left + 0.03 + i * step;
   if (i) d.add(plane, [x, y + 0.56, 0.87], rail, 'solid', [0.035, 0.92, 1]);
   d.add(loop, [x + step / 2, y + 0.56, 0.87], rail, 'solid', [step, 0.92, 1]);
  }
  // Keep the curved stone above the head of the opening below.
  const quarter = new CylinderGeometry(1, 1, 1, 6, 1, false, -Math.PI / 2, Math.PI / 2).rotateZ(Math.PI / 2);
  for (const x of consoles)
   d.add(quarter, [x, y - 0.2, 0.05], stone, 'solid', [0.2, Math.min(0.6, y - 0.2 - head), 0.68]);
 });
}

export function dormer(k: Kit, near: Near, x: number, red = false) {
 const [foot, top, w, depth, z, body, face] = red
  ? [20.02, 21.375, 1.2, 2.05, -0.2, 0x8e2f2a, 0x9a3530]
  : [19.9, 20.75, 0.75, 1.8, -0.05, 0x56625e, 0x8d8f90];
 const y = (foot + top) / 2,
  h = top - foot,
  pane = red ? 20.67 : 20.35,
  width = red ? 0.84 : 0.4,
  height = red ? 1.01 : 0.45;
 const plane = new PlaneGeometry();
 k.box([x, y, z - (depth + 0.01) / 2], [w, h, depth - 0.01], body);
 k.add(plane, [x, y, z], face, 'solid', [w, h, 1]);
 k.add(plane, [x, pane, z + 0.02], glass, 'glass', [width, height, 1]);
 k.add(
  new BoxGeometry(red ? 1.42 : 1.1, 0.15, depth + 0.2),
  [x, top + (red ? 0.045 : 0.075), z - depth / 2],
  body,
  'solid',
  undefined,
  red ? new Quaternion().setFromEuler(new Euler(0.04, 0, 0)) : undefined
 );
 near(d => d.box([x, pane, z + 0.04], [0.04, height, 0.03], face));
}

// Nos. 8 and 10 share the same floor levels and outer pediments.
export const colours = {wall: 0xf1ede0, stone, shutter: 0xb31b22, roof: 0x42383a, frame: 0xf2f0ea, foot: 0xd6d2c6};
const win = {w: 0.96, leaf: 0.53, bars: 2, guard: true},
 upper = [
  {...win, y: 11, h: 1.84},
  {...win, y: 14.17, h: 1.96},
  {...win, y: 17.3, h: 1.78}
 ];
export function twin(base: number): Pick<Wall, 'wall' | 'ground' | 'foot' | 'bands' | 'eaves'> {
 return {
  // Below the surveyed roof, which is 19.92 or more at the paint.
  wall: [base, 19.75],
  ground: [base, 9],
  foot: [base, 5.85],
  bands: [9],
  eaves: {y: 19.4, out: 0.6, brackets: 0.4}
 };
}
export const rows = [
  {...win, y: 7.42, h: 1.85},
  // No window guards behind the balconies. `trim` puts back the outer bay's.
  ...upper.map((row, i) => ({...row, guard: false, french: {bays: [1, 2], from: [9.3, 12.65, 15.85][i]}}))
 ],
 outer: Wall['rows'] = [{...upper[0], crown: 'gable'}, upper[1], upper[2]];

export function trim(k: Kit, near: Near, bays: number[], last: number, ten = false) {
 const first = bays[0],
  left = ten ? 8.5 : 8.9,
  right = ten ? 10.5 : Math.hypot(731.83 - 726.03, 342.24 - 333.49),
  mid = (left + right) / 2,
  w = right - left;
 for (const [y, head] of [
  [9.1, 8.485],
  [12.5, 12.06],
  [15.7, 15.29]
 ])
  balcony(
   k,
   near,
   ten ? 3.2 : 2.9,
   7.6,
   y,
   head,
   [3.7, 4.9, 6.1, ten ? 7.4 : 7.3],
   ten ? 0x8f8a7e : 0xd8d4c8,
   ten ? 0x7a4a30 : iron
  );
 // Stone panels under the top moulding and aprons over the band.
 for (const x of [first, last]) {
  k.add(new PlaneGeometry(), [x, 15.34, 0.12], stone, 'solid', [1.35, 0.4, 1]);
  k.add(new PlaneGeometry(), [x, 9.51, 0.12], stone, 'solid', [1.35, 0.86, 1]);
 }
 for (const x of [first, last]) k.box([x, 15.6, 0.125], [1.9, 0.14, 0.25], stone);
 k.box([first, 12.1, 0.27], [1.68, 0.13, 0.3], stone);
 const gable = new Shape();
 gable.moveTo(-0.84, 0);
 gable.lineTo(0.84, 0);
 gable.lineTo(0, 0.5);
 k.add(new ShapeGeometry(gable), [first, 12.16, 0.33], stone);
 // The door stands 20 cm behind its stone jambs and lintel.
 const door = ten ? 9.55 : 9.5,
  wide = ten ? 1 : 0.95;
 for (const [from, to] of [
  [left, door - wide / 2],
  [door + wide / 2, right]
 ])
  k.box([(from + to) / 2, 5.925, 0.19], [to - from, 2.85, 0.28], stone);
 k.add(new PlaneGeometry(), [door, 5.925, 0.135], ten ? 0x8a6636 : 0x6b2a22, 'solid', [wide, 2.85, 1]);
 if (!ten) k.add(new PlaneGeometry(), [door, 7.1, 0.14], glass, 'glass', [0.75, 0.4, 1]);
 k.box([mid, 7.95, 0.23], [w, 0.2, 0.46], stone);
 k.box([mid, 7.6, 0.175], [w - 0.2, 0.5, 0.31], stone);
 near(d => {
  const plane = new PlaneGeometry(),
   // The upper half of a round, facing the street.
   cap = new CylinderGeometry(1, 1, 1, 6, 1, false, Math.PI / 2, Math.PI).rotateX(Math.PI / 2);
  for (const x of bays) d.add(plane, [x, 5, 0.14], glass, 'glass', [0.6, 0.35, 1]);
  for (const s of [-1, 1]) {
   const x = mid + s * (w / 2 - 0.21);
   d.box([x, 7.6, 0.19], [0.2, 0.5, 0.36], stone);
   d.box([x, 8.225, 0.22], [0.25, 0.35, 0.24], stone);
   d.add(cap, [x, 8.4, 0.22], stone, 'solid', [0.125, 0.125, 0.24]);
   d.box([mid + s * 0.225, 8.45, 0.075], [0.2, 0.5, 0.03], 0x7a5a30);
   d.box([first + s * 0.64, 11.92, 0.27], [0.16, 0.26, 0.2], stone);
  }
  d.box([first, 12.22, 0.37], [0.24, 0.34, 0.1], stone);
  for (const {y, h} of upper) {
   for (const dy of [0.06, 0.5]) d.box([first, y - h / 2 + dy, 0.36], [win.w + 0.1, 0.045, 0.045], iron);
   const n = Math.round(win.w / 0.14);
   for (let i = 0; i <= n; i++)
    d.add(plane, [first + (i / n - 0.5) * win.w, y - h / 2 + 0.28, 0.36], iron, 'solid', [0.025, 0.44, 1]);
  }
 });
}

const base = twin(3.93),
 bays = [1.4, 4.15, 6.75];
export const sheet: Sheet = {
 survey: '0466B514',
 target: [728.93, 12.5, -337.87],
 colours,
 walls: [
  {
   ...base,
   left: [731.83, -333.49],
   right: [727.356, -340.24],
   bays,
   rows,
   pipes: [0.1]
  },
  {
   ...base,
   left: [727.356, -340.24],
   right: [726.03, -342.24],
   bays: [1.32],
   rows: outer
  }
 ],
 extra(k, n, near) {
  if (n) return;
  trim(k, near, bays, 9.42);
  for (const x of [1.15, 4, 6.6, 9.35]) dormer(k, near, x);
  // A cream awning over the balconies, from the wall down to its front edge.
  const canvas = 0xe9dfc4;
  const flat = new PlaneGeometry();
  k.add(
   flat,
   [5.25, 18.425, 0.51],
   canvas,
   'solid',
   [4.7, Math.hypot(0.65, 0.98), 1],
   new Quaternion().setFromEuler(new Euler(-Math.atan2(0.98, 0.65), 0, 0))
  );
  k.add(flat, [5.25, 18.05, 1.01], canvas, 'solid', [4.7, 0.1, 1]);
  near(d => {
   const scallop = new CircleGeometry(1, 5, Math.PI, Math.PI);
   for (let i = 0; i < 20; i++) d.add(scallop, [3.0175 + i * 0.235, 18, 1.015], canvas, 'solid', [0.1175, 0.09, 1]);
  });
 }
};
export const place = terraced(sheet, 2.9, 7.6, -0.3);
