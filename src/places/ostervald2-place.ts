import {
 BufferGeometry,
 ExtrudeGeometry,
 Float32BufferAttribute,
 OctahedronGeometry,
 PlaneGeometry,
 Quaternion,
 Shape,
 ShapeGeometry,
 Vector3
} from 'three';
import {unitBox} from './shared/batch';
import {glass, iron} from './shared/kit';
import {sheetPlace, type Sheet} from './shared/sheet';

// The centre stands 14 cm proud of the wings. See docs/places/ostervald2.md.
const wall = 0xe9e5da,
 stone = 0xcdb88c,
 cream = 0xe0d8c4,
 tile = 0x5b4740,
 black = 0x1f2221,
 dormers = {y: 19.25, w: 1.45, h: 1.5, out: -0.3, depth: 2.2, list: [{at: 4.15}, {at: 20.3}]},
 chimney = {at: 3.05, back: 3.5, from: 19, to: 23};
export const sheet: Sheet = {
 survey: '6201C3DA',
 target: [182.91, 12.5, 98.45],
 colours: {wall, stone, shutter: 0x7d9bcb, roof: tile, frame: 0xeeebe2, foot: 0xaaa69c},
 walls: [
  {
   left: [189.687, 108.433],
   right: [176.377, 88.313],
   wall: [4.45, 18.3],
   eaves: {y: 17.9, out: 0.62},
   bays: [2.8, 5.3, 9.45, 12.05, 14.65, 18.8, 21.4],
   rows: [
    {y: 11.95, w: 1.12, h: 2.3, leaf: 0.6, french: {bays: [2, 3, 4], from: 9.85}},
    {y: 15.6, w: 1.12, h: 2, leaf: 0.6}
   ],
   dormers,
   stacks: [chimney]
  }
 ],
 extra: detail(4)
};

function detail(steps: number): NonNullable<Sheet['extra']> {
 return (k, _, near) => {
  const plane = new PlaneGeometry();
  // The band runs behind the sill and meets the bottom of the frame.
  k.box([12.06, 14.45, 0.1], [24.12, 0.16, 0.2], stone);
  k.add(plane, [12.075, 7, 0.13], stone, 'solid', [9.35, 5.1, 1]);
  for (const x of [7.8, 16.35]) k.box([x, 13.725, 0.04], [0.8, 7.75, 0.08], stone);
  for (const [a, b, x] of [
   [0, 7.4, 4.07],
   [16.75, 24.12, 20.15]
  ]) {
   const end = a === 0 ? 0 : 24.12,
    sign = a === 0 ? 1 : -1;
   k.add(plane, [(a + b) / 2, 4.875, 0.07], sheet.colours.foot ?? stone, 'solid', [b - a, 0.85, 1]);
   // Continue beyond the shifted front to the original side wall.
   k.box([end + sign * 0.335, 11.025, -0.405], [0.83, 13.15, 0.97], stone);
   k.add(plane, [(a + b) / 2, 6.5, 0.04], 0xd8cbbd, 'solid', [b - a, 2.4, 1]);
   k.box([(a + b) / 2, 10.6, 0.1], [b - a, 0.16, 0.2], stone);
   for (const [l, r] of [
    [a, x - 1.395],
    [x + 1.395, b]
   ])
    k.add(plane, [(l + r) / 2, 7.7, 0.16], stone, 'solid', [r - l, 0.16, 1]);
   k.add(plane, [x, 5.725, 0.19], 0xc4c1b9, 'solid', [2.05, 0.85, 1]);
   k.add(plane, [x, 6.225, 0.2], stone, 'solid', [2.05, 0.15, 1]);
   opening(x, 6.3, 7.8, 1.025, 0.37, 'wing');
  }
  for (const x of [7.25, 16.95]) k.box([x, 11.175, 0.26], [0.1, 13.45, 0.12], 0x4a3c38);

  function opening(
   x: number,
   bottom: number,
   spring: number,
   radius: number,
   trim: number,
   kind: 'wing' | 'small' | 'door'
  ) {
   const door = kind === 'door',
    wing = kind === 'wing';
   for (const edge of [trim, 0]) {
    const r = radius + edge,
     shape = new Shape(),
     base = edge && wing ? 5.3 : bottom - edge;
    shape.moveTo(-r, base);
    shape.lineTo(r, base);
    shape.lineTo(r, spring);
    shape.absarc(0, spring, r, 0, Math.PI, false);
    k.add(
     new ShapeGeometry(shape, steps),
     [x, 0, edge ? 0.17 : 0.2],
     edge ? stone : door ? 0x2b2d2c : glass,
     edge || door ? 'solid' : 'glass'
    );
   }
   near(d => {
    if (wing) {
     for (const dx of [-0.55, 0.55]) {
      const h = spring + Math.sqrt(radius * radius - dx * dx) - bottom;
      d.box([x + dx, bottom + h / 2, 0.23], [0.065, h, 0.05], cream);
     }
     d.box([x, spring, 0.23], [2 * radius, 0.065, 0.05], cream);
     return;
    }
    const start = door ? 6 : bottom,
     colour = door ? black : iron;
    for (let i = -4; i <= 4; i++) {
     const dx = (i * radius) / 5,
      h = spring + Math.sqrt(radius * radius - dx * dx) - start;
     d.add(plane, [x + dx, start + h / 2, 0.24], colour, 'solid', [0.035, h, 1]);
    }
    for (const y of [start, spring]) d.box([x, y, 0.23], [2 * radius, 0.055, 0.06], colour);
    if (door) d.box([x, (bottom + spring) / 2, 0.24], [0.065, spring - bottom, 0.06], black);
    else d.box([x, bottom - 0.07, 0.14], [2 * (radius + trim), 0.14, 0.28], stone);
   });
  }
  for (const x of [9.45, 14.7]) opening(x, 6.15, 7.75, 0.55, 0.18, 'small');
  opening(12.05, 4.9, 7.78, 0.775, 0.25, 'door');

  k.box([12.05, 9.7, 0.45], [9.6, 0.3, 0.9], 0x9a9b98);
  near(d => {
   const consoleShape = new Shape();
   consoleShape.moveTo(0, 0);
   consoleShape.lineTo(-0.2, 0);
   consoleShape.lineTo(-0.85, 0.85);
   consoleShape.lineTo(0, 0.85);
   const support = new ExtrudeGeometry(consoleShape, {depth: 0.42, bevelEnabled: false}).rotateY(Math.PI / 2);
   for (const x of [7.8, 10.7, 13.6, 16.3]) {
    d.add(support, [x - 0.21, 8.7, 0], stone);
   }
   d.box([12.05, 10.725, 0.85], [9.6, 0.15, 0.06], iron);
   for (let i = 1; i < 60; i++) d.add(plane, [7.25 + i * 0.16, 10.25, 0.85], iron, 'solid', [0.035, 0.8, 1]);
   for (const x of [7.25, 16.85]) {
    d.box([x, 10.725, 0.425], [0.06, 0.15, 0.85], iron);
    for (let i = 1; i <= 5; i++) d.box([x, 10.25, i * 0.17], [0.045, 0.8, 0.045], iron);
   }
   for (const x of [10.85, 13.75]) {
    d.box([x, 7.83, 0.2], [0.09, 0.06, 0.4], black);
    d.post([x, 8.1, 0.38], 0.11, 0.16, 0.5, black, 6);
    d.post([x, 8.425, 0.38], 0.2, 0, 0.15, black, 6);
   }
  });

  k.add(plane, [12.06, 17.78, 0.35], cream, 'solid', [24.24, 0.3, 1]);
  k.box([12.05, 17.865, 0.325], [9.5, 0.47, 0.65], cream);
  const pediment = new Shape();
  pediment.moveTo(-4.75, 0);
  pediment.lineTo(4.75, 0);
  pediment.lineTo(0, 3);
  k.add(new ShapeGeometry(pediment), [12.05, 18.05, 0.45], wall);
  // Match the survey roof's linear RGB bytes (31,35,37).
  const roof = new BufferGeometry();
  roof.setAttribute('position', new Float32BufferAttribute([-4.95, 0, 0, 0, 3.1, 0, 0, 3.1, -3.65, 4.95, 0, 0], 3));
  roof.setIndex([0, 1, 2, 1, 3, 2]);
  const slopes = roof.toNonIndexed();
  slopes.computeVertexNormals();
  k.add(slopes, [12.05, 18.05, 0.45], 0x62686a);
  for (const s of [-1, 1]) {
   const slope = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -s * Math.atan2(3, 4.75));
   const length = Math.hypot(4.75, 3) + 0.17;
   k.add(unitBox, [12.05 + s * 2.375, 19.55, 0.49], cream, 'solid', [length, 0.25, 0.26], slope);
   k.add(unitBox, [12.05 + s * 2.375, 19.765, 0.49], tile, 'solid', [length, 0.12, 0.28], slope);
  }
  k.add(plane, [12.1, 19.05, 0.47], stone, 'solid', [1.1, 1.05, 1]);
  k.add(plane, [12.1, 19.05, 0.49], glass, 'glass', [0.8, 0.75, 1]);

  const head = new Shape();
  head.moveTo(-0.725, -1.5);
  head.lineTo(0.725, -1.5);
  head.lineTo(0.725, 0);
  head.absellipse(0, 0, 0.725, 0.5, 0, Math.PI, false, 0);
  const arch = new ShapeGeometry(head, steps);
  const body = new ExtrudeGeometry(head, {depth: dormers.depth, curveSegments: steps, bevelEnabled: false});
  for (const {at: x} of dormers.list) {
   k.add(body, [x, 20, dormers.out - dormers.depth], tile);
   k.add(arch, [x, 20, -0.29], stone);
   k.add(new OctahedronGeometry(0.16), [x, 20.65, -0.38], stone);
   k.add(plane, [x, 19.25, -0.27], glass, 'glass', [0.85, 1.2, 1]);
   near(d => d.box([x, 19.25, -0.25], [0.055, 1.2, 0.04], cream));
  }
  k.box([chimney.at, (chimney.from + chimney.to) / 2, -chimney.back], [1.6, chimney.to - chimney.from, 1.2], 0xa9a59b);
 };
}

// The rounded dormers and broad chimney have their own profiles above.
const front = {...sheet, walls: sheet.walls.map(w => ({...w, dormers: undefined, stacks: undefined}))};
export const place = {...sheetPlace(front), light: sheetPlace({...front, extra: detail(2)}).light};
