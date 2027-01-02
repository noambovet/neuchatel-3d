import * as T from 'three';
import {princesDeck} from '../roads/raisedWalks';
import {seasonAppearance} from './season';
import {Sprig} from './princesFlowers';
import {groundCover} from './green';
import {treeRandom} from './planting';
import type {CameraGround} from './cameraGround';

// Bedding planes below the western wall. Locate each outcrop on the
// measured slope, keeping the deck and the path through the gorge clear.
export function outcrops(ground: Pick<CameraGround, 'height'>) {
 const random = treeRandom(114540663);
 const leaves = new Sprig();
 // Curled fronds rooted in the joints. Shorter pinnae toward the tip.
 function fern(x: number, y: number, z: number) {
  const base = new T.Vector3(x, y, z),
   green = new T.Color(0x769544);
  for (let k = 0; k < 7; k++) {
   const a = k * 2.4,
    axis = new T.Vector3(Math.cos(a), 0, Math.sin(a)),
    side = new T.Vector3(axis.z, 0, -axis.x);
   const l = 0.26 + 0.32 * random();
   for (let j = 0; j < 10; j++) {
    const t = j / 10,
     root = base.clone().addScaledVector(axis, l * t);
    root.y += l * (1.73 * t - 1.36 * t * t);
    for (const sign of [-1, 1]) {
     const tip = root
      .clone()
      .addScaledVector(side, sign * l * (0.23 - 0.19 * t))
      .addScaledVector(axis, 0.08);
     tip.y += l * (0.18 - 0.28 * t);
     leaves.strip(
      root,
      root.clone().addScaledVector(axis, 0.033),
      tip,
      tip.clone().addScaledVector(axis, 0.004),
      green,
      0.42 + t,
      0.79 + t * 0.46
     );
    }
   }
  }
 }
 const vertices: number[] = [],
  colors: number[] = [],
  normals: number[] = [],
  shelves: number[] = [];
 function block(x: number, y: number, z: number, width: number, height: number, depth: number) {
  const tone = 0.81 + random() * 0.37,
   tilt = random() * 0.44 - 0.22,
   skew = random() * 0.46 - 0.23;
  const sides = 7 + Math.floor(random() * 4);
  const rings: T.Vector3[][] = [];
  const angles = Array.from({length: sides}, (_, i) => ((i + random() * 0.52) * Math.PI * 2) / sides);
  // Blend adjacent normals locally, retaining hard joints between blocks.
  const sums = new Map<T.Vector3, T.Vector3>();
  const corners: T.Vector3[] = [];
  const start = normals.length;
  function face(a: T.Vector3, b: T.Vector3, c: T.Vector3, shade: number) {
   vertices.push(...a, ...b, ...c);
   const n = b.clone().sub(a).cross(c.clone().sub(a)).normalize();
   const l = shade * tone * (0.96 + 0.08 * random());
   for (const v of [a, b, c]) {
    const s = l * T.MathUtils.clamp(0.89 + ((v.y - y) / height) * 0.43, 0.55, 1.1);
    if (!sums.has(v)) sums.set(v, new T.Vector3());
    sums.get(v)!.add(n);
    corners.push(v);
    normals.push(...n);
    shelves.push(...n);
    colors.push(s, s, s);
   }
  }
  for (const [level, radius] of [
   [-0.63, 0.72],
   [-0.38, 1],
   [0.31, 0.96],
   [0.51, 0.71]
  ]) {
   const ring = angles.map(a => {
    const along =
     width * (Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.6 * radius * (0.86 + 0.2 * random()) + level * skew);
    const out =
     depth *
     (Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.63 * radius * (0.86 + 0.19 * random()) - 0.24 * level);
    return new T.Vector3(
     x + 0.55 * along - 0.835 * out,
     y + height * (level + 0.14 * (random() - 0.5)) + tilt * along,
     z + 0.835 * along + 0.55 * out
    );
   });
   rings.push(ring);
  }
  for (let i = 0; i < sides; i++) {
   const j = (i + 1) % sides;
   for (let k = 0; k < 3; k++) {
    const a = rings[k],
     b = rings[k + 1];
    face(a[i], a[j], b[i], k === 0 ? 0.78 : 1);
    face(b[i], a[j], b[j], 1);
   }
   face(rings[3][i], rings[3][j], new T.Vector3(x, y + height * 0.54, z), 1);
   face(rings[0][j], rings[0][i], new T.Vector3(x, y - height * 0.63, z), 0.57);
  }
  const n = new T.Vector3();
  for (const sum of sums.values()) sum.normalize();
  corners.forEach((v, i) => {
   const offset = start + 3 * i;
   n.fromArray(normals, offset).lerp(sums.get(v)!, 0.46).normalize().toArray(normals, offset);
  });
 }
 for (let z = -158; z < -117; z += 1.12 + random() * 1.34) {
  const start = Math.max(-261.9, -258 + (z + 154) * 0.64 - 2);
  const floor = ground.height(start, z);
  for (let y = floor + 0.15; y < 45.6; ) {
   const h = 0.58 + random() * 1.94;
   const level = y + 0.34 * h;
   let x = start;
   while (x < start + 9 && ground.height(x, z) < level) x += 0.14;
   if (level > 45.08 || x >= start + 9 || ground.height(x + 1, z) - ground.height(x - 1, z) < 1.06) break;
   const w = 1.06 + random() * 1.33,
    d = 0.67 + random() * 0.87;
   block(x + 0.24, level, z, w, h, d);
   for (let j = 0; j < 3; j++) {
    const size = 0.28 + random() * 0.56;
    block(x - d * 0.37, level - h * 0.25, z + (random() - 0.5) * w * 0.66, size, size * (0.64 + random()), d * 0.65);
   }
   y += h * 0.81;
  }
  // Accumulated rubble follows the lower bank down to the ditch.
  for (let i = 0; i < 22; i++) {
   const x = start - 2.5 + random() * 4.4,
    u = z + random() * 1.9,
    size = 0.21 + random() ** 2 * 0.9;
   const y = ground.height(x, u);
   if (y < 41 && u > -154) block(x, y - 0.13 * size, u, size, size * 1.34, size * 1.12);
  }
 }
 // Western edge of swissBUILDINGS3D FE97E6CD sampled from the wall
 // triangles. Turn around the tower and follow the north return. Local
 // outcrop heights are illustrative and stay below the gateway deck.
 const rim = [
  [-239, -181],
  [-267.4, -172],
  [-264.6, -162],
  [-259.4, -160],
  [-258.6, -158],
  [-255.5, -156],
  [-254.5, -154],
  [-249.2, -146],
  [-242.8, -136],
  [-235.6, -126],
  [-229.7, -116],
  [-229.5, -113]
 ];
 for (let i = 1; i < rim.length; i++) {
  const [x, z] = rim[i - 1],
   dx = rim[i][0] - x,
   dz = rim[i][1] - z,
   length = Math.hypot(dx, dz);
  for (let s = 0; s < length; s += 0.78 + random() * 0.66) {
   const u = x + (s * dx - 0.52 * dz) / length,
    v = z + (s * dz + 0.52 * dx) / length;
   const base = ground.height(u, v);
   if (base > 45.31) continue;
   const h = Math.max(0.75, Math.min(2.7, 45.85 - base));
   const width = 1.64 + random() * 1.56;
   block(u, base + h * 0.16, v, width, h, 1.4 + random() * 0.84);
   for (let j = 0; j < 5; j++) {
    const d = 0.74 + random() * 1.22,
     l = (random() - 0.5) * 1.5;
    const a = u + (-dz * d + dx * l) / length,
     b = v + (dx * d + dz * l) / length;
    const y = ground.height(a, b),
     size = 0.31 + random() * 0.9;
    if (y > 45.5 || b > -114 || Math.hypot(a + 265.74, b + 181.25) < 2.6) continue;
    block(a, y + 0.04, b, size, size * 0.89, size * 0.94);
    if (j === 1 && Math.abs(b + 155) > 3) fern(a, y + 0.26 * size, b);
   }
  }
 }
 // Keep even the corners of individual ledges under the sloping deck.
 const [bx, bz, dx, dz, deck, rise, half] = princesDeck;
 const length = Math.hypot(dx, dz);
 for (let i = 0; i < vertices.length; i += 3) {
  const u = vertices[i] - bx,
   v = vertices[i + 2] - bz;
  const t = (u * dx + v * dz) / (length * length);
  const margin = Math.max(0, Math.abs(u * dz - v * dx) / length - half - 1.8);
  vertices[i + 1] = Math.min(vertices[i + 1], deck + rise * t - 0.58 + 1.2 * margin);
 }
 const geometry = new T.BufferGeometry();
 geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
 geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
 geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
 geometry.setAttribute('ledgeNormal', new T.Float32BufferAttribute(shelves, 3));
 const material = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.93});
 material.onBeforeCompile = s => {
  s.uniforms.rockSeason = seasonAppearance;
  s.vertexShader =
   'attribute vec3 ledgeNormal; varying vec3 cliff; varying vec3 shelf;\n' +
   s.vertexShader.replace(
    '#include <begin_vertex>',
    `
   #include <begin_vertex>
   cliff=position;
   shelf=ledgeNormal;
  `
   );
  s.fragmentShader =
   'uniform vec3 rockSeason; varying vec3 cliff; varying vec3 shelf;\n' +
   groundCover +
   s.fragmentShader
    .replace(
     '#include <color_fragment>',
     `
   #include <color_fragment>
   vec2 st=vec2(dot(cliff.xz,vec2(.55,.835)),cliff.y+.39*dot(cliff.xz,vec2(-.835,.55)));
   // Use the least foreshortened plane on each face. Blending UVs
   // would collapse some inclined shelves into streaks.
   vec3 axis=abs(shelf);
   vec2 detail=axis.y>max(axis.x,axis.z)?cliff.xz:(axis.x>axis.z?cliff.zy:cliff.xy);
   float broad=clumps(st*.85);
   float rough=clumps(detail*6.3);
   float grit=clumps(detail*28.)+.52*clumps(detail*73.);
   vec2 joint=st*vec2(.64,1.51)+vec2(.31*st.y,-.09*st.x)+broad*.54+rough*.13+grit*.037;
   vec2 seam=abs(fract(joint)-.5)/vec2(.64,1.51);
   float split=(1.-smoothstep(.002,.023,min(seam.x,seam.y)))*smoothstep(-.29,.07,clumps(st*1.7));
   vec3 stone=mix(vec3(.188,.167,.129),vec3(.386,.349,.286),.52+broad+.44*rough);
   float wet=.67*clumps(st*1.32)+.55*clumps(cliff.xz*1.68)+.51*rough+.34*grit+.38*shelf.y;
   float moss=smoothstep(.18,.35,wet);
   vec3 growth=mix(vec3(.022,.039,.009),vec3(.095,.129,.033),clamp(.18+wet+grit,0.,1.));
   growth=mix(growth,vec3(.129,.095,.061),rockSeason.z);
   stone=mix(stone,vec3(.86,.9,.935),rockSeason.z*smoothstep(.51,.81,shelf.y));
   diffuseColor.rgb*=mix(stone,growth,moss)*(1.+grit*.43+.27*rough)*(1.-split*.74);
  `
    )
    .replace(
     '#include <normal_fragment_begin>',
     `
   #include <normal_fragment_begin>
   float relief=.009*rough+.0026*grit-.015*split+.009*moss;
   vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);
   vec3 a=cross(dy,normal),b=cross(normal,dx);
   float det=dot(dx,a);
   normal=normalize(normal+sign(det)*(dFdx(relief)*a+dFdy(relief)*b)/max(abs(det),.00001));
  `
    );
 };
 const rocks = new T.Mesh(geometry, material);
 rocks.name = 'Princes limestone';
 rocks.castShadow = rocks.receiveShadow = true;
 const ferns = new T.Mesh(leaves.finish(), new T.MeshStandardMaterial({vertexColors: true, side: T.DoubleSide}));
 ferns.name = 'Rampart ferns';
 ferns.receiveShadow = true;
 rocks.add(ferns);
 return rocks;
}
