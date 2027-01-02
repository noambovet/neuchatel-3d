import {ExtrudeGeometry, Matrix4, PlaneGeometry, Shape, ShapeGeometry} from 'three';
import {unitBox} from './shared/batch';
import {glass, iron, type Kit} from './shared/kit';
import {paintOffset, sheetPlace, type Sheet, type Wall} from './shared/sheet';

// The upper course joins the sills, so draw it in extra where a frame can overlap it.
const shared: Pick<Wall, 'wall' | 'foot' | 'bands'> = {
 wall: [5.9, 14.55],
 foot: [5.9, 7.93],
 bands: [11.13]
};
const colours = {wall: 0xc6dfd6, stone: 0xe6dcc3, shutter: 0x673f3b, roof: 0x5f5254, frame: 0xeeebe2, foot: 0xaeaaa2};
const boards = 0xb8a68e,
 bracket = 0xd8c6ac,
 plane = new PlaneGeometry();

function rows(w: number, leaf: number) {
 return [
  {y: 9.57, w, h: 1.55, rise: 0.2, leaf},
  {y: 12.39, w, h: 1.48, rise: 0.2, leaf}
 ];
}

function arch(width: number, bottom: number, spring: number, rise: number, steps: number) {
 const s = new Shape(),
  r = width / 2;
 s.moveTo(-r, bottom);
 s.lineTo(r, bottom);
 s.absellipse(0, spring, r, rise, 0, Math.PI, false, 0);
 return new ShapeGeometry(s, steps);
}

// Keep the flat face at every distance. Only the return to the wall needs depth up close.
function backing(face: ShapeGeometry, depth: number) {
 const {shapes, curveSegments} = face.parameters;
 return new ExtrudeGeometry(shapes, {curveSegments, depth: depth - 0.001, bevelEnabled: false});
}

// Each pair of digits is a point on a 4 by 6 grid, read from the bottom left.
function inscription(d: Kit) {
 const glyphs: Record<string, string> = {
  M: '0006234640',
  A: '002640 1333',
  I: '0646 2620 0040',
  S: '46160504133342413000',
  O: '103041453616050110',
  N: '00064046',
  E: '46060040 0333',
  X: '0640 0046',
  P: '00063645443303',
  G: '45361605011030414323',
  V: '062046',
  '1': '052620 0040',
  '8': '13334445361605041302011030414233',
  '9': '001030414536160504133344',
  '6': '463616050110304142331302'
 };
 function line(text: string, y: number, width: number, height: number) {
  const stroke = 0.024,
   sx = (width - stroke) / (text.length * 6 - 2);
  for (const [i, letter] of [...text].entries()) {
   if (letter === ' ') continue;
   const paths = letter === 'É' ? glyphs.E + ' 2738' : letter === 'È' ? glyphs.E + ' 1827' : glyphs[letter];
   const sy = (height - stroke) / (letter === 'É' || letter === 'È' ? 7.5 : 6);
   for (const path of paths.split(' ')) {
    for (let j = 2; j < path.length; j += 2) {
     const x = Number(path[j - 2]),
      h = Number(path[j - 1]),
      dx = (Number(path[j]) - x) * sx,
      dy = (Number(path[j + 1]) - h) * sy;
     const segment = plane
      .clone()
      .scale(Math.hypot(dx, dy) + stroke, stroke, 1)
      .rotateZ(Math.atan2(dy, dx));
     d.add(
      segment,
      [4.22 - (width - stroke) / 2 + (i * 6 + x) * sx + dx / 2, y + (h - 3) * sy + dy / 2, 0.04],
      0x4a3a30
     );
    }
   }
  }
 }
 line('MAISON EXPOSÉE', 13.65, 2.45, 0.22);
 line('A', 13.26, 0.14, 0.14);
 line('GENÈVE', 12.95, 1.55, 0.25);
 line('EN', 12.64, 0.34, 0.18);
 line('1896', 12.35, 0.8, 0.22);
}

export const sheet: Sheet = {
 survey: '329B4FBD',
 target: [-1706.85, 11, 909.68],
 colours,
 walls: [
  {
   ...shared,
   left: [-1709.3, 913.2],
   right: [-1704.4, 906.15],
   bays: [2.1, 6.2],
   rows: rows(0.95, 0.58)
  },
  {
   ...shared,
   left: [-1704.4, 906.15],
   right: [-1712.24, 900.69],
   bays: [2.58],
   rows: rows(1, 0.6)
  }
 ],
 extra(k, wall, near) {
  const length = wall ? 9.55 : 8.59;
  k.box([length / 2, 11.54, 0.12], [length + 0.18, 0.16, 0.28], colours.stone);
  for (const y of [13.89, 14.26]) k.add(plane, [length / 2, y, 0.06], colours.stone, 'solid', [length + 0.12, 0.18, 1]);

  const surround = arch(1.15, 7.25, 8, 0.19, 2),
   pane = arch(0.88, 7.37, 7.72, 0.19, 2);
  for (const x of wall ? [2.58] : [2.1, 6.17]) {
   k.add(surround, [x, 0, 0.16], 0xc9cac4);
   k.add(pane, [x, 0, 0.18], glass, 'glass');
   near(d => {
    d.add(backing(surround, 0.16), [x, 0, 0], 0xc9cac4);
    d.box([x, 7.64, 0.2], [0.035, 0.54, 0.03], iron);
   });
  }
  near(d => {
   const visible = wall ? 5.5 : length;
   for (const [i, y] of [6.44, 6.88, 7.26].entries()) {
    d.box([visible / 2, y, 0.13], [visible, 0.018, 0.01], 0x827f79);
    for (let x = i % 2 ? 0.4 : 0.85; x < visible; x += 0.85 + 0.17 * Math.sin(5 * x))
     d.box([x, y + 0.19, 0.13], [0.018, 0.36, 0.01], 0x827f79);
   }
  });
  if (wall) {
   // The surveyed outer corner uphill is 9.94 m along the side.
   const span = 9.94 + 0.8,
    mid = span / 2 - 0.8;
   const pitch = new Matrix4().makeShear(0, 0, 0, 0, 0, -0.55 / 0.95);
   const eave = unitBox.clone().scale(span, 0.36, 0.95).applyMatrix4(pitch);
   k.add(eave, [mid, 14.575 - 0.18, 0.475], boards);
   k.box([mid, 14.24, 0.99], [span, 0.12, 0.12], boards);
   near(d => {
    const rafter = unitBox.clone().scale(0.14, 0.18, 0.95).applyMatrix4(pitch);
    for (let x = 0.28; x < 5.5; x += 0.9) d.add(rafter, [x, 14.15, 0.475], boards);
   });
   return;
  }

  const gable = new Shape();
  gable.moveTo(0, 14.55);
  gable.lineTo(8.59, 14.55);
  gable.lineTo(4.19, 17.27);
  k.add(new ShapeGeometry(gable), [0, 0, paintOffset], colours.wall);

  const stone = arch(0.9, 14.31, 15.12, 0.48, 3),
   attic = arch(0.5, 14.42, 15.12, 0.25, 3);
  for (const x of [3.55, 5.03]) {
   k.add(stone, [x, 0, paintOffset + 0.08], colours.stone);
   k.add(attic, [x, 0, 0.12], glass, 'glass');
   near(d => {
    d.add(backing(stone, 0.08), [x, 0, paintOffset], colours.stone);
    d.box([x, 14.31, 0.15], [0.9, 0.16, 0.28], colours.stone);
   });
  }

  // Shear the fascia to keep the ends vertical. The boarding tapers down to the tiles.
  for (const side of [-1, 1]) {
   const board = unitBox
    .clone()
    .scale(5.25, 0.33, 0.08)
    .applyMatrix4(new Matrix4().makeShear((-side * 3.52) / 5.25, 0, 0, 0, 0, 0));
   k.add(board, [4.3 + side * 2.625, 16.12 - 0.165, 0.76], colours.roof);
   const soffit = new Shape();
   soffit.moveTo(4.3, 17.55);
   soffit.lineTo(4.3 + side * 5.25, 14.03);
   soffit.lineTo(4.3 + side * 5.25, 13.97);
   soffit.lineTo(4.19, 17.29);
   k.add(new ExtrudeGeometry(soffit, {depth: 0.75, bevelEnabled: false}), [0, 0, 0], boards);
  }
  near(d => {
   for (const [x, top, foot] of [
    [0.15, 14.7, 13.9],
    [2.25, 16, 15],
    [4.27, 17.3, 16.45],
    [6.25, 16, 15],
    [8.35, 14.7, 13.9]
   ]) {
    d.box([x, top - 0.09, 0.4], [0.18, 0.18, 0.8], bracket);
    const rise = top - 0.12 - foot;
    const strut = unitBox.clone().scale(0.12, 0.12, Math.hypot(rise, 0.7)).rotateX(-Math.atan2(rise, 0.7));
    d.add(strut, [x, foot + rise / 2, 0.37], bracket);
   }
   d.box([4.21, 10.9, 0.05], [0.2, 0.25, 0.08], 0x234675);
   inscription(d);
  });
 }
};

export const place = sheetPlace(sheet);
