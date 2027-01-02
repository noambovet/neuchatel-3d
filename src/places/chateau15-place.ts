import {CircleGeometry, PlaneGeometry, Shape, ShapeGeometry} from 'three';
import {iron, type Kit, type P} from './shared/kit';
import {paintOffset, sheetPlace, type Sheet} from './shared/sheet';

// North front and the gable above no. 13. Wall ends from swissBUILDINGS3D, the
// rest read from photographs and estimated. The door bay is a wall of its own.
// See docs/places/chateau15.md.
const mid = {y: 29.27, w: 1.2, h: 1.95, leaf: 0.62, bars: 3};
const top = {y: 32.15, w: 1.2, h: 1.4, leaf: 0.62, bars: 2};
const eaves = {y: 33.3, out: 0.45};
// Flat bands that the windows stand on, by the height of their middle.
const bands = [24.855, 28.075, 31.235];
const wood = 0x9a6428,
 panel = 0x80511f,
 pink = 0xd9a296,
 brown = 0x4a3630,
 dark = 0x2b2725;

export const sheet: Sheet = {
 survey: '43BD2DC2',
 target: [-114.2, 28.5, -127.7],
 colours: {wall: 0xd09b74, stone: 0xbc9254, shutter: 0x7c7e72, roof: 0x4a3a34, frame: 0xe8e4d8, foot: 0x8b8a7b},
 walls: [
  {
   left: [-110.77, -129.89],
   right: [-115.41, -126.94],
   wall: [23.2, 33.45],
   foot: [23.2, 24.48],
   eaves,
   bays: [1.3, 4.22],
   rows: [{y: 26.08, w: 1.2, h: 1.95, leaf: 0.62, bars: 3}, mid, top],
   shut: [[0, 0]]
  },
  {
   left: [-115.41, -126.94],
   right: [-117.58, -125.55],
   wall: [23.2, 33.45],
   foot: [23.2, 24.48],
   eaves,
   bays: [1.29],
   rows: [mid, top]
  },
  // The plain gable that rises above the roof of no. 13.
  {
   left: [-107.79, -126.39],
   right: [-110.77, -129.89],
   wall: [29.1, 33.4],
   colour: pink
  }
 ],
 // x is the distance from the left end of each wall.
 extra(k, wall, near) {
  const {stone, frame} = sheet.colours;
  if (wall === 2) {
   // The rest of the gable, up to its slopes, and two small vents.
   k.add(gable, [0, 0, paintOffset], pink);
   near(d => {
    for (const x of [3.4, 4]) flat(d, [x, 31.8, paintOffset + 0.01], 0.18, 0.14, dark);
   });
   return;
  }
  const length = wall ? 2.58 : 5.5;
  // The lowest band stops at the door surround.
  for (const y of bands) {
   const [from, to] = wall && y === bands[0] ? [-0.09, 1] : [-0.09, length + 0.09];
   k.box([(from + to) / 2, y, -0.005], [to - from, 0.25, 0.19], stone);
  }
  // Toothed moulding under the eaves.
  near(d => {
   for (let x = 0.15; x < length; x += 0.3) d.box([x, 33.06, 0.25], [0.15, 0.12, 0.26], stone);
  });
  if (wall) {
   // The door with its top light, and one step down to the street.
   k.box([1.625, 25.88, 0.1], [1.25, 2.66, 0.18], stone);
   flat(k, [1.6, 25.58, 0.195], 1, 2, wood);
   flat(k, [1.6, 26.88, 0.196], 1, 0.44, 0x1f2a2e);
   k.box([1.75, 23.99, 0.225], [1.3, 1.18, 0.45], 0xaaa59d);
   near(d => {
    flat(d, [1.6, 27.25, 0.2], 0.3, 0.2, frame);
    d.box([1.6, 26.62, 0.2], [1, 0.08, 0.04], wood);
    flat(d, [1.6, 25.1, 0.2], 0.66, 0.7, panel);
    flat(d, [1.6, 26.02, 0.2], 0.66, 0.86, panel);
   });
   return;
  }
  near(d => {
   // The downpipe ends below the eaves of no. 13, clear of the shutters.
   d.box([-0.04, 31.575, 0.25], [0.1, 3.15, 0.12], brown);
   // The cellar: a low door, an arched grille and a small vent.
   flat(d, [1.65, 23.875, 0.13], 0.5, 0.95, 0x3a2a20);
   flat(d, [4.4, 24.3, 0.13], 0.6, 0.2, dark);
   d.add(half, [4.4, 24.4, 0.13], dark, 'solid', [0.3, 0.2, 1]);
   for (const x of [4.25, 4.4, 4.55]) d.box([x, 24.37, 0.15], [0.025, 0.34, 0.02], iron);
   flat(d, [3.5, 24.22, 0.13], 0.2, 0.14, dark);
  });
 }
};

const plane = new PlaneGeometry(),
 half = new CircleGeometry(1, 8, 0, Math.PI);
const flat = (k: Kit, p: P, w: number, h: number, colour: number) => k.add(plane, p, colour, 'solid', [w, h, 1]);

// In the gable wall's coordinates: above its painted rectangle and along the
// roof of no. 13, as far as the two roofs meet.
const outline = new Shape();
outline.moveTo(4.6, 33.4);
outline.lineTo(0, 33.4);
outline.lineTo(0, 32.86);
outline.lineTo(-2.67, 35.7);
outline.lineTo(0.6, 37.03);
const gable = new ShapeGeometry(outline);

export const place = sheetPlace(sheet);
