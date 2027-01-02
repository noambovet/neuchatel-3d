import {CurvePath, LineCurve3, MathUtils, Vector3} from 'three';

export interface HillFlight {
 id: number;
 points: number[][];
 start: number;
 end: number;
 width: number;
 count: number;
 rail: boolean;
}
// Each point is east, south, width and level.
export interface HillLanding {
 points: number[][];
 plain?: number;
}
export type StairPiece = HillFlight | HillLanding;

export function flightPath(flight: HillFlight) {
 const line = new CurvePath<Vector3>();
 for (let i = 1; i < flight.points.length; i++) {
  const [x, z] = flight.points[i - 1],
   [u, v] = flight.points[i];
  line.add(new LineCurve3(new Vector3(x, 0, z), new Vector3(u, 0, v)));
 }
 return Array.from({length: flight.count + 1}, (_, i) =>
  line.getPoint(i / flight.count).setY(MathUtils.lerp(flight.start, flight.end, i / flight.count))
 );
}

// Mitre the edges to the local path. A shared section closes the turn between flights.
export function section(points: Vector3[], i: number, offset: number) {
 const axis = (a: number, b: number) => {
  const d = points[b].clone().sub(points[a]);
  return new Vector3(-d.z, 0, d.x).normalize();
 };
 const p = points[i];
 if (!i) return p.clone().addScaledVector(axis(0, 1), offset);
 if (i === points.length - 1) return p.clone().addScaledVector(axis(i - 1, i), offset);
 const left = axis(i - 1, i),
  bisect = left
   .clone()
   .add(axis(i, i + 1))
   .normalize();
 return p.clone().addScaledVector(bisect, offset / Math.max(0.65, left.dot(bisect)));
}

type Edges = [station: number, rampart: number, houses: number];
// Cross sections measured off the bundled survey shell and eaves. Leave
// space for the rendered stone details, especially at the upper pinch.
// A station is a place along the mapped ways, counted in the even treads
// they had before their landings were cut: 59 of 0.5436 m on the upper way,
// from 1.151 m before today's first riser to the turn, then 43 of 0.4855 m
// on the lower way.
const upperTread = 32.0717 / 59,
 lowerTread = 20.877 / 43,
 firstRiser = 1.151;
const upperEdges: Edges[] = [
 [0, -1.52, 1.475],
 [3, -1.91, 1.475],
 [7, -2.49, 1.475],
 [12, -2.6, 1.475],
 [20, -2.71, 1.35],
 [24, -2.77, 0.68],
 [26, -2.4, 0.01],
 [28, -2.37, -0.26],
 [30, -2.12, -0.3],
 [33, -1.87, -0.24],
 [36, -2.07, -0.28],
 [39, -2.16, -0.43],
 [42, -2.2, -0.42],
 [44, -2.23, -0.54],
 [47, -2.26, -0.14],
 [53, -2.36, -0.06],
 [56, -2.38, 0.2],
 [59, -2.2, 0.53]
];
const lowerEdges: Edges[] = [
 [0, -2.2, 0.53],
 [2, -2.17, 0.43],
 [7, -2, 0.21],
 [10, -1.91, 0.22],
 [16, -1.76, 0.53],
 [22, -1.69, 0.53],
 [32, -1.4, 0.35],
 [33, -1.21, 0.52],
 [34, -1.18, 0.68],
 [37, -1.22, 1.16],
 [43, -1.12, 1.12]
];

export type StairSection = {rampart: Vector3; houses: Vector3};
export const treadLevel = (a: StairSection, b: StairSection) => Math.max(a.rampart.y, b.rampart.y) + 0.035;

// Offsets of both edges from the axis, at a distance from the first riser.
function edgesAt(distance: number) {
 const along = (distance + firstRiser) / upperTread;
 const [edge, station] =
  along <= 59 ? [upperEdges, along] : [lowerEdges, Math.min(43, ((along - 59) * upperTread) / lowerTread)];
 const next = Math.max(
  1,
  edge.findIndex(([s]) => station <= s)
 );
 const [a, b] = [edge[next - 1], edge[next]];
 const t = (station - a[0]) / (b[0] - a[0]);
 return [MathUtils.lerp(a[1], b[1], t), MathUtils.lerp(a[2], b[2], t)];
}

// A landing has no treads: follow its edges in short rows instead.
function landingPath({points}: HillLanding) {
 const rows = [new Vector3(points[0][0], points[0][3], points[0][1])];
 for (let i = 1; i < points.length; i++) {
  const [a, b] = [points[i - 1], points[i]].map(([x, z, , y]) => new Vector3(x, y, z));
  const count = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5);
  for (let j = 1; j <= count; j++) rows.push(a.clone().lerp(b, j / count));
 }
 return rows;
}

// One edge of a flight between its two shared end rows, at the same levels.
// A mitred end row reaches back along the inside of a bend and forward
// along the outside: the edge stops where it meets that row, and the treads
// beside it turn a little each, winders that keep between 0.65 and 1.5 of
// the flight's going on both edges. The other treads stay square.
function winders(rows: StairSection[], edge: 'rampart' | 'houses', going: number) {
 const beyond = ({rampart, houses}: StairSection, p: Vector3) =>
  (houses.z - rampart.z) * (p.x - rampart.x) - (houses.x - rampart.x) * (p.z - rampart.z);
 const end = rows.length - 1;
 const line: Vector3[] = [],
  lengths: number[] = [],
  at: number[] = [];
 rows.forEach((row, i) => {
  const p = row[edge];
  const cut = i && i < end ? (beyond(rows[0], p) <= 0 ? -1 : beyond(rows[end], p) >= 0 ? 1 : 0) : 0;
  if (!cut) {
   const q = line.at(-1);
   lengths.push(q ? lengths[lengths.length - 1] + Math.hypot(p.x - q.x, p.z - q.z) : 0);
   line.push(p);
  }
  at.push(cut < 0 ? 0 : cut > 0 ? Infinity : lengths[lengths.length - 1]);
 });
 const [least, most] = [0.65 * going, 1.5 * going];
 for (let i = end - 1; i > 0; i--) at[i] = MathUtils.clamp(at[i], at[i + 1] - most, at[i + 1] - least);
 for (let i = 1; i < end; i++) at[i] = MathUtils.clamp(at[i], at[i - 1] + least, at[i - 1] + most);
 let k = 0;
 return rows.map((row, i) => {
  if (!i || i === end) return row[edge];
  while (k < line.length - 2 && lengths[k + 1] < at[i]) k++;
  const t = MathUtils.clamp((at[i] - lengths[k]) / (lengths[k + 1] - lengths[k]), 0, 1);
  return line[k]
   .clone()
   .lerp(line[k + 1], t)
   .setY(row[edge].y);
 });
}

// The two upper ways are cut into flights and landings. Each piece gets its
// own rows, in walking order from the street, and shares the row where it
// meets the next. The final six risers turn to the surveyed stair mouth and
// keep the 2.2 m opening the lower way ends with.
export function fitChateauStairs(flights: HillFlight[], landings: HillLanding[] = []) {
 const sections = new Map<StairPiece, StairSection[]>();
 const ways = [27358278, 498101388, 498101389];
 const pieces: StairPiece[] = [...flights.filter(f => ways.includes(f.id)), ...landings.filter(l => !l.plain)];
 const meets = (a: number[], b: number[]) => a[0] === b[0] && a[1] === b[1];
 const chain: StairPiece[] = [];
 let piece = pieces.find(p => !pieces.some(q => meets(q.points.at(-1)!, p.points[0])));
 while (piece) {
  chain.push(piece);
  const end = piece.points.at(-1)!;
  piece = pieces.find(p => !chain.includes(p) && meets(p.points[0], end));
 }
 // Every way must be there and join the next, or nothing is fitted.
 if (chain.length < pieces.length || ways.some(id => !chain.some(p => 'id' in p && p.id === id))) return sections;
 const path: Vector3[] = [],
  distances: number[] = [],
  starts: number[] = [];
 let distance = 0;
 for (const piece of chain) {
  const rows = 'id' in piece ? flightPath(piece) : landingPath(piece);
  if (path.length) {
   path.pop();
   distances.pop();
  }
  starts.push(path.length);
  for (let i = 0; i < rows.length; i++) {
   if (i) distance += Math.hypot(rows[i].x - rows[i - 1].x, rows[i].z - rows[i - 1].z);
   path.push(rows[i]);
   distances.push(distance);
  }
 }
 const all = path.map((_, i) => {
  const [rampart, houses] = edgesAt(distances[i]);
  return {rampart: section(path, i, rampart), houses: section(path, i, houses)};
 });
 chain.forEach((piece, i) => {
  const rows = all.slice(starts[i], (starts[i + 1] ?? all.length - 1) + 1);
  if (!('id' in piece)) return sections.set(piece, rows);
  // Inside a bend the edge is shorter than the axis, outside it is longer.
  // Share the difference between the nearest treads, so none is pinched.
  const going = (distances[starts[i] + piece.count] - distances[starts[i]]) / piece.count;
  const rampart = winders(rows, 'rampart', going),
   houses = winders(rows, 'houses', going);
  sections.set(
   piece,
   rows.map((row, j) => (j && j < rows.length - 1 ? {rampart: rampart[j], houses: houses[j]} : row))
  );
 });
 return sections;
}

export function chateauStairSurface(flights: Map<StairPiece, StairSection[]>) {
 const cells = new Map<number, {outline: Vector3[]; level: number}[]>();
 for (const rows of flights.values()) {
  for (let i = 1; i < rows.length; i++) {
   const a = rows[i - 1],
    b = rows[i];
   const outline = [a.rampart, a.houses, b.houses, b.rampart];
   const level = treadLevel(a, b);
   const xs = outline.map(p => p.x);
   const low = Math.floor((Math.min(...xs) - 0.1) / 3);
   const high = Math.floor((Math.max(...xs) + 0.1) / 3);
   for (let k = low; k <= high; k++) {
    if (!cells.has(k)) cells.set(k, []);
    cells.get(k)!.push({outline, level});
   }
  }
 }
 const contains = (ring: Vector3[], x: number, z: number, margin = 0) =>
  ring.every((a, i) => {
   const b = ring[(i + 1) % ring.length];
   return (b.x - a.x) * (z - a.z) - (b.z - a.z) * (x - a.x) <= 0.001 + margin * Math.hypot(b.x - a.x, b.z - a.z);
  });
 return {
  cut(x: number, z: number, height: number) {
   for (const {outline, level} of cells.get(Math.floor(x / 3)) ?? [])
    if (contains(outline, x, z, 0.08)) height = Math.min(height, level - 0.19);
   return height;
  },
  floor(x: number, z: number) {
   return cells.get(Math.floor(x / 3))?.find(({outline}) => contains(outline, x, z))?.level;
  }
 };
}
