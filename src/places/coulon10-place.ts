import {PlaneGeometry} from 'three';
import {glass} from './shared/kit';
import type {Sheet} from './shared/sheet';
import {closeShutters, colours, outer, rows, terraced, trim, twin} from './coulon8-place';

const base = twin(3.97),
 bays = [1.5, 4.15, 6.8];
export const sheet: Sheet = {
 survey: '081BBCC5',
 target: [734.74, 12.5, -329.11],
 colours: {...colours, shutter: 0x7a4a2c},
 walls: [
  {...base, left: [737.64, -324.73], right: [733.135, -331.521], bays, rows, shut: [[1, 3]]},
  {
   ...base,
   left: [733.135, -331.521],
   right: [731.83, -333.49],
   bays: [1.3],
   rows: outer,
   shut: [[0, 2]]
  }
 ],
 extra(k, n, near) {
  if (n) return;
  trim(k, near, bays, 9.43, true);
  closeShutters(near, sheet);
  // The cream face is 60 cm behind the wall. The attic stands on the roof,
  // which is at 20.37 there, and covers the back.
  k.box([5.6, 20.975, -1.935], [8, 1.35, 2.43], 0x5a2a28);
  k.box([5.6, 20.975, -0.66], [8, 1.35, 0.12], 0xe6e0cf);
  k.box([5.6, 21.775, -1.875], [8.4, 0.25, 2.95], 0x4a2f28);
  const plane = new PlaneGeometry();
  for (const x of [2.35, 4.5, 6.65, 8.85]) {
   for (const side of [-1, 1]) k.add(plane, [x + side * 0.375, 20.975, -0.57], colours.stone, 'solid', [0.15, 1.35, 1]);
   k.add(plane, [x, 20.925, -0.585], glass, 'glass', [0.6, 0.95, 1]);
   near(d => d.box([x, 20.925, -0.575], [0.045, 0.95, 0.025], colours.frame));
  }
 }
};
export const place = terraced(sheet, 3.2, 7.6, 0.25);
