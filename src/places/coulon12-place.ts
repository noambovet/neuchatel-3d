import {BoxGeometry, PlaneGeometry, CircleGeometry, CylinderGeometry, RingGeometry, Shape, ShapeGeometry} from 'three';
import {unitBox} from './shared/batch';
import {glass, iron, Kit, type Finish, type Place} from './shared/kit';
import {drawSheet, sheetPlace, type Sheet, type Row} from './shared/sheet';

// Three street faces. The last run starts where the oriel replaces two rows.
const stone = 0xbfa36e,
 wood = 0x4a3524;
const common = {
 wall: [3.8, 19.4] as [number, number],
 ground: [3.8, 8.5] as [number, number],
 foot: [3.8, 5.55] as [number, number],
 bands: [8.55, 18.5],
 eaves: {y: 19.25, out: 0.5}
};
const rows: Row[] = [
 {y: 10.42, w: 1.1, h: 2.15, leaf: 0.6, guard: true, bars: 1},
 {y: 13.75, w: 1.1, h: 2.1, leaf: 0.6, guard: true, bars: 1},
 {y: 16.97, w: 1.1, h: 2.12, leaf: 0.6, guard: true, bars: 1}
];
const basement = (at: number) => ({at, w: 1.2, from: 6.25, to: 8.05});
const plane = new PlaneGeometry(),
 arch = new CircleGeometry(1, 8, 0, Math.PI);
const bowedBar = new PlaneGeometry(0.032, 1, 1, 2);
for (const i of [2, 3]) bowedBar.attributes.position.setZ(i, 0.1);
bowedBar.computeVertexNormals();

function masonry(k: Kit, n: number) {
 const {left, right, bays} = sheet.walls[n];
 const w = Math.hypot(right[0] - left[0], right[1] - left[1]);
 if (n === 1) {
  // Overlap the projecting ends of the two cream walls.
  k.add(plane, [w / 2, 11.6, 0.07], stone, 'solid', [w + 0.16, 15.6, 1]);
  return;
 }
 for (const [from, to] of [
  [8.55, 9.3],
  [15.3, 15.85],
  [18.5, 19.4]
 ])
  k.add(plane, [w / 2, (from + to) / 2, 0.045], stone, 'solid', [w, to - from, 1]);
 if (n === 3) return;
 k.add(plane, [n === 0 ? w - 0.2 : 0.2, 13.55, 0.06], stone, 'solid', [0.5, 9.9, 1]);
 for (const x of bays ?? []) k.add(plane, [x, 11.8, 0.09], stone, 'solid', [1.45, 0.4, 1]);
 if (n !== 2) return;
 const shaft = new BoxGeometry();
 shaft.setIndex(Array.from(shaft.index!.array).filter((_, i) => i < 12 || i >= 24));
 k.add(shaft, [2.95, 22.05, -2.5], 0xb08a72, 'solid', [0.5, 3.3, 2.2]);
 k.box([2.95, 23.825, -2.5], [0.62, 0.25, 2.32], 0x694039);
 k.box([11, 21.45, -1.5], [0.52, 1.7, 0.6], 0x9a978e);
 const shade = 0x281f19;
 k.add(plane, [8.6, 5.825, 0.135], shade, 'solid', [1.5, 2.75, 1]);
 k.add(arch, [8.6, 7.2, 0.135], shade, 'solid', [0.75, 0.75, 1]);
 k.add(plane, [8.6, 5.85, 0.15], wood, 'solid', [1.36, 2.7, 1]);
}

export const sheet: Sheet = {
 survey: '27EC2126',
 target: [744, 12, -311],
 colours: {wall: 0xe9dfbd, stone, shutter: 0x6b705c, roof: 0x47484b, frame: 0xe8e4d8, foot: 0xbbb6a8},
 walls: [
  {
   ...common,
   left: [735.47, -300.34],
   right: [746.73, -307.84],
   bands: [8.55, 15.3, 18.5],
   pipes: [0.12],
   bays: [2.04, 5.24, 8.25, 11.35],
   rows,
   shut: [
    [0, 0],
    [1, 1],
    [1, 2]
   ],
   shops: [2.4, 5.47, 8.47, 11.49].map(basement),
   dormers: {
    y: 20.95,
    w: 1.35,
    h: 2.1,
    out: -0.7,
    depth: 1.8,
    list: [
     {at: 1.1, head: 'curve'},
     {at: 5, head: 'curve'},
     {at: 8.05, head: 'curve'}
    ],
    colours: {body: 0x35383b, front: 0x3c4245, blind: 0x5f786c}
   }
  },
  {
   ...common,
   left: [746.73, -307.84],
   right: [747.25, -310.23],
   colour: stone,
   bays: [1.22],
   rows: rows.map(({y, h}, i) => ({
    y,
    h,
    bars: 1,
    w: 1.05,
    leaf: 0.55,
    french: {bays: [0], from: [9.1, 12.4, 15.6][i]}
   })),
   shops: [{at: 1.22, w: 1.25, from: 6.25, to: 8.1}]
  },
  {
   ...common,
   left: [747.25, -310.23],
   right: [739.845, -321.4],
   bands: [8.55, 15.3, 18.5],
   bays: [2.13, 5.36, 8.58, 11.9],
   rows: [{...rows[0], french: {bays: [2], from: 9.1}}, rows[1], rows[2]],
   shut: [[3, 0]],
   shops: [2, 5.2, 11.6].map(basement)
  },
  {
   ...common,
   left: [739.845, -321.4],
   right: [737.64, -324.73],
   pipes: [3.85],
   bays: [1.8],
   shops: [basement(1.45)],
   rows: [{y: 16.97, w: 1.1, h: 2.12, leaf: 0.6, bars: 1, french: {bays: [0], from: 15.6}}]
  }
 ],
 extra(k, n, near) {
  masonry(k, n);
  const wall = sheet.walls[n];
  near(d => {
   if (n === 0 || n === 2) for (const x of wall.bays ?? []) d.box([x, 12.05, 0.25], [1.9, 0.14, 0.15], stone);
   if (n === 2) {
    for (const x of [7.65, 9.55]) d.box([x, 5.825, 0.25], [0.4, 2.75, 0.42], stone);
    d.add(new RingGeometry(0.75, 1.15, 16, 1, 0, Math.PI), [8.6, 7.2, 0.46], stone);
    d.add(
     new CylinderGeometry(0.75, 0.75, 0.33, 16, 1, true, 0, Math.PI).rotateX(Math.PI / 2).rotateZ(Math.PI / 2),
     [8.6, 7.2, 0.295],
     stone
    );
   }
   for (const {at, w, to} of wall.shops ?? []) {
    d.box([at, to - 0.5, 0.32], [w - 0.08, 0.085, 0.08], 0xa3a29d);
    d.add(arch, [at, to, 0.26], stone, 'solid', [w / 2, 0.15, 1]);
    d.add(arch, [at, to - 0.08, 0.29], glass, 'glass', [(w - 0.16) / 2, 0.15, 1]);
    railing(d, at, w, 6.25, 0.35, 0.36);
   }
  });
  if (n === 1 || n === 2) {
   const door = n === 2,
    x = door ? 8.65 : 1.22,
    w = door ? 3.7 : 3.05,
    depth = door ? 1 : 0.8,
    t = door ? 0.22 : 0.2;
   for (const y of door ? [9.05] : [9.05, 12.35, 15.55]) {
    k.box([x, y - t / 2, depth / 2], [w, t, depth], stone);
    if (door) k.add(plane, [x, y + 0.5, depth - 0.05], iron, 'solid', [w, 0.88, 1]);
    else k.add(plane, [x, y + 0.975, depth + 0.03], iron, 'solid', [w, 0.05, 1]);
    near(d => {
     railing(d, x, w, y, 1, depth, !door);
     if (door) {
      const scroll = new RingGeometry(0.075, 0.094, 10);
      for (let i = 0; i < 18; i++)
       for (const dy of [0.25, 0.75])
        d.add(scroll, [x + (i - 8.5) * 0.2, y + dy, depth + 0.01], 0x606962, 'solid', [1, 1.8, 1]);
     }
     for (const s of [-1, 1])
      d.at([x + (s * w) / 2, 0, depth / 2], (s * Math.PI) / 2, () => railing(d, 0, depth, y, 1, 0));
     for (const at of door ? [7.35, 9.85] : [0.35, 2.1])
      d.box([at, door ? 8.4 : y - t - 0.25, 0.25], [door ? 0.45 : 0.31, door ? 0.8 : 0.5, 0.5], stone);
    });
   }
   if (!door) near(d => d.box([1.22, 18.9, 0.2], [1.2, 0.45, 0.4], stone));
  }
  if (n !== 3) return;
  const plan = new Shape();
  plan.moveTo(0.35, 0);
  plan.lineTo(1.05, 0.7);
  plan.lineTo(2.55, 0.7);
  plan.lineTo(3.25, 0);
  k.add(new ShapeGeometry(plan).rotateX(Math.PI / 2), [0, 8.9, 0], stone);
  k.add(new ShapeGeometry(plan).rotateZ(Math.PI).rotateX(-Math.PI / 2), [3.6, 15.35, 0], stone);
  // The two cants run 70 cm both along and out from the wall.
  for (const s of [-1, 0, 1]) {
   const w = s ? Math.SQRT2 * 0.7 : 1.5;
   k.at([1.8 + s * 1.1, 0, s ? 0.35 : 0.7], (s * Math.PI) / 4, () => {
    k.add(plane, [0, 12.125, 0], stone, 'solid', [w, 6.45, 1]);
    for (const y of [10.5, 13.7]) {
     k.add(plane, [0, y, 0.02], 0xfaf8f1, 'solid', [0.67, 2.12, 1]);
     k.add(plane, [0, y, 0.04], glass, 'glass', [0.55, 2, 1]);
    }
   });
   near(d =>
    d.at([1.8 + s * 1.1, 0, s ? 0.35 : 0.7], (s * Math.PI) / 4, () => {
     for (const y of [12, 15.3]) d.box([0, y, 0], [w + 0.08, 0.2, 0.16], stone);
     for (const y of [9.5, 12.7]) railing(d, 0, 0.67, y, 0.42, 0.12);
     railing(d, 0, w, 15.4, 1, 0);
    })
   );
  }
  near(d => {
   d.add(new CylinderGeometry(1, 0.75, 0.5, 12), [1.8, 8.65, 0], stone, 'solid', [1.45, 1, 0.7]);
  });
 }
};

function railing(d: Kit, x: number, w: number, y: number, h: number, z: number, bowed = false) {
 d.box([x, y + h - 0.025, z], [w, 0.05, 0.05], iron);
 const count = Math.ceil(w / 0.13);
 for (let i = 0; i <= count; i++) {
  const at = x + w * (i / count - 0.5);
  if (bowed) d.add(bowedBar, [at, y + h / 2, z], iron);
  else d.add(plane, [at, y + h / 2, z], iron, 'solid', [0.03, h, 1]);
 }
}

// Keep the fronts of the sheet's shallow slabs. Their four edges only
// show at close range. Dormers and projecting boxes keep all their faces.
function draw(k: Kit, lite = false) {
 const full = new Kit(k.g);
 full.close = k.close;
 drawSheet(full, sheet, lite);
 k.close = full.close;
 const face = new PlaneGeometry().translate(0, 0, 0.5),
  edges = new BoxGeometry();
 edges.setIndex(Array.from(edges.index!.array).slice(0, 24));
 for (const [kind, batch] of Object.entries(full.batches)) {
  const out = k.batches[kind as Finish];
  for (const {shape, matrix, color} of batch.pieces) {
   if (shape instanceof BoxGeometry && shape !== unitBox && Math.hypot(...matrix.elements.slice(8, 11)) < 0.3) {
    out.add(face, matrix, color);
    if (!lite) k.fine(d => d.batches[kind as Finish].add(edges, matrix, color));
   } else out.add(shape, matrix, color);
  }
 }
}

// Beyond 430 m keep the oriel and stacks in silhouette.
export const place: Place = {
 ...sheetPlace({
  ...sheet,
  extra(k, n, near) {
   if (n === 3) sheet.extra!(k, n, near);
   else masonry(k, n);
  }
 }),
 draw,
 far: k => draw(k, true)
};
