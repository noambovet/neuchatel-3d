import {
 BoxGeometry,
 CircleGeometry,
 CylinderGeometry,
 Euler,
 PlaneGeometry,
 Quaternion,
 RingGeometry,
 Vector3
} from 'three';
import {sheetPlace, windowAt, type Row, type Sheet} from './shared/sheet';
import {glass} from './shared/kit';

// Surveyed street wall and openings from the 2016 photograph. See docs/places/coulon6.md.
const stone = 0xcf9f55,
 weathered = 0x9b948a,
 zinc = 0x42383a,
 frame = 0xf2f0ea,
 iron = 0x2e2f31,
 win = {w: 1.05, leaf: 0.5, bars: 0},
 bays = [1.2, 3.4, 5.6, 7.8],
 rows: Row[] = [
  {...win, y: 10.72, h: 2.05, french: {bays: [0, 3], from: 8.9}},
  {...win, y: 14.27, h: 1.65, french: {bays: [1, 2], from: 12.45}},
  {...win, y: 17.48, h: 1.68, french: {bays: [1, 2], from: 15.7}}
 ],
 dormers = {y: 20.95, w: 1.36, h: 1.9, out: -0.22};

export const sheet: Sheet = {
 survey: 'DDC8645D',
 target: [723.55, 13, -345.99],
 colours: {wall: 0xf5f1ea, stone, shutter: 0xcbc7c4, roof: zinc, frame, foot: 0xd6d2c6},
 walls: [
  {
   left: [726.03, -342.24],
   right: [721.07, -349.75],
   wall: [4.11, 19.6],
   ground: [4.11, 9.6],
   foot: [4.11, 5],
   eaves: {y: 19.4, out: 0.6, brackets: 0.4},
   bays,
   rows,
   shops: [{at: 8.05, w: 0.85, from: 4.7, to: 7.75, panes: 1, frame: 0x4a4f58}],
   dormers: {
    ...dormers,
    // The roof reaches the feet at the face and covers the whole back.
    depth: 3.5,
    // The zinc gives the hoods. `extra` covers each face with its own front
    // and arched window, so the helper's square window stays a hidden blind.
    colours: {body: zinc, front: zinc},
    list: bays.map(at => ({at, head: 'curve', blind: true}))
   }
  }
 ],
 extra(k, _, near) {
  const plane = new PlaneGeometry(),
   half = new CircleGeometry(1, 8, 0, Math.PI);
  const flat = (x: number, y: number, z: number, w: number, h: number, colour: number) =>
   k.add(plane, [x, y, z], colour, 'solid', [w, h, 1]);

  // String course between the small balconies.
  k.box([4.425, 8.89, 0.1], [4.75, 0.22, 0.32], stone);
  // Flush courses across the front, and panels under the long balconies.
  for (const [y, h] of [
   [12.48, 0.16],
   [15.8, 0.2]
  ])
   flat(4.5, y, 0.06, 9.1, h, stone);
  for (const x of [bays[1], bays[2]]) {
   flat(x, 12.075, 0.07, 1.4, 0.35, stone);
   flat(x, 15.375, 0.07, 1.4, 0.25, stone);
  }
  // Friezes and cornices over the outer bays.
  for (const x of [bays[0], bays[3]])
   for (const [from, cornice, top] of [
    [11.9, 12.3, 12.5],
    [15.3, 15.7, 15.92]
   ]) {
    flat(x, (from + cornice) / 2, 0.08, 1.4, cornice - from, stone);
    k.box([x, (cornice + top) / 2, 0.15], [2, top - cornice, 0.3], stone);
   }

  // Shop window, with its bar lower than the helper would put it.
  k.box([4.6, 6.3, 0.19], [3, 2.3, 0.14], 0xd8d4c8);
  k.add(plane, [4.6, 6.3, 0.27], glass, 'glass', [2.84, 2.14, 1]);

  // Dormer fronts: ochre in the middle, grey zinc outside, arched windows.
  const face = dormers.out + 0.045,
   pane = dormers.out + 0.065;
  for (const [i, x] of bays.entries()) {
   flat(x, dormers.y, face, dormers.w + 0.02, dormers.h, i === 1 || i === 2 ? stone : 0x6e686b);
   k.add(plane, [x, 20.75, pane], glass, 'glass', [0.8, 1.1, 1]);
   k.add(half, [x, 21.3, pane], glass, 'glass', [0.4, 0.3, 1]);
  }

  k.add(plane, [1.125, 6.075, 0.135], 0xa57a3c, 'solid', [1.05, 2.65, 1]);
  for (const x of [0.54, 1.71]) k.box([x, 6.075, 0.21], [0.12, 2.65, 0.15], stone);
  k.box([1.125, 7.47, 0.21], [1.29, 0.14, 0.15], stone);
  // Awning from y 8.35 at the wall down to 7.75, with its valance.
  const tilt = new Quaternion().setFromEuler(new Euler(Math.atan2(0.6, 1.04), 0, 0));
  k.add(new BoxGeometry(5.15, 0.04, Math.hypot(0.6, 1.04)), [4.175, 8.05, 0.58], 0xb4b3ac, 'solid', undefined, tilt);
  k.box([4.175, 7.615, 1.1], [5.15, 0.27, 0.04], 0x3f4a45);

  near(d => {
   // The small arched head of the right-hand door, and its handle.
   d.add(half, [8.05, 7.74, 0.28], stone, 'solid', [0.56, 0.16, 1]);
   d.add(half, [8.05, 7.74, 0.29], 0x4a4f58, 'solid', [0.425, 0.08, 1]);
   d.box([7.81, 5.75, 0.32], [0.04, 0.35, 0.1], iron);
   d.box([4.55, 6.38, 0.29], [3, 0.12, 0.06], 0xc4c4c0);
   // Brown drain pipes.
   for (const x of [0.06, 8.94]) d.box([x, (4.11 + 19.6) / 2, 0.25], [0.1, 19.6 - 4.11, 0.12], 0x5a4540);
   // One glazing bar high in each window, and thin louvres on the shutters.
   for (const [r, row] of rows.entries())
    for (const [b, x] of bays.entries()) {
     d.add(plane, [x, [11.24, 14.62, 17.78][r], 0.25], frame, 'solid', [win.w, 0.04, 1]);
     const {y, h} = windowAt(row, b);
     for (let level = y - h / 2 + 0.12; level < y + h / 2 - 0.05; level += 0.12)
      for (const s of [-1, 1])
       d.add(plane, [x + s * (win.w + win.leaf + 0.1) * 0.5, level, 0.285], 0xa9a5a0, 'solid', [0.42, 0.022, 1]);
    }
   // Wide second-floor sills of the outer bays, on two brackets.
   for (const x of [bays[0], bays[3]]) {
    d.box([x, 13.31, 0.2], [1.8, 0.22, 0.3], stone);
    for (const s of [-1, 1]) d.box([x + s * 0.7, 13.08, 0.14], [0.14, 0.24, 0.2], stone);
   }
   // Dormer posts and bars, and the pale front edge of each hood.
   const peak = dormers.y + dormers.h / 2 + 0.11,
    span = (dormers.w + 0.22) / 2,
    curve = (u: number) => new Vector3(u * span, peak + 0.36 * (1 - u * u), 0);
   for (const x of bays) {
    d.box([x, 20.9, pane + 0.01], [0.05, 1.4, 0.02], frame);
    d.add(plane, [x, 21.25, pane + 0.015], frame, 'solid', [0.8, 0.04, 1]);
    for (let i = 0; i < 6; i++) {
     const a = curve(i / 3 - 1),
      b = curve((i + 1) / 3 - 1),
      turn = new Quaternion().setFromEuler(new Euler(0, 0, Math.atan2(b.y - a.y, b.x - a.x)));
     d.add(
      plane,
      [x + (a.x + b.x) / 2, (a.y + b.y) / 2, dormers.out + 0.065],
      0xd8d6d0,
      'solid',
      [a.distanceTo(b), 0.035, 1],
      turn
     );
    }
   }
  });

  // A quarter round under a slab: rounded below and to the front.
  const quarter = new CylinderGeometry(1, 1, 1, 6, 1, false, -Math.PI / 2, Math.PI / 2),
   sideways = new Quaternion().setFromEuler(new Euler(0, 0, Math.PI / 2));

  function balcony(left: number, right: number, y: number, top: number, consoles = [left + 0.35, right - 0.35]) {
   const w = right - left,
    mid = (left + right) / 2,
    h = top - y;
   k.box([mid, y - 0.1, 0.4], [w, 0.2, 0.8], weathered);
   k.box([mid, top - 0.03, 0.76], [w, 0.06, 0.06], iron);
   // Flat corner posts hold the handrail up from afar.
   for (const x of [left + 0.03, right - 0.03]) flat(x, y + h / 2, 0.76, 0.06, h, iron);
   near(d => {
    d.box([mid, y + 0.1, 0.76], [w, 0.06, 0.06], iron);
    for (const x of [left + 0.03, right - 0.03]) {
     d.box([x, y + h / 2, 0.76], [0.06, h, 0.06], iron);
     for (const level of [y + 0.1, top - 0.03]) d.box([x, level, 0.39], [0.05, 0.05, 0.74], iron);
     for (const z of [0.2, 0.38, 0.56]) d.box([x, y + h / 2, z], [0.03, h, 0.03], iron);
    }
    const n = Math.round(w / 0.32),
     step = (w - 0.06) / n,
     loop = new RingGeometry(0.43, 0.51, 10);
    for (let i = 0; i < n; i++) {
     const x = left + 0.03 + i * step;
     if (i) d.add(plane, [x, y + h / 2, 0.76], iron, 'solid', [0.032, h, 1]);
     for (const dy of [0.25, 0.75])
      d.add(loop, [x + step / 2, y + 0.1 + dy * (h - 0.13), 0.77], iron, 'solid', [step, (h - 0.13) / 2, 1]);
    }
    for (const x of consoles) d.add(quarter, [x, y - 0.2, 0.05], stone, 'solid', [0.36, 0.2, 0.68], sideways);
   });
  }
  balcony(0.1, 2.15, 8.9, 10);
  balcony(6.8, 8.9, 8.9, 10);
  balcony(2.05, 6.8, 12.45, 13.6, [2.7, 4.1, 4.9, 6.3]);
  balcony(1.95, 6.8, 15.7, 16.9, [2.7, 4.1, 4.9, 6.3]);
 }
};

export const place = sheetPlace(sheet);
