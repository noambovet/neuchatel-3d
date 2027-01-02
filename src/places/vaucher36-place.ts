import {BoxGeometry, CircleGeometry, Euler, PlaneGeometry, Quaternion, Shape, ShapeGeometry} from 'three';
import {sheetPlace, type Sheet} from './shared/sheet';

// The courtyard front and the side on the lane, measured from a 2013
// photograph against the surveyed walls. See docs/places/vaucher36.md.
const upper = {y: 40.25, w: 0.88, h: 1.55, leaf: 0.55, bars: 2},
 ground = {y: 36.6, w: 0.91, h: 1.57, leaf: 0.5, bars: 2},
 wood = 0x4a3229,
 dormerColours = {body: 0x85463a, front: wood, frame: wood},
 // Front dormers: face 0.5 m in front of the wall, foot 42.6, side eaves 44.35.
 dormers = {y: 43.475, w: 1.25, h: 1.75, out: 0.5, depth: 2.2, colours: dormerColours};

export const sheet: Sheet = {
 survey: 'EFD286F8',
 target: [547.2, 39.5, -601.53],
 colours: {wall: 0xcfb28a, stone: 0xb59a72, shutter: 0x8e9283, roof: 0x5f4a40, frame: 0xe6e3da, foot: 0xa39e97},
 walls: [
  // The courtyard front is one plane, in three parts. The first has no ground-floor
  // window, as the ground buries it.
  {
   left: [553.61, -608.68],
   right: [551.941, -606.818],
   wall: [34.85, 42.8],
   foot: [34.85, 35.5],
   bays: [1.3],
   rows: [upper],
   pipes: [0.1]
  },
  {
   left: [551.941, -606.818],
   right: [550.306, -604.994],
   wall: [34.85, 42.8],
   foot: [34.85, 35.5],
   bays: [1.15],
   rows: [ground, upper],
   shut: [[0, 1]],
   dormers: {...dormers, list: [{at: 1.62}]}
  },
  {
   left: [550.306, -604.994],
   right: [540.79, -594.38],
   wall: [33.7, 42.8],
   foot: [33.7, 35.5],
   corners: [{ends: ['right'], from: 35.6, to: 41.3, w: 0.5, step: 0.5}],
   bays: [2.2, 6.6, 10.15, 12.75],
   rows: [upper],
   dormers: {...dormers, list: [{at: 2.6}, {at: 10.38}]},
   pipes: [14.1]
  },
  // The side on the lane.
  {
   left: [540.79, -594.38],
   right: [550.86, -585.23],
   wall: [31.85, 42.3],
   foot: [31.85, 35.3],
   pipes: [13.45],
   bays: [3.0, 9.6],
   rows: [
    {y: 37.0, w: 1.1, h: 1.6, leaf: 0.6, bars: 2},
    {y: 40.2, w: 1.1, h: 1.75, leaf: 0.6, bars: 2}
   ],
   dormers: {
    y: 43.25,
    w: 1.25,
    h: 1.6,
    out: 0,
    depth: 1.4,
    colours: dormerColours,
    list: [{at: 2.7}, {at: 9.3}]
   }
  }
 ],
 extra(k, wall, near) {
  const {stone, shutter, roof, wall: paint} = sheet.colours;
  const plane = new PlaneGeometry(),
   flat = new PlaneGeometry().rotateX(-Math.PI / 2),
   arch = new CircleGeometry(1, 8, 0, Math.PI),
   diamond = new CircleGeometry(1, 4),
   triangle = new ShapeGeometry(new Shape().moveTo(-1, 0).lineTo(1, 0).lineTo(0, 1));
  // A box with only the faces that show: right 0, left 1, top 2, foot 3, front 4, back 5.
  const faces = (...keep: number[]) => {
   const box = new BoxGeometry(),
    all = Array.from(box.index!.array);
   box.setIndex(keep.flatMap(f => all.slice(f * 6, f * 6 + 6)));
   return box;
  };
  const shaft = faces(0, 1, 4, 5),
   cap = faces(0, 1, 2, 4, 5),
   board = faces(0, 1, 3, 4);

  // A steep tiled gable over a dormer: two sheets from the ridge down to the
  // lower edges, from `front` back into the roof, and a wooden front.
  function gable(x: number, edge: number, half: number, ridge: number, front: number, back: number, out: number) {
   const rise = ridge - edge,
    // The side eaves of the dormer, just above the lower edges of its roof.
    eaves = edge + 0.04;
   for (const s of [-1, 1]) {
    const tilt = new Quaternion().setFromEuler(new Euler(0, 0, -s * Math.atan2(rise, half)));
    const size: [number, number, number] = [Math.hypot(half, rise), 1, front - back];
    k.add(flat, [x + (s * half) / 2, edge + rise / 2, (front + back) / 2], roof, 'solid', size, tilt);
   }
   k.add(triangle, [x, eaves, out + 0.13], wood, 'solid', [(half * (ridge - eaves)) / rise, ridge - eaves, 1]);
  }
  // A flattened arch on two jambs, from the ground up.
  function archway(x: number, w: number, from: number, apex: number, z: number, colour: number) {
   const spring = 37.1;
   k.add(plane, [x, (from + spring) / 2, z], colour, 'solid', [w, spring - from, 1]);
   k.add(arch, [x, spring, z], colour, 'solid', [w / 2, apex - spring, 1]);
  }
  // A shaft under a tall tile cap, with a dark band between them.
  function chimney(x: number, w: number, d: number, back: number, from: number, to: number) {
   const under = to + 0.05;
   // The shaft runs up to the cap, so no gap shows from afar.
   k.add(shaft, [x, (from + under) / 2, -back], 0x9a9186, 'solid', [w, under - from, d]);
   k.add(cap, [x, under + 0.275, -back], 0x7a4a3c, 'solid', [w + 0.12, 0.55, d + 0.12]);
   near(n => n.box([x, under - 0.075, -back], [w + 0.02, 0.15, d + 0.02], 0x2a2724));
  }
  const corbel = (x: number) => near(d => d.box([x, 40.2, 0.1], [0.25, 0.22, 0.2], stone));

  const list = sheet.walls[wall].dormers?.list ?? [];
  if (wall === 3) {
   // Back to 1.6, not 1.5, so that the ridge ends under the roof.
   for (const {at} of list) gable(at, 43.95, 0.95, 44.95, 0.3, -1.6, 0);
   // The eaves line on the lane.
   near(d => d.box([6.805, 41.7, 0.15], [13.61, 0.58, 0.3], 0x6b4a3e));
   return;
  }
  for (const {at} of list) gable(at, 44.25, 0.95, 45.25, 0.85, -2.7, 0.5);
  // The boarded soffit that ends the wall, carried 0.5 m past the lane corner.
  const length = [2.5, 2.45, 14.75][wall];
  k.add(board, [length / 2, 41.7, 0.625], wood, 'solid', [length, 0.58, 1.25]);
  if (wall === 0) return corbel(2.35);
  if (wall === 1) return;

  // The wide dormer, with two windows and a pale panel between them.
  k.box([6.1, 43.525, -0.75], [2.95, 1.85, 2.3], dormerColours.body);
  k.box([6.1, 43.525, 0.42], [2.97, 1.85, 0.16], wood);
  const panes = [
   [5.47, 0.72],
   [7.0, 0.82]
  ];
  for (const [x, w] of panes) k.add(plane, [x, 43.45, 0.52], 0x253a40, 'glass', [w, 1.35, 1]);
  k.add(plane, [6.15, 43.45, 0.52], 0xbdb5a8, 'solid', [0.36, 1.35, 1]);
  gable(6.1, 44.35, 1.75, 46, 0.85, -3.7, 0.5);

  // The carriage door and the blind arch beside it, in the same stone surround.
  archway(2.35, 3.44, 34.7, 38.4, 0.2, stone);
  archway(2.35, 2.8, 34.7, 38.15, 0.225, shutter);
  archway(6.6, 3.44, 34.5, 38.4, 0.2, stone);
  archway(6.6, 2.8, 34.5, 38.15, 0.225, paint);
  // Two slits.
  k.add(plane, [0.45, 40.7, 0.04], 0x2a2724, 'solid', [0.2, 0.7, 1]);
  k.add(plane, [5.2, 40.525, 0.04], 0x2a2724, 'solid', [0.22, 1.15, 1]);

  for (const x of [0.45, 4.35, 8.35, 11.45]) corbel(x);
  chimney(10.15, 1.1, 0.7, 6.5, 47.8, 48.85);
  chimney(5.35, 0.95, 0.7, 6.5, 47.8, 48.85);
  chimney(3.5, 0.55, 0.55, 2.9, 45.2, 46.75);

  near(d => {
   for (const [x, w] of panes) {
    d.box([x, 43.45, 0.53], [0.06, 1.35, 0.02], wood);
    d.box([x, 43.45, 0.53], [w, 0.06, 0.02], wood);
   }
   // The framing of the carriage door.
   for (const x of [1.67, 3.03]) d.box([x, 36.35, 0.235], [0.06, 3.3, 0.02], 0x7b8071);
   for (const y of [37.1, 36.05]) d.box([2.35, y, 0.235], [2.8, 0.06, 0.02], 0x7b8071);
   d.box([2.35, 36.425, 0.24], [0.04, 3.45, 0.03], wood);
   for (const x of [2.02, 2.68]) d.add(diamond, [x, 37.55, 0.235], 0x2f332c, 'solid', [0.175, 0.4, 1]);
   d.box([6.6, 37.7, 0.25], [0.25, 0.25, 0.06], stone);
  });
 }
};

export const place = sheetPlace(sheet);
