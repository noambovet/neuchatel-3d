import {sheetPlace, type Sheet} from './shared/sheet';

// The surveyed street front of number 13, one wall with number 15 beside it.
// Openings and levels are read off a photograph; colours and projections are
// estimates. See docs/places/moulins13.md.
const plum = 0x592440,
 brown = 0x3a2420,
 pipe = 0x54423a,
 length = Math.hypot(1.4, 3.51);

export const sheet: Sheet = {
 survey: '618C9972',
 target: [-22.06, 15.0, -190.62],
 // The surrounds take the wall's colour: the openings are cut into plain ashlar.
 colours: {wall: 0xc4a876, stone: 0xc4a876, shutter: 0x6a4c46, roof: 0x6f5045, frame: 0xe8e2cf, foot: 0xb4ad9c},
 walls: [
  {
   left: [-21.36, -188.86],
   right: [-22.76, -192.37],
   wall: [6.1, 22.95],
   foot: [6.1, 6.75],
   bays: [0.98, 2.84],
   rows: [
    {y: 10.6, w: 0.95, h: 1.56, leaf: 0.4},
    {y: 13.6, w: 0.95, h: 1.66, leaf: 0.4},
    {y: 16.36, w: 0.95, h: 1.45, leaf: 0.4},
    {y: 18.75, w: 0.95, h: 1.4, leaf: 0.4},
    {y: 21.2, w: 0.95, h: 1.3, leaf: 0.4}
   ],
   shut: [[1, 2]],
   shops: [{at: 1.85, w: 3.0, from: 6.6, to: 8.95, frame: brown}]
  }
 ],
 extra(k, _, near) {
  // Bands and eaves stop at both ends: the sheet's own would run past the
  // joint and stick out of the taller front of number 15.
  const course = (y: number, h: number, z: number, d: number, colour: number) =>
   k.box([length / 2, y, z], [length, h, d], colour);
  for (const y of [9.72, 12.5, 15.35, 17.78]) course(y, 0.16, 0.1, 0.32, sheet.colours.stone);
  course(22.83, 0.3, 0.14, 0.4, sheet.colours.stone);
  course(23.08, 0.16, 0.2, 0.4, sheet.colours.roof);
  // The shop's board, flat on the wall above the opening.
  k.box([1.82, 9.25, 0.045], [2.95, 0.6, 0.05], plum);
  // Small panels across the foot of the two lowest windows.
  for (const x of [0.98, 2.84]) k.box([x, 10.02, 0.25], [1, 0.4, 0.1], plum);
  near(d => {
   // The two uprights of the shop front.
   for (const x of [0.65, 1.5]) d.box([x, 7.75, 0.29], [0.07, 2.3, 0.06], brown);
   // The downpipe, clear of the open shutters, on brackets between the rows.
   d.box([0.07, 14.52, 0.35], [0.1, 16.84, 0.1], pipe);
   for (const y of [9.3, 12.1, 14.9, 17.45, 20, 22.35]) d.box([0.07, y, 0.16], [0.12, 0.05, 0.28], pipe);
  });
 }
};

export const place = sheetPlace(sheet);
