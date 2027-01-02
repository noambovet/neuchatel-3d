import * as THREE from 'three';
import type {Sample, Span} from './timing.ts';
import {puryPavilion} from '../../buildings/puryPavilion.ts';
import {firstYear} from '../era.ts';
import {type Finish, surface} from './finishes.ts';
import {hallesCorner} from '../streets/crossings.ts';

type Point = [number, number, number];
type Form = 'house' | 'hall' | 'tank' | 'shed' | 'school' | 'gate' | 'tower' | 'mazel' | 'shelter';

// Interpreted masses, not parcel boundaries. See docs/history-lost.md for observation windows.
// Local east, south, degrees north of east, length, depth, eaves, rise, first full year, retirement, form.
// Opening evidence matches the shader key: inferred (default), mapped or bounded, documented.
type Volume = [number, number, number, number, number, number, number, number, number, Form, (1 | 2 | 3)?];
// Standing when the timeline begins.
const before = firstYear - 1;
const volumes: Volume[] = [
 // See docs/history-1776-buildings.md. Retire inferred rows at the river works.
 // The castle gate of the model was built in 1775. The older gate stood at the same
 // place until that year. Its size is an estimate. See docs/history-1769.md.
 [-237, -94, 70, 8, 5, 10, 2.5, before, 1775, 'gate', 2],
 [-237, -94, 70, 9, 4, 9, 3, 1776, 1854, 'gate', 3],
 // Demolished in 1864 (Allanfranchini, entries 295 and 493).
 [37, -79, -4, 16, 8, 13, 6, before, 1864, 'mazel', 2],
 [20, -78, -7, 17, 10, 11, 4, before, 1843, 'house'],
 [20, -42, -6, 21, 6, 10, 3, before, 1843, 'house'],
 [19, -33, -6, 22, 10, 12, 4, before, 1843, 'house'],
 [...hallesCorner, 11, 4, before, 1843, 'house'],
 // Town gates drawn by Berthoud, with the years of their removal. Each stands across
 // today's street near the old wall. Places (about 10 m), sizes and roofs are estimates.
 // Hôpital gate without its tower, Saint-Maurice gate tower, Chavannes tower.
 // The Chavannes tower measured 9 by 10 m, and 18 m to the cornice (Allanfranchini,
 // entries 506 and 724). Which side faced the street is an estimate.
 [161, -169, -75, 8, 5, 8, 3, before, 1783, 'gate', 2],
 [200, -96, -58, 6, 6, 12, 6, before, 1783, 'gate', 2],
 [68, -278, -18, 9, 10, 18, 10, before, 1867, 'tower', 2],
 [27, 57, 66, 8, 3.5, 3, 1.5, 1902, 1912, 'shelter', 3],
 [470, -48, -57.6, 7, 4, 2.7, 1, 1842, 1890, 'shed', 3],
 [500, -53, 32.4, 28, 6, 3.5, 1.5, 1890, 1956, 'shed', 2],
 [923, -525, 54, 17, 14, 10, 4, 1817, 1930, 'house', 3],
 [937, -514, 24, 11, 7, 5, 2, 1817, 1930, 'house', 3],
 [908, -504, 54, 34, 16, 7, 3.5, 1859, 1930, 'hall', 3],
 // Gasworks. Plan positions are read on the 1935 and 1946 orthophotos (about 5 m), heights and
 // roofs are estimates from the oblique view of 29 July 1925 (about 2 m). See docs/history-lost.md.
 [1202, -663, 0, 25, 25, 10, 1, 1901, 1967, 'tank', 2],
 [1233, -715, 0, 16, 16, 10, 1, 1901, 1917, 'tank', 2],
 [1252, -725, 0, 16, 16, 10, 1, 1901, 1917, 'tank', 2],
 [1256, -725, 0, 18, 18, 11, 1, 1918, 1967, 'tank', 2],
 [1258, -671, 27, 44, 11, 6, 3, 1901, 1967, 'shed', 2],
 [1218, -687, -60, 38, 20, 10, 7, 1918, 1967, 'shed', 2],
 [1227, -719, 28, 28, 7, 7, 2, 1925, 1967, 'shed', 2],
 [1237, -700, 27, 22, 16, 6, 3, 1925, 1967, 'shed', 2],
 // Brickworks: round kiln with its chimney and three parallel drying sheds, as seen in 1925.
 // The first year is the 1885 map edition. The last is a modelling cutoff after the 1946
 // orthophoto, when the surveyed blocks start on the site. Both are estimates.
 // A shed without depth is the round kiln.
 [1421, -682, 0, 28, 0, 4, 4, 1885, 1947, 'shed', 2],
 [1427, -716, -13, 50, 9, 5, 2, 1885, 1947, 'shed', 2],
 [1425, -707, -13, 50, 9, 5, 2, 1885, 1947, 'shed', 2],
 [1429, -725, -13, 50, 9, 5, 2, 1885, 1947, 'shed', 2],
 // School: position from the 1946 orthophoto, four storeys and lantern confirmed in 1925.
 [1385, -834, 5, 56, 16, 15, 6, 1914, 2010, 'school', 3]
];

export function lost(height: Sample, formed: Sample, roof: boolean, pavilion?: Span): THREE.BufferGeometry {
 const positions: number[] = [],
  colors: number[] = [],
  times: number[] = [],
  facades: number[] = [],
  levels: number[] = [];
 function emit(
  points: Point[],
  color: THREE.Color,
  span: Span,
  end: number,
  level: number,
  openings: boolean,
  finish: Finish = 'plain'
 ) {
  for (let i = 2; i < points.length; i++)
   for (const p of [points[0], points[i - 1], points[i]]) {
    positions.push(...p);
    times.push(...span, end);
    levels.push(surface(level, finish));
    colors.push(color.r, color.g, color.b);
    if (!roof) facades.push(openings ? 1 : 0);
   }
 }
 for (const [x, z, angle, length, depth, eaves, rise, first, end, form, level = 1] of volumes) {
  if (formed(x, z) > first - 1) continue;
  const base = height(x, z),
   c = Math.cos((angle * Math.PI) / 180),
   s = Math.sin((angle * Math.PI) / 180);
  let openings = form !== 'tank' && form !== 'shed' && form !== 'gate' && form !== 'tower';
  const metal = form === 'tank',
   school = form === 'school',
   shed = form === 'shed';
  const color = new THREE.Color(
   metal ? 0x737978 : roof ? (school ? 0x655d59 : shed ? 0x875747 : 0xa95639) : shed ? 0xb59e82 : 0xead1a0
  );
  function point(u: number, v: number, y: number): Point {
   return [x + c * u + s * v, base + y, z - s * u + c * v];
  }
  // Only a surface with a named material takes a finish. See docs/history-finishes.md.
  let finish: Finish = 'plain';
  function face(...points: Point[]) {
   emit(points, color, [base, first - 1, first], end, level, openings, finish);
  }
  function sides(rim: Point[], bottom: number) {
   for (const [i, a] of rim.entries()) {
    const b = rim[(i + 1) % rim.length];
    face(a, b, [b[0], bottom, b[2]], [a[0], bottom, a[2]]);
   }
  }
  // Carry walls below the lowest corner on sloping terrain.
  function floor(rim: Point[]) {
   return Math.min(base, ...rim.map(([east, , south]) => height(east, south))) - 2;
  }
  function drum(n: number, radius: number, top: number, cap: number, bottom?: number) {
   const rim = Array.from({length: n}, (_, i) => {
    const a = (2 * Math.PI * i) / n;
    return point(radius * Math.cos(a), radius * Math.sin(a), top);
   });
   if (!roof) sides(rim, bottom ?? floor(rim));
   else for (const [i, a] of rim.entries()) face(a, point(0, 0, top + cap), rim[(i + 1) % n]);
  }
  if (metal || !depth) {
   drum(20, length / 2, eaves, rise);
   // Estimated 32 m chimney through the centre of the kiln roof.
   if (!metal) drum(8, 1.3, 32, 0.5);
   continue;
  }
  function wing(u: number, v: number, w: number, d: number, h: number, pitch: number, bottom?: number) {
   const left = u - w / 2,
    right = u + w / 2,
    a = point(left, v - d / 2, h),
    b = point(right, v - d / 2, h),
    e = point(right, v + d / 2, h),
    f = point(left, v + d / 2, h);
   // A roof steeper than its body is wide closes to a point, as on a gate tower.
   const hip = form === 'hall' || shed ? 0 : Math.min(w, d) * (pitch > 0.9 * Math.min(w, d) ? 0.5 : 0.34);
   const l = point(left + hip, v, h + pitch),
    r = point(right - hip, v, h + pitch);
   if (!roof) sides([a, b, e, f], bottom ?? floor([a, b, e, f]));
   if (roof && w - 2 * hip < 0.01) {
    // A square pointed roof has no ridge.
    face(a, l, b);
    face(e, l, f);
   } else if (roof) {
    face(a, l, r, b);
    face(e, r, l, f);
   }
   const hipped = hip > 0;
   if (roof === hipped) {
    face(b, r, e);
    face(f, l, a);
   }
  }
  if (form === 'shelter') {
   // Prince & Béguin waiting room, after INSA fig. 203. Narrow upper lights
   // between two flared roofs. Keep the original estimated outer footprint.
   openings = false;
   const rim = (w: number, d: number, h: number) => [
    point(-w, -d, h),
    point(w, -d, h),
    point(w, d, h),
    point(-w, d, h)
   ];
   const lower = rim(length / 2, depth / 2, eaves),
    upper = rim(3.2, 1.21, 4),
    lights = rim(2.91, 0.86, 3.36);
   if (roof) {
    color.setHex(0x53615c);
    for (const [i, a] of lower.entries()) {
     const j = (i + 1) % 4;
     face(a, lights[i], lights[j], lower[j]);
     face(upper[i], point(0, 0, eaves + rise), upper[j]);
    }
   } else {
    color.setHex(0x43392e);
    sides(lower, base + 2.88);
    sides(upper, base + 3.88);
    color.setHex(0x729090);
    finish = 'glass';
    sides(lights, base + 4);
    // Boarded walls are an estimate, like the openings.
    color.setHex(0x916f4d);
    finish = 'timber';
    const walls = rim(3.16, 1.16, 3);
    sides(walls, floor(walls));
    color.setHex(0x364e52);
    finish = 'glass';
    // End doors and long-side windows share a vertical panel.
    function panel(u: number, v: number, du: number, dv: number, sill: number, top: number) {
     const a = point(u - du, v - dv, sill),
      b = point(u + du, v + dv, sill);
     face(a, b, [b[0], base + top, b[2]], [a[0], base + top, a[2]]);
    }
    for (const sign of [-1, 1]) {
     panel(sign * 3.18, 0, 0, 0.65, 0, 2.59);
     for (let k = -3; k <= 3; k++) panel(0.87 * k, sign * 1.18, 0.36, 0, 0.83, 2.63);
    }
   }
   continue;
  }
  if (form === 'gate' || form === 'tower' || form === 'mazel') {
   // Keep an open passage along the street or downstream under the council rooms.
   const tower = form === 'tower',
    mazel = form === 'mazel',
    gate = !mazel,
    radius = gate ? 2 : 5.5,
    spring = gate ? 3.5 : 1,
    top = spring + (gate ? 2 : 2.5) + 0.2,
    half = length / 2,
    d = depth / 2;
   // A flat panel just proud of a wall: on a face across the passage (along 1) or on an end wall.
   function plate(along: boolean, sign: number, from: number, to: number, low: number, high: number, out = 0.04) {
    const at = (t: number, y: number) => (along ? point(t, sign * (d + out), y) : point(sign * (half + out), t, y));
    face(at(from, high), at(to, high), at(to, low), at(from, low));
   }
   // The two named buildings follow the period views in Patrice Allanfranchini's book and his
   // reading that the whole town was lime-rendered under small russet tiles. Colours are read
   // from those views and every detail's size is an estimate. See docs/history-finishes.md.
   if (tower || mazel) {
    finish = roof ? 'tile' : 'plaster';
    if (!roof) color.setHex(tower ? 0xd9d0bb : 0xdcc08e);
   }
   if (tower && roof) {
    // Steep tiled roof closing on a short ridge.
    const rim = [point(-half, -d, eaves), point(half, -d, eaves), point(half, d, eaves), point(-half, d, eaves)];
    const l = point(-0.8, 0, eaves + rise),
     r = point(0.8, 0, eaves + rise);
    face(rim[0], l, r, rim[1]);
    face(rim[2], r, l, rim[3]);
    face(rim[1], r, rim[2]);
    face(rim[3], l, rim[0]);
   } else wing(0, 0, length, depth, eaves, rise, base + top);
   if (tower && !roof) {
    // Details that do not sit on the wall head are drawn with the walls: the two finials of
    // the ridge, and a small tiled canopy over the clock dial on each face across the street.
    color.setHex(0x3d3a36);
    finish = 'iron';
    for (const u of [-0.8, 0.8]) {
     const foot = [
      [-0.13, -0.13],
      [0.13, -0.13],
      [0.13, 0.13],
      [-0.13, 0.13]
     ].map(([a, b]) => point(u + a, b, eaves + rise - 0.3));
     for (const [i, a] of foot.entries()) face(a, point(u, 0, eaves + rise + 2.4), foot[(i + 1) % 4]);
    }
    color.setHex(0xa95639);
    finish = 'tile';
    for (const side of [-1, 1])
     face(
      point(-1.5, side * d, eaves - 0.9),
      point(1.5, side * d, eaves - 0.9),
      point(1.5, side * (d + 0.9), eaves - 1.35),
      point(-1.5, side * (d + 0.9), eaves - 1.35)
     );
   }
   if (tower) {
    // Box machicolation over the outer side of the gate.
    color.setHex(roof ? 0xa95639 : 0xd9d0bb);
    finish = roof ? 'tile' : 'plaster';
    wing(0, -d - 0.3, 1.8, 0.6, 12.6, 0.35, base + 11.1);
   }
   if (mazel) {
    // Six-sided stair turret of 1583 at the western end, under a bulb roof. The bulb's
    // covering is not recorded: it keeps the dark tone of the views and no finish.
    const ring = (r: number, y: number) =>
     Array.from({length: 6}, (_, i) => {
      const a = (Math.PI * i) / 3;
      return point(-half - 0.7 + r * Math.cos(a), d - 1.8 + r * Math.sin(a), y);
     });
    const head = eaves + 2.6;
    if (!roof) {
     openings = false;
     const shaft = ring(1.6, head);
     sides(shaft, floor(shaft));
     // Drawn with the walls, since a bulb swells past the wall head it stands on.
     color.setHex(0x4c5753);
     finish = 'plain';
     const bulb = [
      [1.8, 0],
      [2, 0.7],
      [1.6, 1.6],
      [0.8, 2.4],
      [0.2, 3.1],
      [0.05, 4.8]
     ].map(([r, y]) => ring(r, head + y));
     for (let k = 1; k < bulb.length; k++)
      for (let i = 0; i < 6; i++) {
       const j = (i + 1) % 6;
       face(bulb[k - 1][i], bulb[k][i], bulb[k][j], bulb[k - 1][j]);
      }
     color.setHex(0xdcc08e);
     finish = 'plaster';
     openings = true;
    }
   }
   if (roof) continue;
   openings = false;
   if (tower) {
    // Clock dials of 1736 on the two faces across the street, a sundial of 1680 on the
    // face towards the Fausses-Brayes, and narrow loopholes. Their places are estimates.
    finish = 'plain';
    color.setHex(0xf1ead6);
    for (const side of [-1, 1]) {
     const dial = Array.from({length: 12}, (_, i) => {
      const a = (Math.PI * i) / 6;
      return point(0.95 * Math.cos(a), side * (d + 0.15), eaves - 2.4 + 0.95 * Math.sin(a));
     });
     face(...dial);
    }
    plate(false, 1, -0.7, 0.7, 9.4, 10.8, 0.15);
    color.setHex(0x3a352e);
    for (const side of [-1, 1]) {
     plate(true, side, -2.6, -2.3, 7, 8.1);
     plate(true, side, 2.3, 2.6, 7, 8.1);
     plate(true, side, -0.15, 0.15, 12.9, 14);
     plate(false, side, -0.15, 0.15, 6, 7.1);
     plate(false, side, -0.15, 0.15, 13, 14.1);
    }
    color.setHex(0xd9d0bb);
    finish = 'plaster';
   }
   if (mazel) {
    // The rooms stand on heavy stone piers.
    color.setHex(0xcdb98e);
    finish = 'limestone';
   }
   for (const side of [-1, 1]) {
    const rim = [side * radius, side * half].flatMap((u, i) => [point(u, i ? d : -d, top), point(u, i ? -d : d, top)]);
    sides(rim, floor(rim));
   }
   for (let i = 0; i < 8; i++) {
    const arch = (j: number, v: number) => {
     const a = (Math.PI * j) / 8;
     return point(radius * Math.cos(a), v, spring + (gate ? 2 : 2.5) * Math.sin(a));
    };
    const a = arch(i, -d),
     b = arch(i + 1, -d),
     c = arch(i + 1, d),
     e = arch(i, d);
    face(a, b, c, e);
    function panel(p: Point, q: Point) {
     face(p, q, [q[0], base + top, q[2]], [p[0], base + top, p[2]]);
    }
    panel(a, b);
    panel(c, e);
   }
   continue;
  }
  wing(0, 0, length, depth, eaves, rise);
  if (school) {
   for (const u of [-22, 0, 22]) wing(u, 0, 10, 18, eaves + 0.4, 4);
   drum(8, 2.5, 26, 5, base + 18);
  }
 }
 // Batch the surviving pavilion trim with the other custom walls. It follows
 // the survey pivot exactly and has no retirement date or residential windows.
 if (!roof && pavilion) {
  const tint = new THREE.Color();
  puryPavilion((colour, finish, ...points) => {
   emit(points, tint.setHex(colour), pavilion, 0, 3, false, finish);
  });
 }
 const g = new THREE.BufferGeometry();
 g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
 g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
 g.setAttribute('timeline', new THREE.Float32BufferAttribute(times, 4));
 g.setAttribute('sourceLevel', new THREE.Uint8BufferAttribute(levels, 1));
 if (!roof) g.setAttribute('facadeKind', new THREE.Uint8BufferAttribute(facades, 1));
 return g;
}
