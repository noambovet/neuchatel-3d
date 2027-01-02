import {pines} from './princesPines';
import {borders, flowers, planting, Sprig} from './princesFlowers';
import {treeBases} from './treeBases';
import {greens, meadow} from './meadow';
import {lawnMask, paving} from './lawnMask';
import {outcrops} from './princesRock';
import * as T from 'three';
import type {Geography} from '../data/geography';
import type {CameraGround} from './cameraGround';
import {treeRandom} from './planting';
import {seasonAppearance} from './season';
import {foliageTime} from './vegetation';

const V = T.Vector3,
 tau = Math.PI * 2;
type Point = T.Vector3;
type Ground = Pick<CameraGround, 'height' | 'roofs'>;

// Footprint from geography.json. Index the walk margins once, including the
// plinth of the bridge, the gravel forks and the retaining-wall stair.
export function margins(g: Geography) {
 const ring = g.parks?.find(p => p[0][0] === -355.65) ?? [];
 const segments: number[][] = [];
 for (const {points, kind, tunnel, id} of g.roads) {
  if (tunnel || !points.some(([x, z]) => x > -395 && x < -230 && z > -185 && z < -90)) continue;
  for (let i = 1; i < points.length; i++) {
   const [x, z] = points[i - 1],
    u = points[i][0] - x,
    v = points[i][1] - z;
   segments.push([
    x,
    z,
    u,
    v,
    1 / (u * u + v * v || 1),
    kind === 'residential' ? 6 : kind === 'service' ? 2 : id === 114540664 ? 0.87 : 1.07
   ]);
  }
 }
 return (x: number, z: number) => {
  let inside = false;
  for (let i = 0; i < ring.length; i++) {
   const [a, b] = ring[(i + ring.length - 1) % ring.length],
    [c, d] = ring[i];
   if (b > z !== d > z && x < a + ((z - b) * (c - a)) / (d - b)) inside = !inside;
  }
  const tower = x > -279 && x < -265 && z > -170 && z < -154;
  if ((!tower && (!inside || x < -370 || z < -161)) || Math.hypot(x + 306, z + 153) < 8) return -1;
  let distance = tower ? Math.min(12, -265 - x, z + 170) : 12;
  for (const [a, b, u, v, q, w] of segments) {
   const t = Math.min(1, Math.max(0, ((x - a) * u + (z - b) * v) * q));
   distance = Math.min(distance, Math.sqrt((x - a - t * u) ** 2 + (z - b - t * v) ** 2) - w);
  }
  return distance;
 };
}
type Margin = ReturnType<typeof margins>;

// Radius, height, leaf family, colour and habit. The looser woodland
// forms dominate. Reserve clipped growth for the maintained borders.
export const forms = [
 [1.17, 1.55, 0, 0x688448, 0],
 [0.86, 1.17, 1, 0x416338, 1],
 [1.23, 2.18, 0, 0x689343, 2],
 [1.21, 0.68, 0, 0x72843b, 0],
 [0.82, 1.08, 2, 0x95a47a, 2],
 [1.28, 1.72, 0, 0x4d7636, 1],
 [0.63, 0.76, 1, 0x879934, 1],
 [0.87, 1.15, 1, 0x55752a, 3],
 [0.76, 0.82, 2, 0x416141, 1],
 [0.57, 2.25, 2, 0x486136, 4],
 [0.96, 1.51, 0, 0x838944, 2],
 [0.67, 0.36, 1, 0x70943c, 0],
 [1.14, 1.28, 0, 0x54872f, 1],
 [0.88, 0.73, 1, 0x669546, 0],
 [0.77, 1.34, 0, 0x709144, 2],
 [1.32, 1.17, 1, 0x639449, 1],
 [0.74, 0.54, 0, 0x76a847, 0],
 [1.33, 0.51, 2, 0x63855e, 0],
 [0.67, 1.8, 1, 0x517c42, 4],
 [1.55, 1.91, 0, 0x809a52, 2]
];
// Each drape follows the shelter of an existing tree or the back
// of the wall. Deterministic offsets leave the lawn centres open.
export function shrubs(clear: Margin, ground: Ground) {
 const plants: {x: number; y: number; z: number; r: number; h: number; type: number}[] = [];
 for (const [cx, cz, reach, main] of [
  [-355, -110, 6, 0],
  [-346, -133, 7, 5],
  [-333, -115, 4, 2],
  [-320, -124, 6, 3],
  [-309, -139, 5, 4],
  [-300, -115, 4, 6],
  [-284, -119, 6, 1],
  [-270, -113, 5, 7],
  [-261, -133, 4, 11],
  [-281, -156, 4, 9],
  [-259, -146, 4, 11],
  [-263, -140, 4, 4],
  [-266, -135, 3, 3],
  [-263, -151, 3, 10],
  [-270, -137, 2, 8],
  [-275, -138, 4, 3],
  [-293, -150, 4, 2],
  [-286, -139, 4, 4],
  [-329, -133, 6, 10],
  [-312, -119, 3, 3],
  [-295, -126, 3, 11],
  [-362, -115, 5, 4],
  [-353, -127, 5, 1],
  [-338, -137, 5, 3],
  [-310, -145, 7, 19],
  [-300, -151, 6, 1],
  [-288, -158, 6, 17],
  [-277, -154, 5, 4],
  [-281, -144, 4, 11],
  [-269, -146, 4, 3],
  [-260, -126, 6, 10],
  [-255, -119, 4, 8],
  [-273, -122, 4, 0],
  [-287, -113, 5, 11],
  [-318, -116, 4, 8],
  [-341, -110, 5, 4],
  [-330, -122, 4, 3],
  [-355, -105, 4, 11],
  [-303, -135, 4, 4],
  [-294, -137, 4, 0],
  [-283, -129, 4, 11],
  [-348, -118, 4, 10],
  [-271, -166, 4, 12],
  [-270, -161, 3, 13],
  [-268, -157, 3, 14],
  [-274, -165, 4, 15],
  [-310, -119, 3, 16],
  [-302, -116, 2, 12],
  [-323, -121, 4, 13],
  [-316, -125, 3, 14],
  [-296, -120, 3, 15],
  [-342, -128, 4, 16],
  [-286, -132, 3, 17],
  [-320, -141, 4, 18],
  [-305, -144, 4, 19]
 ]) {
  const rnd = treeRandom(cx, cz);
  for (let j = 0; j < 16; j++) {
   const a = j * 2.4,
    d = Math.sqrt(rnd()) * reach * 1.39,
    x = cx + Math.cos(a) * d,
    z = cz + Math.sin(a) * d * 0.67;
   const type = rnd() < 0.63 ? main : [12, 13, 14, 15, 16, 11][Math.floor(rnd() * 6)];
   const scale = 0.64 + rnd() * 0.52,
    r = forms[type][0] * scale,
    h = forms[type][1] * scale * (0.86 + 0.26 * rnd());
   if (clear(x, z) < r + 0.22 || plants.some(p => (x - p.x) ** 2 + (z - p.z) ** 2 < (0.88 * (r + p.r)) ** 2)) continue;
   const y = ground.height(x, z);
   if (Math.abs(y - ground.height(x + 0.45, z)) > 0.7) continue;
   plants.push({x, y, z, r, h, type});
  }
 }
 return plants;
}

// Paint a twig atlas from branching strokes and individual, two-tone
// lanceolate or ovate leaves. No photos are sampled.
function twigMap() {
 const canvas = document.createElement('canvas');
 canvas.width = 1536;
 canvas.height = 512;
 const c = canvas.getContext('2d')!,
  rand = treeRandom(32148544);
 for (let species = 0; species < 3; species++) {
  c.save();
  c.translate(256 + species * 512, 494);
  function shoot(x: number, y: number, bearing: number, len: number, depth: number) {
   const dx = Math.sin(bearing),
    dy = -Math.cos(bearing);
   c.beginPath();
   c.moveTo(x, y);
   c.lineTo(x + dx * len, y + dy * len);
   c.lineWidth = depth * 2 + 1.3;
   c.strokeStyle = '#9c8667';
   c.stroke();
   const pairs = depth ? 5 : species === 2 ? 9 : 5;
   for (let i = 0; i < pairs; i++)
    for (const side of [-1, 1]) {
     const t = (i + 0.5 + rand() * 0.4) / pairs,
      a = bearing + side * (0.38 + 0.87 * rand()) * (1.1 - 0.45 * t);
     const u = x + dx * len * t,
      v = y + dy * len * t;
     if (depth) {
      shoot(u, v, a, len * (0.48 - 0.32 * t), 0);
      continue;
     }
     const l = (species === 1 ? 18 : species === 2 ? 31 : 22) * (0.68 + rand() * 0.57),
      w = l * [0.32, 0.41, 0.102][species];
     c.save();
     c.translate(u, v);
     c.rotate(a);
     const light = 29 + rand() * 61;
     for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(0, 0);
      c.bezierCurveTo(w * s, -l * 0.24, w * s, -l * 0.68, 0, -l);
      c.fillStyle = 'hsl(' + (65 + rand() * 30) + ' 13% ' + (light + s * 6) + '%)';
      c.fill();
     }
     c.restore();
    }
  }
  shoot(0, 0, 0, 411, 1);
  shoot(0, -56, -0.48, 270, 1);
  shoot(0, -44, 0.47, 277, 1);
  c.restore();
 }
 const map = new T.CanvasTexture(canvas);
 map.anisotropy = 4;
 return map;
}

function vegetationMaterial(grass: boolean, phone: boolean, solid = false) {
 const material = new T.MeshStandardMaterial({
  map: grass || solid ? null : twigMap(),
  side: T.DoubleSide,
  vertexColors: true,
  alphaTest: grass || solid ? 0 : 0.19,
  roughness: 0.84
 });
 material.customProgramCacheKey = () => 'princes' + grass + phone + solid;
 material.onBeforeCompile = s => {
  s.uniforms.gardenTime = foliageTime;
  s.uniforms.gardenSeason = seasonAppearance;
  s.vertexShader =
   'uniform float gardenTime;uniform vec3 gardenSeason;\n' +
   s.vertexShader.replace(
    '#include <begin_vertex>',
    `
   #include <begin_vertex>
   vec3 root=instanceMatrix[3].xyz;
   float range=distance(root,cameraPosition);
   float gust=sin(root.x*.73+root.z*.44+gardenTime*1.87)+.46*sin(gardenTime*3.16+root.z*2.);
   vec3 season=gardenSeason;
   ${
    grass
     ? `
   float fade=1.-smoothstep(${phone ? '8.,13.' : '15.,26.'},range);
   float tip=max(position.y,0.);
   transformed.y*=fade*(1.-.65*season.z);
   transformed.x+=gust*.009*tip*tip;
   float greenness=vColor.g;
   float field=.5+.28*sin(root.x*.25+sin(root.z*.18))+.22*cos(root.z*.49+root.x*.13);
   vec3 straw=mix(vec3(.181,.212,.053),vec3(.434,.266,.072),field)*(.36+min(1.14,greenness*4.6));
   vColor.rgb=mix(vColor.rgb,straw,season.y*.96);
   vColor.rgb=mix(vColor.rgb,vec3(.38,.296,.208),season.z);
   transformed.y*=1.-smoothstep(.49,.93,season.z);
   `
     : `

   transformed.x+=.022*gust*max(0.,position.y)*(1.-smoothstep(10.,45.,range));
   vColor.rgb=mix(vColor.rgb,vec3(.56,.148,.022)*(.24+vColor.g*3.6)*vec3(1.,.7+.6*fract(root.x),1.),season.y*.82);
   `
   }
   vColor.rgb*=1.+season.x*vec3(.06,.12,-.05);
  `
   );
  if (grass)
   s.fragmentShader = s.fragmentShader.replace(
    '#include <normal_fragment_begin>',
    `
    #include <normal_fragment_begin>
    normal*=faceDirection;
   `
   );
  s.fragmentShader = s.fragmentShader.replace(
   '#include <lights_fragment_end>',
   `
   #include <lights_fragment_end>
   #if NUM_DIR_LIGHTS > 0
    reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*.115*max(0.,-dot(normal,directionalLights[0].direction));
   #endif`
  );
 };
 return material;
}

// Fold leaves around a vein. Five secondary twigs diverge from the
// shoot, with leaves in alternating pairs instead of a faceted envelope.
export function shootGeometry(family: number) {
 const random = treeRandom(3224, family);
 const xyz: number[] = [],
  rgb: number[] = [],
  uv: number[] = [],
  indices: number[] = [];
 function vertex(p: Point, tone: number) {
  xyz.push(...p);
  rgb.push(tone, tone, tone);
  uv.push((family + 0.5) / 3, 0.5);
 }
 function stick(a: Point, b: Point, w: number) {
  const i = xyz.length / 3;
  for (const p of [a, b]) {
   vertex(p.clone().add(new V(-w, 0, 0)), 0.26);
   vertex(p.clone().add(new V(w, 0, 0)), 0.34);
   vertex(p.clone().add(new V(0, 0, w)), 0.32);
  }
  indices.push(i, i + 1, i + 3, i + 3, i + 1, i + 4, i + 2, i, i + 5, i + 5, i, i + 3);
 }
 stick(new V(), new V(0, 0.93, 0), 0.009);
 for (let j = 0; j < 6; j++) {
  const a = j * 2.4,
   axis = new V(Math.cos(a), 0, Math.sin(a));
  const start = new V(0, 0.12 + 0.137 * j, 0),
   end = start.clone().addScaledVector(axis, 0.29 - 0.037 * j);
  end.y += 0.21 + 0.11 * random();
  stick(start, end, 0.005);
  for (let k = 0; k < 12; k++) {
   const t = 0.08 + 0.082 * k;
   const origin = start.clone().lerp(end, t);
   const angle = a + (k % 2 ? 1 : -1) * (0.58 + random() * 0.87);
   const length = (0.061 + 0.066 * random()) * (family === 2 ? 1.22 : 1);
   const dir = new V(Math.cos(angle), family === 2 ? 1.04 : 0.57 * random() - 0.08, Math.sin(angle)).normalize();
   const cross = new V(-Math.sin(angle), random() * 0.94 - 0.47, Math.cos(angle)).multiplyScalar(
    length * [0.32, 0.37, 0.135][family]
   );
   const middle = origin.clone().addScaledVector(dir, length * 0.5);
   const i = xyz.length / 3;
   const shade = (0.31 + 0.54 * random()) * (0.6 + origin.y * 0.62);
   vertex(origin, shade * 0.61);
   vertex(middle.clone().sub(cross).addScaledVector(dir, -0.011), shade * 0.86);
   vertex(middle.clone().add(new V(0, 0.009, 0)), shade * 1.15);
   vertex(middle.clone().add(cross).addScaledVector(dir, 0.009), shade);
   vertex(origin.clone().addScaledVector(dir, length), shade * 1.18);
   indices.push(i, i + 1, i + 2, i, i + 2, i + 3, i + 1, i + 4, i + 2, i + 2, i + 4, i + 3);
  }
 }
 const geo = new T.BufferGeometry();
 for (const [name, values] of [
  ['position', xyz],
  ['color', rgb],
  ['uv', uv]
 ] as const)
  geo.setAttribute(name, new T.Float32BufferAttribute(values, name === 'uv' ? 2 : 3));
 geo.setIndex(indices);
 geo.computeVertexNormals();
 return geo;
}
// Sort detail into stable batches. The first sprays trace the entire crown,
// so losing the shorter offshoots never changes a distant plant's profile.
export function understory(
 parent: T.Group,
 ground: Ground,
 phone: boolean,
 plants: ReturnType<typeof shrubs>,
 beds: T.Matrix4[][]
) {
 parent.userData.parkShrubs = plants.length;
 parent.userData.shrubTypes = new Set(plants.map(p => p.type)).size;
 const scattered = parent.parent?.getObjectByName('Spring shrubs') as T.InstancedMesh | undefined;
 const distant = scattered?.instanceMatrix.array.slice();
 const first = plants.length;
 if (scattered) {
  const matrix = new T.Matrix4();
  for (let i = 0; i < scattered.count; i++) {
   scattered.getMatrixAt(i, matrix);
   const x = matrix.elements[12],
    z = matrix.elements[14],
    r = new V().setFromMatrixScale(matrix).z;

   plants.push({x, y: ground.height(x, z), z, r, h: r * (1.02 + 0.24 * Math.sin(x)), type: i % 12});
  }
 }
 const leaves = vegetationMaterial(false, phone);
 const stem = new T.CylinderGeometry(0.48, 1, 1, 5, 1, true);
 const up = new V(0, 1, 0),
  obj = new T.Object3D();
 const sprays = new T.PlaneGeometry(1, 1, 2, 2).translate(0, 0.5, 0);
 const pos = sprays.attributes.position;
 for (let i = 0; i < pos.count; i++) pos.setZ(i, 0.23 * Math.abs(pos.getX(i)) + 0.21 * pos.getY(i) ** 2);
 sprays.computeVertexNormals();
 sprays.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(pos.count * 3).fill(1), 3));
 const groups = [0, 1, 2].map(f => {
  const geom = sprays.clone(),
   uv = geom.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + f) / 3);
  return geom;
 });
 const twigs = [0, 1, 2].map(shootGeometry);
 const solid = vegetationMaterial(false, phone, true);
 const batches = [0, 1, 2].map(level => {
  const wood = new T.MeshStandardMaterial({color: 0x604933});
  const meshes = [stem, ...(level === 2 ? twigs : groups)].map((geo, i) => {
   const count = i ? 42 * plants.filter(p => forms[p.type][2] === i - 1).length : level === 0 ? plants.length * 28 : 0;
   const m = new T.InstancedMesh(geo, i ? (level === 2 ? solid : leaves) : wood, count);
   m.count = 0;
   m.receiveShadow = true;
   m.castShadow = level === 0;
   parent.add(m);
   return m;
  });
  return meshes;
 });
 // A leafless spray forks off each retained stem in the dormant season.
 const brush = new Sprig(),
  barkTint = new T.Color(0x785641);
 const end = new V(0, 0.32, 0);
 brush.stem(new V(), end, 0.009, barkTint, 0.003);
 for (let i = 0; i < 6; i++) {
  const root = new V(0, 0.06 + i * 0.04, 0),
   a = 2.4 * i;
  const tip = root.clone().add(new V(0.115 * Math.cos(a), 0.14, 0.115 * Math.sin(a)));
  brush.stem(root, tip, 0.004, barkTint, 0.0015, 3);
  brush.stem(
   tip.clone().lerp(root, 0.48),
   tip.clone().add(new V(-0.082 * Math.sin(a), 0.02, 0.082 * Math.cos(a))),
   0.003,
   barkTint,
   0.001,
   3
  );
 }
 const winterWood = new T.InstancedMesh(brush.finish(), new T.MeshStandardMaterial({vertexColors: true}), first * 14);
 winterWood.name = 'Bare Princes twigs';
 winterWood.count = 0;
 parent.add(winterWood);
 const ends: number[][] = [];
 for (const {x, y, z, r, h, type} of plants) {
  const rnd = treeRandom(x, z),
   [, , family, tint, habit] = forms[type];
  const base = new V(x, y - 0.052, z);
  const color = new T.Color(tint).lerp(new T.Color(0x758058), 0.18);
  function branch(a: Point, b: Point, width: number, level: number) {
   obj.position.lerpVectors(a, b, 0.5);
   obj.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
   obj.scale.set(width, a.distanceTo(b), width);
   obj.updateMatrix();
   const m = batches[level][0];
   m.setMatrixAt(m.count++, obj.matrix);
  }
  const twist = tau * rnd();
  for (let j = 0; j < 14; j++) {
   const a = twist + j * 2.4,
    t = (j + rnd()) / 14;
   const radius =
    r *
    (habit === 4
     ? 1 - t
     : habit === 3
       ? 0.84 / Math.max(Math.abs(Math.sin(a)), Math.abs(Math.cos(a)))
       : Math.sqrt(1 - t * t)) *
    (habit === 3 ? 1 : 0.74 + 0.32 * rnd());
   const shoulder = base
    .clone()
    .add(new V(0.32 * radius * Math.cos(a), (0.11 + 0.46 * t) * h, 0.32 * radius * Math.sin(a)));
   const tip = base.clone().add(new V(0.72 * radius * Math.cos(a), (0.26 + 0.44 * t) * h, 0.72 * radius * Math.sin(a)));
   branch(base, shoulder, 0.017 * r, 0);
   branch(shoulder, tip, 0.011 * r, 0);
   if (ends.length < first) {
    obj.position.copy(tip);
    obj.rotation.set(0, a, -0.42 + 0.23 * Math.sin(a * 3), 'YXZ');
    obj.scale.set(r, h, r);
    obj.updateMatrix();
    winterWood.setMatrixAt(winterWood.count++, obj.matrix);
   }
   // Flowering forms bear short shoots near each branch tip.
   if (j % 2 === 0 && type >= 12 && type <= 16 && x > -380 && x < -248 && z > -175 && z < -106) {
    obj.position.copy(tip);
    obj.position.x += 0.13 * radius * Math.cos(a);
    obj.position.z += 0.13 * radius * Math.sin(a);
    obj.rotation.set(0, a, 0, 'YXZ');
    obj.rotateX(0.41);
    obj.scale.setScalar(0.46 * h);
    obj.updateMatrix();
    beds[[20, 23, 22, 21, 24][type - 12]].push(obj.matrix.clone());
   }
   for (let k = 0; k < 9; k++) {
    const level = k < 3 ? 0 : k < 6 ? 1 : 2;
    const dir = a + k * 2.4;
    const root = tip.clone().lerp(shoulder, k === 0 ? 0 : rnd() * (level === 2 ? 0.28 : 0.86));
    const len = (0.57 + 0.35 * rnd()) * (level === 2 ? 1 : 0.78);
    obj.position.copy(root);
    obj.rotation.set(0, dir, 0, 'YXZ');
    obj.rotateX((0.06 + 0.85 * rnd()) * (habit === 4 ? 0.48 : 1));
    obj.rotateY(2 * rnd() - 0.98);
    obj.scale.set(r * len * 0.77, h * len * 0.57, r * len * 0.74);
    obj.updateMatrix();
    const mesh = batches[level][family + 1];
    mesh.setColorAt(mesh.count, color.clone().multiplyScalar((0.72 + 0.46 * rnd()) * (0.78 + t * 0.57)));
    mesh.setMatrixAt(mesh.count++, obj.matrix);
   }
  }
  ends.push(batches.flat().map(m => m.count));
 }
 // Compact the visible ranges only when crossing a distance threshold.
 const tables = batches.flat().map((mesh, i) => ({
  mesh,
  i,
  mat: mesh.instanceMatrix.array.slice(0, mesh.count * 16),
  rgb: mesh.instanceColor?.array.slice(0, mesh.count * 3),
  key: ''
 }));
 return (eye: Point) => {
  const winter = seasonAppearance.value.z > 0.5;
  winterWood.visible = winter && Math.hypot(eye.x + 310, eye.y - 36, eye.z + 133) < 160;
  const distances = plants.map(p => Math.hypot(p.x - eye.x, p.z - eye.z, p.y - eye.y));
  const keys = (phone ? [110, 24, 9] : [165, 42, 16]).map(limit =>
   distances.map(d => (d < limit ? '1' : '0')).join('')
  );
  // Retain the existing distant silhouettes. Collapse just those
  // instances which now have detailed branches at the same location.
  if (scattered && distant && tables[0].key !== keys[0]) {
   scattered.instanceMatrix.array.set(distant);
   for (let j = 0; j < scattered.count; j++)
    if (keys[0][first + j] === '1') scattered.instanceMatrix.array.fill(0, j * 16, j * 16 + 12);
   scattered.instanceMatrix.needsUpdate = true;
  }
  for (const {mesh, i, mat, rgb} of tables) {
   const key = winter && i % 4 ? '' : keys[Math.floor(i / 4)];
   const table = tables[i];
   if (!key) {
    mesh.visible = false;
    table.key = '';
    continue;
   }
   if (table.key === key) continue;
   table.key = key;
   let n = 0,
    start = 0;
   for (let j = 0; j < plants.length; j++) {
    const end = ends[j][i];
    if (key[j] === '1') {
     mesh.instanceMatrix.array.set(mat.subarray(start * 16, end * 16), n * 16);
     if (rgb) mesh.instanceColor!.array.set(rgb.subarray(start * 3, end * 3), n * 3);
     n += end - start;
    }
    start = end;
   }
   mesh.count = n;
   mesh.visible = n > 0;
   mesh.instanceMatrix.needsUpdate = true;
   if (rgb) mesh.instanceColor!.needsUpdate = true;
   mesh.boundingSphere = null;
  }
 };
}

// Tufts share one mesh per distance tier. The near blade has a raised
// midrib and twists as it bends, so the two faces catch different light.
export function tuft(fold: boolean) {
 const p: number[] = [],
  c: number[] = [],
  idx: number[] = [],
  normals: number[] = [];
 const rand = treeRandom(1825);
 for (let j = 0; j < (fold ? 52 : 18); j++) {
  const x = (rand() - 0.5) * 0.17,
   z = (rand() - 0.5) * 0.17,
   a = tau * rand(),
   s = Math.sin(a),
   u = Math.cos(a);
  const w = (fold ? 0.0042 : 0.006) + 0.002 * rand(),
   h = 0.55 + 0.63 * rand(),
   lean = 0.022 + 0.112 * rand(),
   light = 0.65 + 0.66 * rand(),
   twist = rand() * 1.9 - 0.95;
  const b = p.length / 3;
  for (const t of fold ? [0, 0.42, 0.78, 1] : [0, 0.59, 1]) {
   const d = t * (0.32 + 0.68 * t) * lean;
   for (const k of t === 1 ? [0] : fold ? [-1, 0, 1] : [-1, 1]) {
    const side = k * w * (1 - 0.56 * t),
     ridge = fold && k === 0 && t < 1 ? w * 0.57 : 0;
    const along = d + ridge + side * Math.sin(twist * t);
    p.push(x + u * side + s * along, h * t - 0.06, z - s * side + u * along);
    const l = light * (0.13 + 1.08 * t) * (1 + 0.17 * k);
    normals.push(0.19 * s + 0.39 * k * u, 0.86, 0.19 * u - 0.39 * k * s);
    c.push(l * (0.87 + 0.32 * t), l, l * 0.98);
   }
  }
  if (fold) {
   for (let row = 0; row < 2; row++)
    for (let col = 0; col < 2; col++) {
     const i = b + 3 * row + col;
     idx.push(i, i + 1, i + 3, i + 3, i + 1, i + 4);
    }
   idx.push(b + 6, b + 7, b + 9, b + 7, b + 8, b + 9);
  } else idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3, b + 2, b + 3, b + 4);
 }
 const geom = new T.BufferGeometry();
 geom.setAttribute('position', new T.Float32BufferAttribute(p, 3));
 geom.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
 geom.setAttribute('color', new T.Float32BufferAttribute(c, 3));
 geom.setIndex(idx);
 return geom;
}

function lawn(
 parent: T.Object3D,
 mask: ReturnType<typeof lawnMask>,
 ground: Ground,
 phone: boolean,
 growth: (x: number, z: number) => number
) {
 const material = vegetationMaterial(true, phone);
 const meshes = [true, false].map(fold => {
  const mesh = new T.InstancedMesh(tuft(fold), material, fold ? (phone ? 1600 : 3600) : phone ? 6700 : 18600);
  mesh.name = fold ? 'Folded grass' : 'Meadow grass';
  mesh.userData.excludeFromAO = true;
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.receiveShadow = true;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  parent.add(mesh);
  return mesh;
 });
 const last = new V(Infinity, 0, 0),
  obj = new T.Object3D();
 const color = new T.Color();
 const radius = phone ? 14 : 27;
 return (eye: Point) => {
  // Under snow the shader lays every blade flat: draw none, and plant again in spring.
  if (seasonAppearance.value.z >= 0.93) {
   for (const mesh of meshes) mesh.visible = false;
   last.x = Infinity;
   return;
  }
  if (last.distanceToSquared(eye) < 0.25 && mask.current()) return;
  last.copy(eye);
  for (const mesh of meshes) {
   mesh.count = 0;
   mesh.visible = false;
  }
  if (eye.y - ground.height(eye.x, eye.z) > radius + 4) return;
  mask.update(eye.x, eye.z);
  for (let x = Math.floor(eye.x - radius); x <= eye.x + radius; x++)
   for (let z = Math.floor(eye.z - radius); z <= eye.z + radius; z++) {
    const d = Math.hypot(x + 0.5 - eye.x, z + 0.5 - eye.z);
    if (d > radius || ground.height(x, z) < 0.18 || (ground.roofs?.floor(x + 0.5, z + 0.5) ?? -Infinity) > -Infinity)
     continue;
    const rnd = treeRandom(x, z);
    for (let i = 0; i < 64; i++) {
     const u = x + ((i % 8) + rnd()) / 8,
      v = z + (Math.floor(i / 8) + rnd()) / 8;
     const rank = rnd(),
      t = rnd(),
      angle = rnd(),
      brightness = rnd();
     const lift = mask.sample(u, v);
     if (lift < 0) continue;
     const dist = (u - eye.x) ** 2 + (v - eye.z) ** 2;
     const near =
      dist < (phone ? 6 : 13) * (0.72 + 0.55 * t) || (dist < (phone ? 16 : 64) && rank < (phone ? 0.014 : 0.025));
     if (!near && rank > (phone ? 11 : 26) / Math.max(1, dist)) continue;
     const mesh = meshes[near ? 0 : 1];
     if (mesh.count >= mesh.instanceMatrix.count) continue;
     const patch = Math.sin(u * 0.86 + Math.sin(v * 3)) * 0.19 + 0.17 * Math.cos(v * 1.72 + u * 0.44) + 0.5;
     const height = (lift ? 0.093 : 0.143) + 0.075 * t + patch * 0.056;
     const y = ground.height(u, v);
     if (y < 0.18) continue;
     obj.position.set(u, y + lift - 0.009, v);
     obj.rotation.y = angle * tau;
     obj.scale.set(1, height * growth(u, v), 1);
     obj.updateMatrix();
     greens(u, v, color).multiplyScalar(0.67 + 0.65 * brightness);
     mesh.setMatrixAt(mesh.count, obj.matrix);
     mesh.setColorAt(mesh.count++, color);
    }
   }
  for (const mesh of meshes)
   if (mesh.count) {
    mesh.visible = true;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
   }
 };
}

export function createGarden(
 g: Geography,
 ground: CameraGround,
 vegetation: T.Object3D,
 landscape: T.Object3D,
 phone: boolean,
 roads: T.Mesh,
 vines: number[][][],
 district: number[][]
) {
 const group = new T.Group();
 group.name = 'Princes garden';
 // Like the crowns and shrubs of the city, leaves and petals stay out of
 // the occlusion pass: it draws them as solid cards, before they sway or fade.
 group.userData.excludeFromAO = true;
 const clear = margins(g);
 const earlier = new Set(vegetation.children);
 vegetation.add(group);
 const draw = paving(roads),
  mask = lawnMask(g, roads, landscape.userData.groundCover, vines, 0, draw);
 const bushes = shrubs(clear, ground);
 const tips: T.Matrix4[][] = flowers.map(() => []);
 const plants = understory(group, ground, phone, bushes, tips);
 const field = lawnMask(g, roads, landscape.userData.groundCover, vines, phone ? 50 : 120, draw);
 const distant = meadow(vegetation, ground, field, phone);
 const bases = treeBases(vegetation, ground, mask, phone, district);
 const bloom = borders(group, tips, phone, field, planting(ground, field, bushes, bases.growth));
 const grass = lawn(vegetation, mask, ground, phone, bases.growth);
 const conifers = pines(group, vegetation.userData.parkPines, phone);
 const rocks = outcrops(ground);
 landscape.add(rocks);
 const centre = new V(-307, 36, -129);
 const update = (eye: Point) => {
  rocks.visible = eye.distanceTo(centre) < 180;
  rocks.children[0].visible = seasonAppearance.value.z <= 0.5;
  plants(eye);
  conifers(eye);
  const refresh = !field.current();
  bases.update(eye);
  grass(eye);
  distant(eye);
  bloom(eye, refresh);
 };
 // Everything built here stands around the camera: the lake reflection leaves it out.
 return {update, parts: [...vegetation.children.filter(child => !earlier.has(child)), rocks]};
}
