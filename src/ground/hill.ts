import {cityData, cityJson} from '../data/cityData';
import * as THREE from 'three';
import {sampleGrid, type Geography, type TerrainGrid} from '../data/geography';
import {roundBend, parvisPaving, stairBed} from './parvis';
import {hillGround} from './hillGround';
import {groundLight, lampsOn} from '../rendering/hillLight';
import {releaseImageAfterUpload} from '../rendering/releaseCopies';
import {donjonGrade} from '../roads/donjonPass';
import type {District} from './district';
import {collegialeClear} from '../roads/collegialePass';
import {gradeHochberg, hochbergTerraces, loadHochbergTerraces, onHochberg} from './hochbergTerraces';

type Path = number[][];
interface Flight {
 id: number;
 points: Path;
 start: number;
 end: number;
 width: number;
 count: number;
 rail: boolean;
}
interface Hill extends TerrainGrid {
 replaced: number[];
 walls: {id: number; points: Path}[];
 flights: Flight[];
 // Each point is east, south, width and level.
 landings: {points: Path; plain?: number}[];
 curbs: Path[];
 retainingEdge: Path;
}
const V = THREE.Vector3;

// A continuous offset on either side of each route, including turning steps.
function section(points: THREE.Vector3[], i: number, offset: number) {
 const axis = (a: number, b: number) => {
  const d = points[b].clone().sub(points[a]);
  return new V(-d.z, 0, d.x).normalize();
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

function construction(data: Hill) {
 const positions: number[] = [],
  colors: number[] = [];
 const rock = new THREE.Color(0xb19d7e),
  cap = new THREE.Color(0xd2c4aa);
 const riser = new THREE.Color(0x877966),
  iron = new THREE.Color(0x353632);
 const tread = new THREE.Color(0xb0a692),
  sett = new THREE.Color(0xa39d90);
 function quad(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3, color: THREE.Color) {
  for (const p of c === d ? [a, b, c] : [a, b, c, a, c, d]) {
   positions.push(p.x, p.y, p.z);
   colors.push(color.r, color.g, color.b);
  }
 }
 // Continuous top with capped vertical sides. Offsets are measured from the
 // path centreline, elevations at each end can be different.
 function slab(
  path: THREE.Vector3[],
  i: number,
  width: number,
  y0: number,
  y1: number,
  depth: number,
  top: THREE.Color,
  side = top,
  offset = 0,
  // A landing can narrow from one end to the other.
  width1 = width,
  offset1 = offset
 ) {
  const a = section(path, i, offset - width / 2).setY(y0),
   b = section(path, i, offset + width / 2).setY(y0);
  const c = section(path, i + 1, offset1 + width1 / 2).setY(y1),
   d = section(path, i + 1, offset1 - width1 / 2).setY(y1);
  const ring = [a, b, c, d],
   bottom = ring.map(p => p.clone().setY(p.y - depth));
  quad(a, b, c, d, top);
  for (let k = 0; k < 4; k++) {
   const next = (k + 1) % 4;
   quad(ring[next], ring[k], bottom[k], bottom[next], side);
  }
  quad(bottom[3], bottom[2], bottom[1], bottom[0], side);
 }
 function route(points: Path) {
  return points.map(([x, z]) => new V(x, sampleGrid(data, x, z), z));
 }
 for (const curb of data.curbs) {
  // The short surveyed strips here are flush with the cobbled landing.
  if (curb[0][0] === -192.114 || curb[0][0] === -196.215) continue;
  const path = route(curb);
  for (let i = 0; i < path.length - 1; i++)
   // The survey path runs on under the castle gate. Its kerb stops at the wall.
   if (
    !(path[i].x > -188.2 && path[i].x < -131 && path[i].z > -155 && path[i].z < -117) &&
    !collegialeClear((path[i].x + path[i + 1].x) / 2, (path[i].z + path[i + 1].z) / 2)
   )
    slab(path, i, 0.23, path[i].y + 0.105, path[i + 1].y + 0.105, 0.32, cap, rock);
 }
 // Round the tip at the last tree, then return to the lower stair cheek.
 const island = route([
  [-191.54, -127.07],
  [-183.2, -129.35],
  [-182.5, -129.36],
  [-182.04, -129.04],
  [-181.9, -128.56],
  [-182.1, -128.08],
  [-188.21, -120.92]
 ]);
 for (let i = 0; i < island.length - 1; i++) {
  slab(island, i, 0.34, 37.78, 37.78, 4.6, rock);
  slab(island, i, 0.38, 37.84, 37.84, 0.08, cap);
  const a = island[i].clone().setY(37.5),
   b = island[i + 1].clone().setY(37.5);
  const center = new V(-188.21, 37.5, -120.92);
  if (i < island.length - 2) quad(a, b, center, center, sett);
 }
 for (const wall of data.walls) {
  if (wall.id === 31584674) continue; // Replaced by the pitched kerb below.
  const path = route(wall.points);
  if (wall.id === 31584672) {
   slab(path, 0, 0.34, 37.78, 37.78, 4.6, rock);
   slab(path, 0, 0.38, 37.84, 37.84, 0.08, cap);
   continue;
  }
  for (let i = 0; i < path.length - 1; i++) {
   const cheek = wall.id === 31584671 || wall.id === 31584673;
   const y0 = cheek ? 43.88 : path[i].y + 0.84,
    y1 = cheek ? 43.88 : path[i + 1].y + 0.84;
   slab(path, i, cheek ? 0.34 : 0.44, y0, y1, cheek ? 7 : 3.6, rock);
   // M16-inspired continuous dressed coping with an overhanging shoulder.
   if (cheek) {
    slab(path, i, 0.39, y0 + 0.065, y1 + 0.065, 0.085, cap);
    continue;
   }
   slab(path, i, 0.57, y0 + 0.12, y1 + 0.12, 0.15, cap);
   slab(path, i, 0.49, y0 + 0.158, y1 + 0.158, 0.044, cap);
  }
 }
 for (const f of data.flights) {
  const line = new THREE.CurvePath<THREE.Vector3>();
  for (let i = 1; i < f.points.length; i++) {
   const [x, z] = f.points[i - 1],
    [u, v] = f.points[i];
   line.add(new THREE.LineCurve3(new V(x, 0, z), new V(u, 0, v)));
  }
  const upper = f.id === 31584708;
  const local = upper || f.id === 31584711;
  // The top way has two equal runs separated by a level stone landing.
  const path = Array.from({length: f.count + 1}, (_, i) =>
   line
    .getPoint(upper ? (0.9 * i) / f.count + (i > f.count / 2 ? 0.1 : 0) : i / f.count)
    .setY(THREE.MathUtils.lerp(f.start, f.end, i / f.count))
  );
  if (upper) path.splice(f.count / 2 + 1, 0, line.getPoint(0.55).setY(path[f.count / 2].y));
  for (let i = 0; i < path.length - 1; i++) {
   const a = path[i],
    b = path[i + 1];
   // Imported stair treads take precedence at the direct overlap.
   if (onHochberg(a.x, a.z) && onHochberg(b.x, b.z)) continue;
   if (local) {
    // One continuous granite surface. A bevel catches the light even
    // below the pitch line, where only the risers can be seen.
    // The surveyed rampart projects into the east side of the upper way.
    const edges = [upper ? -1.42 : -1.6, f.width / 2 - 0.09];
    const stone = new THREE.Color(0x979693).multiplyScalar(0.96 + 0.06 * Math.sin(i * 31.8));
    const edge = (t: number, y: number) =>
     [edges[0] + 0.07, edges[1] - 0.07].map(w =>
      section(path, i, w)
       .lerp(section(path, i + 1, w), t)
       .setY(y + 0.02)
     );
    // A broad threshold reaches the flat grid behind the first riser.
    const start = upper && !i ? -0.64 / Math.hypot(b.x - a.x, b.z - a.z) : 0;
    let row = edge(start, a.y - (i ? 0 : 0.35));
    function strip(t: number, y: number, k: number) {
     const next = edge(t, y);
     quad(row[0], row[1], next[1], next[0], stone.clone().multiplyScalar(k));
     row = next;
    }
    if (!i) strip(start, a.y, 0.8);
    if (i) strip(a.y === b.y ? 0.02 : 0.09, a.y, 0.77);
    if (a.y === b.y) strip(1, a.y, 1);
    else {
     strip(0.925, a.y, 1);
     strip(0.96, a.y, 1.14);
     strip(1, a.y - 0.011, 1.1);
     strip(1, b.y + 0.012, 0.9);
     strip(1, b.y - (i === path.length - 2 ? 0.28 : 0), 0.57);
    }
    if (!i || (upper && (i === 18 || i === 19))) {
     const end = upper && i === 0 ? 18 : i === 18 ? 19 : path.length - 1;
     const run = [a, path[end]];
     for (const offset of edges) {
      slab(run, 0, 0.16, a.y + 0.19, run[1].y + 0.19, 0.86, rock, rock, offset);
      slab(run, 0, 0.19, a.y + 0.23, run[1].y + 0.23, 0.045, cap, rock, offset);
     }
    }
    continue;
   }
   const level = Math.max(a.y, b.y) + 0.035;
   slab(path, i, f.width, level, level, 0.57, tread, riser);
   const lead = a.y > b.y ? b : a,
    back = lead === a ? b : a;
   const lip = [lead, lead.clone().lerp(back, 0.144)];
   if (a.y !== b.y) slab(lip, 0, f.width - 0.06, level + 0.012, level + 0.012, 0.058, cap);
   for (const side of [-1, 1]) {
    const offset = side * (f.width / 2 - 0.09);
    slab(path, i, 0.22, a.y + 0.22, b.y + 0.22, 0.85, rock, rock, offset);
    // M15 coping caps follow the pitch without blocking the measured tread.
    slab(path, i, 0.24, a.y + 0.265, b.y + 0.265, 0.065, cap, rock, offset);
    if (!f.rail) continue;
    slab(path, i, 0.055, a.y + 1.03, b.y + 1.03, 0.065, iron, iron, offset);
    for (const j of [i, i + 1]) {
     if (j === i ? i % 3 !== 0 : j !== f.count) continue;
     const p = section(path, j, offset);
     slab(
      [p.clone().add(new V(-0.0275, 0, 0)), p.clone().add(new V(0.0275, 0, 0))],
      0,
      0.055,
      p.y + 1.01,
      p.y + 1.01,
      0.87,
      iron
     );
    }
   }
  }
 }
 // Sett landings between the flights of the Escalier du Château, with the
 // same low side walls. Each end runs 0.4 m under the next tread, a hair
 // lower, to close the wedge where the stair bends. A plain one is the
 // sloping sett ramp beside the steps, with no side walls.
 for (const {points, plain} of data.landings) {
  const path = points.map(([x, z, , y]) => new V(x, y, z));
  if (!plain)
   for (const [end, next] of [
    [0, 1],
    [path.length - 1, path.length - 2]
   ])
    path[end].add(path[end].clone().sub(path[next]).setY(0).setLength(0.4));
  for (let i = 0; i < path.length - 1; i++) {
   const w0 = points[i][2],
    w1 = points[i + 1][2],
    y0 = path[i].y,
    y1 = path[i + 1].y;
   slab(path, i, w0, y0 + 0.03, y1 + 0.03, 0.57, sett, riser, 0, w1);
   if (plain) continue;
   for (const side of [-1, 1]) {
    const o0 = side * (w0 / 2 - 0.09),
     o1 = side * (w1 / 2 - 0.09);
    slab(path, i, 0.22, y0 + 0.22, y1 + 0.22, 0.85, rock, rock, o0, 0.22, o1);
    slab(path, i, 0.24, y0 + 0.265, y1 + 0.265, 0.065, cap, rock, o0, 0.24, o1);
   }
  }
 }
 const geometry = new THREE.BufferGeometry();
 geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
 geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
 geometry.computeVertexNormals();
 const material = new THREE.MeshStandardMaterial({vertexColors: true, roughness: 0.88, side: THREE.DoubleSide});
 material.shadowSide = THREE.BackSide;
 material.onBeforeCompile = s => {
  s.uniforms.uStairLight = lampsOn;
  s.fragmentShader =
   'uniform float uStairLight;\n' +
   s.fragmentShader.replace(
    '#include <emissivemap_fragment>',
    `#include <emissivemap_fragment>
  vec3 delta=vBlock-vec3(-194.2,42.,-127.9);
  float wash=max(0.,1.-dot(delta,delta)/108.);
  totalEmissiveRadiance+=diffuseColor.rgb*vec3(.58,.32,.14)*wash*wash*uStairLight;`
   );
  s.vertexShader = s.vertexShader
   .replace('#include <common>', '#include <common>\nvarying vec3 vBlock;')
   .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBlock=position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBlock;').replace(
   '#include <color_fragment>',
   `#include <color_fragment>
   vec3 n=normalize(cross(dFdx(vBlock),dFdy(vBlock)));
   vec2 uv=abs(n.y)>.7?vBlock.xz:vec2(dot(vBlock.xz,normalize(vec2(-n.z,n.x)+.00001)),vBlock.y);
   bool stairs=vBlock.x< -187.&&vBlock.x> -204.&&vBlock.z> -142.&&vBlock.z< -118.;
   bool granite=stairs&&abs(diffuseColor.r-diffuseColor.b)<.035;
   bool rubble=!granite&&vBlock.x> -204.&&vBlock.x< -181.&&vBlock.z> -142.&&vBlock.z< -118.&&abs(n.y)<.23;
   if(rubble){
    uv*=1.28;
    uv+=vec2(.038*sin(uv.y*12.+uv.x*2.),.021*sin(uv.x*4.+uv.y*5.));
    diffuseColor.rgb*=vec3(.78,.8,.83);
   }
   vec2 tile=uv/(stairs&&!rubble?vec2(.56,.29):vec2(.58,.286));
   vec2 aa=fwidth(tile);
   tile.x+=floor(tile.y)*.5;
   if(rubble)tile.x*=.79+.53*fract(sin(floor(tile.y)*12.4)*1452.);
   vec2 edge=smoothstep(vec2(.012),aa+.025,min(fract(tile),1.-fract(tile)));
   float tone=fract(sin(dot(floor(tile),vec2(71.1,92.2)))*8732.);
   float wear=fract(sin(dot(floor(uv*(granite?vec2(106.):vec2(24.,31.))),vec2(17.1,73.2)))*43758.5)-.5;
   diffuseColor.rgb*=1.+(granite?0.:1.)*(.27*(tone-.5)-.29*(1.-edge.x*edge.y))*(1.-smoothstep(.35,1.,max(aa.x,aa.y)))+(granite?.12:.10)*wear*(1.-smoothstep(.015,.045,length(fwidth(uv))));
   `
  );
 };
 const mesh = new THREE.Mesh(geometry, material);
 mesh.name = 'Steps, rails, curbs and walls';
 mesh.castShadow = mesh.receiveShadow = true;
 return mesh;
}

// The PNG stores material IDs. Decode a strip at a time so extracting
// the red channel never requires a second full-size RGBA canvas.
async function hillPaving() {
 const image = await new THREE.ImageLoader().loadAsync('/data/hill-paving.png');
 const {width, height} = image;
 const ids = new Uint8Array(width * height);
 const canvas = document.createElement('canvas');
 canvas.width = width;
 canvas.height = 128;
 const ctx = canvas.getContext('2d', {willReadFrequently: true});
 if (!ctx) throw Error('Cannot read hill paving');
 for (let y = 0; y < height; y += canvas.height) {
  const h = Math.min(canvas.height, height - y);
  ctx.drawImage(image, 0, y, width, h, 0, 0, width, h);
  const pixels = ctx.getImageData(0, 0, width, h).data;
  for (let i = 0; i < width * h; i++) ids[y * width + i] = pixels[i * 4];
 }
 canvas.width = 0;
 return releaseImageAfterUpload(new THREE.DataTexture(ids, width, height, THREE.RedFormat));
}

export function loadHill() {
 return Promise.all([
  cityJson<Hill>('/data/hill.json'),
  cityData('/data/hill-heights.bin').then(r => r.arrayBuffer()),
  hillPaving(),
  loadHochbergTerraces()
 ]);
}
export function prepareHill(
 g: Geography,
 district: District,
 [data, buffer, map]: Awaited<ReturnType<typeof loadHill>>
) {
 if (buffer.byteLength !== data.columns * data.rows * 2) throw Error('Incomplete hill elevations');
 data.heights = Array.from(new Uint16Array(buffer), y => 429 + y / 1000);
 donjonGrade(data);
 gradeHochberg(data, district);
 // Remove the DEM shoulder from the carriageway outside the tree island.
 for (let x = -191; x <= -180; x += 0.5)
  for (let z = -131; z <= -118; z += 0.5) {
   const i = (z - data.minZ) * 2 * data.columns + (x - data.minX) * 2;
   const across = x + 188.21 - 0.54 * (z + 120.92);
   if (across < -0.1) continue;
   if (z > -126.45 - 0.27 * (x + 191.54) && z < -121.8 - 1.16 * (x + 188.21)) {
    data.heights[i] = 429 + 37.42;
    continue;
   }
   const road = 34.05 + 0.09 * (x + 188) - 0.03 * (z + 121);
   const border = Math.min(across * 2, (-180 - x) * 2, (z + 131) * 2, -118 - z);
   data.heights[i] = THREE.MathUtils.lerp(data.heights[i], 429 + road, THREE.MathUtils.smoothstep(border, 0, 1.8));
  }
 for (const f of data.flights) stairBed(data, f);
 // This crown was centred on the old slope. Seat the trunk in the bed.
 const tree = district.trees.find(([x, z]) => x === -187.4 && z === -127.77);
 if (tree) tree.splice(0, tree.length, -187.4, -126.7, 2.85, 0, 0, 37.59);
 data.curbs = data.curbs.map(roundBend);
 parvisPaving(map.image.data as Uint8Array, map.image.width, data.curbs);
 g.hill = data;
 for (const id of data.replaced) g.surfaceAreaIds!.add(id);
 const {terrain, roads, setLayers} = hillGround(data, map, data.retainingEdge, groundLight(data, district));
 const group = new THREE.Group();
 group.name = 'Castle hill';
 group.add(roads, construction(data), hochbergTerraces());
 group.userData = {steps: data.flights.reduce((sum, f) => sum + f.count, 0), walls: data.walls.length};
 return {terrain, group, setLayers, ids: new Set(data.replaced)};
}
