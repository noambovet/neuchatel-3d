import {BoxGeometry, ExtrudeGeometry, PlaneGeometry, Shape, ShapeGeometry} from 'three';
import {glass, type Kit} from './shared/kit';
import {sheetPlace, type Sheet} from './shared/sheet';

// Surveyed walls and roof edge. Openings from Rue des Usines, see docs/places/battieux2.md.
const bays = [1.97, 3.1, 4.22, 6.05, 7.2, 8.34, 10.18, 11.31, 12.44];
const ground = [2.95, 7.1, 11.3],
 upper = [3.07, 7.14, 11.28];
const colours = {wall: 0xe3e2dc, stone: 0xaaa79d, shutter: 0xc2cfda, roof: 0xd8d6cc, frame: 0xeceae4, foot: 0xb9b8b1};
const plane = new PlaneGeometry(),
 edges = new BoxGeometry();
edges.setIndex(Array.from(edges.index!.array).slice(0, 24));

function panel(k: Kit, x: number, w: number, from: number, to: number, z: number, colour: number) {
 k.add(plane, [x, (from + to) / 2, z], colour, 'solid', [w, to - from, 1]);
}

function arch(w: number, bottom: number, spring: number, crown: number) {
 const s = new Shape();
 s.moveTo(-w / 2, bottom);
 s.lineTo(w / 2, bottom);
 s.absellipse(0, spring, w / 2, crown - spring, 0, Math.PI, false, 0);
 return new ShapeGeometry(s, 4);
}

function detail(light: boolean): NonNullable<Sheet['extra']> {
 return (k, wall, near) => {
  // Only the front faces of shallow courses are needed at distance.
  function lip(length: number, from: number, to: number, depth: number, colour: number) {
   panel(k, length / 2, length, from, to, depth, colour);
   near(d => d.add(edges, [length / 2, (from + to) / 2, depth / 2], colour, 'solid', [length, to - from, depth]));
  }
  if (wall) {
   lip(Math.hypot(8.68, 8.61), 33.25, 33.51, 0.15, colours.roof);
   panel(k, 0.225, 0.45, 18.2, 33.2, 0.04, 0x8f9088);
   return;
  }
  for (const [from, to, depth] of [
   [17.5, 17.78, 0.35],
   [26.95, 27.17, 0.4]
  ]) {
   if (light) lip(14.22, from, to, depth, 0x8c8a82);
   else k.box([7.11, (from + to) / 2, depth / 2], [14.22, to - from, depth], 0x8c8a82);
  }
  lip(14.37, 33.25, 33.51, 0.4, colours.roof);

  // One sheet of glass per bay, divided into three panes by opaque spandrels.
  let left = 0;
  for (const x of bays) {
   panel(k, x, 0.9, 17.83, 26.33, 0.05, glass);
   const right = x - 0.45;
   near(d => {
    d.box([(left + right) / 2, 22.35, 0.1], [right - left, 9.2, 0.2], colours.wall);
    d.box([x, 26.8, 0.1], [0.9, 0.3, 0.2], colours.wall);
    for (const [bottom, top] of [
     [17.83, 20.03],
     [21.13, 23.4],
     [24.57, 26.33]
    ]) {
     for (const dx of [-0.42, 0.42]) panel(d, x + dx, 0.06, bottom, top, 0.08, colours.frame);
     for (const y of [bottom, top - 0.06]) panel(d, x, 0.78, y, y + 0.06, 0.08, colours.frame);
    }
    for (const y of [19.45, 22.87]) panel(d, x, 0.78, y - 0.04, y + 0.04, 0.08, colours.frame);
    panel(d, x, 0.9, 26.35, 26.63, 0.16, 0xcfd1d0);
    panel(d, x, 0.9, 26.27, 26.35, 0.16, 0x55585c);
   });
   left = x + 0.45;
   for (const [bottom, top, colour] of [
    [20.03, 21.13, 0xc2cfda],
    [23.4, 24.57, 0xcbd4da]
   ]) {
    panel(k, x, 0.9, bottom, top, 0.14, colour);
    near(d => d.add(edges, [x, (bottom + top) / 2, 0.09], colour, 'solid', [0.9, top - bottom, 0.1]));
   }
  }
  near(d => d.box([(left + 14.22) / 2, 22.35, 0.1], [14.22 - left, 9.2, 0.2], colours.wall));

  const lowerGlass = arch(2.3, 15.02, 16.1, 16.66),
   upperGlass = arch(3.28, 28.1, 28.95, 29.87);
  for (const x of ground) {
   if (light) panel(k, x, 2.3, 15.02, 16.5, 0.08, glass);
   else k.add(lowerGlass, [x, 0, 0.08], glass);
  }
  for (const x of upper) {
   if (light) panel(k, x, 3.28, 28.1, 29.65, 0.08, glass);
   else k.add(upperGlass, [x, 0, 0.08], glass);
  }
  near(d => {
   // Bring the render forward around the openings, leaving the rings 10 cm behind it.
   const render = new Shape();
   render.moveTo(0, 14.9);
   for (const x of ground) {
    render.lineTo(x - 1.5, 14.9);
    render.absellipse(x, 16.1, 1.5, 1, Math.PI, 0, true, 0);
    render.lineTo(x + 1.5, 14.9);
   }
   render.lineTo(14.22, 14.9);
   render.lineTo(14.22, 17.5);
   render.lineTo(0, 17.5);
   d.add(new ExtrudeGeometry(render, {depth: 0.1, bevelEnabled: false, curveSegments: 4}), [0, 0, 0.04], colours.wall);
   const ring = arch(3, 14.9, 16.1, 17.1),
    lowerFrame = arch(2.44, 14.95, 16.1, 16.73);
   for (const x of ground) {
    d.add(ring, [x, 0, 0.04], colours.wall);
    d.add(lowerFrame, [x, 0, 0.06], colours.frame);
    panel(d, x, 2.3, 16.035, 16.105, 0.1, colours.frame);
    for (const dx of [-0.42, 0.42]) panel(d, x + dx, 0.06, 15.02, 16.07, 0.11, colours.frame);
   }
   const upperFrame = arch(3.4, 28.1, 28.95, 29.93);
   for (const x of upper) {
    d.add(upperFrame, [x, 0, 0.06], colours.frame);
    panel(d, x, 3.28, 28.1, 28.16, 0.1, colours.frame);
    panel(d, x, 3.26, 28.965, 29.035, 0.1, colours.frame);
    const top = 28.95 + 0.92 * Math.sqrt(1 - (0.64 / 1.64) ** 2);
    for (const dx of [-0.64, 0.64]) panel(d, x + dx, 0.06, 28.1, top, 0.11, colours.frame);
   }
  });
  for (const x of [2.23, 3.9, 6.3, 7.97, 10.42, 12.09]) {
   panel(k, x, 1.19, 31.47, 32.64, 0.07, glass);
   near(d => panel(d, x, 1.31, 31.41, 32.7, 0.05, colours.frame));
  }
  near(d => {
   for (const [a, b] of [
    [1.13, 4.46],
    [5.32, 8.57],
    [9.48, 12.77]
   ])
    d.box([(a + b) / 2, 31.375, 0.1], [b - a, 0.15, 0.24], 0xd0cfc8);
   for (const [a, b] of [
    [0.14, 1.13],
    [4.48, 5.37],
    [8.63, 9.52],
    [12.81, 13.72]
   ]) {
    d.box([(a + b) / 2, 32.05, 0.06], [b - a, 2.3, 0.08], colours.wall);
    for (let i = 0; i < 5; i++) d.box([a + ((i + 0.5) * (b - a)) / 5, 33.1, 0.13], [0.1, 0.2, 0.08], colours.wall);
   }
  });
 };
}

export const sheet: Sheet = {
 survey: '4D572453',
 target: [-1937.44, 23.2, 837.12],
 colours,
 walls: [
  {
   left: [-1932.94, 842.62],
   right: [-1941.94, 831.62],
   wall: [12.76, 33.51],
   foot: [12.76, 14.9]
  },
  {left: [-1941.94, 831.62], right: [-1950.62, 840.23], wall: [12.62, 33.51], colour: 0xd6d5cf}
 ],
 extra: detail(false)
};

export const place = {...sheetPlace(sheet), light: sheetPlace({...sheet, extra: detail(true)}).light};
