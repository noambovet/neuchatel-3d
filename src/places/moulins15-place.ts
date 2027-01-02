import {sheetPlace, type Sheet} from './shared/sheet';

// The surveyed street front of number 15, one wall with number 13 beside it.
// Openings and levels are read off photographs; colours and projections are
// estimates. See docs/places/moulins15.md.
const bays = [1.08, 3.1, 5.12, 7.14, 9.15],
 length = Math.hypot(3.81, 9.62),
 white = 0xe8e2cf,
 slate = 0x232a30,
 weathered = 0x6f6248,
 canvas = 0x8f9496,
 pipe = 0x40383a;

export const sheet: Sheet = {
 survey: 'C63E8250',
 target: [-24.67, 15.6, -197.18],
 // The surrounds take the wall's colour: the openings are cut into plain ashlar.
 colours: {wall: 0xc4a876, stone: 0xc4a876, shutter: 0x8a3038, roof: 0x6f5045, frame: white, foot: 0xb4ad9c},
 walls: [
  {
   left: [-22.76, -192.37],
   right: [-26.57, -201.99],
   wall: [6.1, 24.69],
   foot: [6.1, 7.0],
   bays,
   rows: [
    {y: 10.98, w: 1.0, h: 1.8, leaf: 0.45},
    {y: 14.05, w: 1.0, h: 1.82, leaf: 0.45},
    {y: 17.05, w: 1.0, h: 1.6, leaf: 0.45},
    {y: 19.9, w: 1.0, h: 1.6, leaf: 0.45},
    {y: 22.55, w: 1.0, h: 1.5, leaf: 0.45}
   ],
   shut: [
    [3, 0],
    [4, 0],
    [0, 1],
    [0, 2],
    [3, 2],
    [4, 4]
   ],
   shops: [
    {at: 0.95, w: 1.05, from: 6.65, to: 8.95, frame: slate},
    {at: 4.08, w: 3.55, from: 7.05, to: 8.95, frame: slate},
    {at: 8.2, w: 3.3, from: 7.05, to: 8.95, frame: slate}
   ]
  }
 ],
 extra(k, _, near) {
  const {stone, roof} = sheet.colours;
  // Bands and mouldings stop at both ends, so that nothing runs past the
  // joint with number 13.
  const course = (y: number, h: number, z: number, d: number, colour: number) =>
   k.box([length / 2, y, z], [length, h, d], colour);
  // The cornice over the shops, then the two bands.
  course(9.15, 0.25, 0.06, 0.32, stone);
  for (const y of [9.8, 16]) course(y, 0.16, 0.1, 0.32, stone);
  // A string course over the top windows, and the deep eaves cornice with its
  // gutter and the edge of the roof.
  course(24.2, 0.08, 0.01, 0.12, stone);
  course(24.48, 0.16, 0.13, 0.38, stone);
  course(24.655, 0.19, 0.23, 0.64, stone);
  course(24.8, 0.1, 0.18, 0.56, roof);
  course(24.79, 0.1, 0.52, 0.12, 0x3b302e);
  // Weathered stone ledges over the first-floor windows.
  for (const x of bays) k.box([x, 12.35, 0.15], [1.4, 0.18, 0.3], weathered);
  // The rolled awning, in two lengths with the downpipe between them.
  for (const [from, to] of [
   [2, 6.1],
   [6.25, 10.3]
  ])
   k.box([(from + to) / 2, 9.6, 0.3], [to - from, 0.16, 0.18], canvas);
  // The flat-topped attic dormer, set back behind the eaves.
  k.box([8.425, 25.845, -1.5], [3.45, 2.31, 1.8], 0x474142);
  k.box([8.425, 27.05, -1.46], [3.57, 0.1, 1.96], 0x2f2a2c);
  for (const x of [7.7, 9.15]) {
   k.box([x, 26.05, -0.59], [1, 0.94, 0.06], white);
   k.box([x, 26.05, -0.555], [0.86, 0.8, 0.02], 0x253a40, 'glass');
  }
  near(d => {
   for (const x of [7.7, 9.15]) d.box([x, 26.05, -0.535], [0.05, 0.8, 0.02], white);
   for (const x of bays) d.box([x, 12.23, 0.13], [1.3, 0.06, 0.24], weathered);
   // A low clear pane inside each of the three open first-floor windows.
   for (const x of bays.slice(0, 3)) d.box([x, 10.27, 0.25], [1, 0.35, 0.02], 0xb4c0ba);
   // One upright in each shop window, and the arms that hold the awning.
   for (const x of [4.3, 7]) d.box([x, 7.98, 0.29], [0.07, 1.86, 0.06], slate);
   for (const x of [2.1, 6, 6.35, 10.2]) d.box([x, 9.6, 0.12], [0.05, 0.05, 0.2], slate);
   // The downpipe: dark down to the shop band, bent at the top, pale below,
   // on brackets between the rows.
   d.box([6.15, 17.05, 0.37], [0.1, 14.7, 0.1], pipe);
   d.bar([6.15, 24.38, 0.37], [6.44, 24.62, 0.3], 0.05, pipe);
   d.box([6.15, 8.05, 0.37], [0.09, 3.3, 0.09], 0xb9b6ac);
   for (const y of [8.3, 12.75, 15.6, 18.5, 21.25, 23.75]) d.box([6.15, y, 0.17], [0.12, 0.05, 0.3], pipe);
  });
 }
};

export const place = sheetPlace(sheet);
