import {PlaneGeometry} from 'three';
import {glass, iron, type Kit} from './shared/kit';
import {sheetPlace, type Sheet} from './shared/sheet';

// South-south-west front and east side on the swissBUILDINGS3D walls. Front
// openings, lettering and roof box are measured from the author's private
// photographs. The ground floor, depths, colours, pipes and the far end of the
// east side are estimates. See docs/places/balance4.md.
const white = 0xf0e6cc,
 stone = 0xe6e1d2,
 trim = 0xf6f3ea,
 frame = 0x3f4442;
const front = [2.15, 3.95, 5.75, 7.55, 9.35];
// The first five are read from a photograph, the last five are estimated.
const east = [3.7, 5.2, 7.05, 9.35, 10.85, 13.1, 14.9, 17.2, 19.4, 21.5];
const win = {w: 1.08, h: 1.58, leaf: 0, bars: 0};
const heights = [10.05, 12.75, 15.4, 18.05];
const levels = {
 wall: [5.1, 19.45] as [number, number],
 ground: [5.1, 9.15] as [number, number],
 foot: [5.1, 6.2] as [number, number],
 eaves: {y: 19.25, out: 0.6}
};
type Near = (fn: (d: Kit) => void) => void;

const plane = new PlaneGeometry();
// The 40 windows and 10 openings of the east side. Only their glass is always
// drawn, to keep the house light. The pale frames hardly show from afar.
function eastSide(k: Kit, near: Near) {
 // `rim` is what the frame adds to the glass, across and up.
 const pane = (x: number, y: number, w: number, h: number, rim: [number, number], lit = false) => {
  k.add(plane, [x, y, 0.225], glass, lit ? 'pane' : 'glass', [w, h, 1]);
  near(d => {
   d.box([x, y, 0.14], [w + rim[0], h + rim[1], 0.13], stone);
   d.box([x, y - h / 2 - 0.1, 0.24], [w + 0.42, 0.12, 0.18], stone);
   for (const dx of [-w / 2 + 0.03, 0, w / 2 - 0.03]) d.box([x + dx, y, 0.24], [0.06, h, 0.03], frame);
  });
 };
 for (const [b, x] of east.entries()) {
  for (const [r, y] of heights.entries()) pane(x, y, win.w, win.h, [0.34, 0.28], (b * 3 + r * 2 + 1) % 5 === 0);
  // Estimated ground openings, 7.2 to 8.1.
  pane(x, 7.65, 0.94, 0.74, [0.16, 0.16]);
 }
}

// A white box dormer. Its foot is sunk in the surveyed roof.
function roofBox(k: Kit, near: Near, from: number, to: number, windows: number[]) {
 const mid = (from + to) / 2;
 k.box([mid, 20.75, -1.1], [to - from, 2.5, 2.4], white);
 k.box([mid, 21.97, -1.035], [to - from + 0.24, 0.14, 2.63], trim);
 for (const x of windows) k.box([x, 20.55, 0.11], [0.95, 1.6, 0.04], glass);
 near(d => {
  for (const x of windows) d.box([x, 20.55, 0.14], [0.05, 1.6, 0.03], frame);
 });
}
// The terrace in front of it: solid white piers and an iron rail.
function terrace(k: Kit, near: Near, piers: number[], from: number, to: number) {
 for (const x of piers) k.box([x, 20, 0.2], [0.45, 1.1, 0.4], trim);
 for (const y of [19.65, 20.45]) k.box([(from + to) / 2, y, 0.38], [to - from, 0.05, 0.04], iron);
 near(d => {
  for (let x = from + 0.15; x < to; x += 0.22) d.box([x, 20.025, 0.38], [0.025, 0.85, 0.025], iron);
 });
}

export const sheet: Sheet = {
 survey: 'C74F56FF',
 target: [-137.0, 13.0, 12.6],
 // Only the eaves strip uses the roof colour here: it is a cream cornice.
 colours: {wall: white, stone, shutter: 0x6b675e, roof: 0xf0e8d4, frame, foot: 0xb4b0a6},
 walls: [
  {
   ...levels,
   left: [-142.41, 10.16],
   right: [-131.68, 15.04],
   bays: front,
   rows: heights.map(y => ({...win, y, guard: true})),
   // Estimated: mostly hidden by a hedge.
   shops: front.map(at => ({at, w: 1.1, from: 6.2, to: 8.1}))
  },
  // The east side. eastSide() draws its openings.
  {...levels, left: [-131.68, 15.04], right: [-122.21, -6.03]}
 ],
 extra(k, wall, near) {
  if (wall) {
   eastSide(k, near);
   // Estimated right end of the box and of its rail.
   roofBox(k, near, 4.3, 12.5, [5.2, 7.05, 9.35, 10.85]);
   terrace(k, near, [5], 5.22, 12.5);
   return;
  }
  // Four words of lettering between the two upper floors: left, right and
  // number of letters. A thin strip stands for each word from afar.
  for (const [from, to, letters] of [
   [1.76, 2.92, 6],
   [3.09, 5.12, 9],
   [5.32, 7.7, 11],
   [7.89, 9.79, 9]
  ]) {
   k.box([(from + to) / 2, 16.72, 0.03], [to - from, 0.18, 0.03], 0x8a7c74);
   near(d => {
    const step = (to - from) / letters;
    for (let i = 0; i < letters; i++)
     d.box([from + (i + 0.5) * step, 16.72, 0.055], [step * 0.68, 0.28, 0.03], 0x4a3a44);
   });
  }
  roofBox(k, near, 2.85, 8.65, [3.95, 5.75, 7.55]);
  terrace(k, near, [3.33, 8.5], 3.55, 8.28);
  // Two downpipes, copper brown on the left and cream on the right.
  near(d => {
   d.box([0.5, 12.05, 0.1], [0.09, 13.9, 0.09], 0x9a6a48);
   d.box([11.65, 12.05, 0.1], [0.09, 13.9, 0.09], 0xe8dfc8);
  });
 }
};

export const place = sheetPlace(sheet);
