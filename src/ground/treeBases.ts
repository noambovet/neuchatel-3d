import * as T from 'three';
import type {CameraGround} from './cameraGround';
import {timber} from '../rendering/patina';
import {groundCover} from './green';
import {treeRandom} from './planting';
import type {lawnMask} from './lawnMask';

const tau = 2 * Math.PI;
type Tree = {
 x: number;
 y: number;
 z: number;
 radius: number;
 height: number;
 turn: number;
 garden: boolean;
 upright: boolean;
 pine: boolean;
};
const tones = [0x796957, 0x938b7c, 0x80705e, 0xaea996, 0x785c45, 0x9a8968, 0x72614d, 0x746859];

// Ring centres follow the existing district knee or the survey trunk.
// Flutes widen into buttresses only at the collar, never at a branch tip.
export function bole(garden: boolean, upright: boolean) {
 const p: number[] = [],
  uv: number[] = [],
  faces: number[] = [];
 const rings = [-0.055, -0.015, 0, 0.018, 0.043, 0.078, 0.125, 0.18, 0.226, 0.29, 0.36, 0.405, 0.43];
 const sides = 36;
 for (let j = 0; j < rings.length; j++) {
  const t = rings[j],
   u = Math.max(0, t);
  const swell = Math.exp(-u * 34);
  const dx = garden
   ? upright
    ? 0
    : 0.18 * Math.min(1, u / 0.226)
   : 0.013 * Math.sin(u * 7.7) - Math.max(0, u - 0.24) * 0.065;
  const dz = garden ? (upright ? 0 : (-0.12 * u) / 0.41) : -0.008 * Math.sin(u * 9) + Math.max(0, u - 0.24) * 0.065;
  for (let i = 0; i < sides; i++) {
   const a = (tau * i) / sides;
   const lobe = Math.cos(6 * a + 0.55 * Math.sin(3 * a) + u * 6);
   const width =
    (garden ? 1.12 - 1.62 * u : 1.13 - 1.42 * u) +
    (0.43 + 0.26 * lobe) * swell +
    0.056 * Math.cos(3 * a + u * 10) +
    0.033 * Math.cos(a * 13 - u * 9);
   const r = width * (1 - T.MathUtils.smoothstep(u, 0.37, 0.43) * 0.43);
   p.push(r * Math.cos(a), t, r * Math.sin(a));
   uv.push(dx, dz, garden ? 1 : 0);
   if (j) {
    const k = (j - 1) * sides + i,
     l = (j - 1) * sides + ((i + 1) % sides);
    faces.push(k, k + sides, l, l, k + sides, l + sides);
   }
  }
 }
 const geo = new T.BufferGeometry();
 geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
 geo.setAttribute('bend', new T.Float32BufferAttribute(uv, 3));
 geo.setIndex(faces);
 geo.computeVertexNormals();
 return geo;
}

function bark() {
 const mat = new T.MeshStandardMaterial({roughness: 0.97});
 mat.onBeforeCompile = s => {
  s.vertexShader =
   'attribute vec3 bend; varying vec3 trunk; varying vec2 kind;\n' +
   s.vertexShader.replace(
    '#include <begin_vertex>',
    `
   #include <begin_vertex>
   float radius=length(instanceMatrix[0].xyz);
   float h=length(instanceMatrix[1].xyz);
   vec2 foot=instanceMatrix[3].xz;
   float seed=fract(dot(foot,vec2(.537,.167)));
   kind=vec2(seed,instanceColor.r-instanceColor.b);
   transformed.xz+=bend.xy*mix(radius/.023,1.,bend.z)/radius;
   trunk=position*vec3(radius,h,radius)+vec3(seed*42.,0.,seed*17.);
  `
   );
  s.fragmentShader =
   'varying vec3 trunk; varying vec2 kind;\n' +
   groundCover +
   s.fragmentShader
    .replace(
     '#include <color_fragment>',
     `
   #include <color_fragment>
   vec2 q=abs(dFdx(trunk.x))+abs(dFdy(trunk.x))>abs(dFdx(trunk.z))+abs(dFdy(trunk.z))?trunk.xy:trunk.zy;
   float detail=1.-smoothstep(.009,.05,length(fwidth(q)));
   float knot=clumps(q*vec2(4.,2.));
   q.x+=.035*clumps(q*vec2(3.,1.4))+.014*clumps(q*vec2(12.,5.))+.008*sin(q.y*4.+kind.x*21.);
   float plates=clumps(q*vec2(22.,3.8));
   float fibre=clumps(q*vec2(76.,13.));
   float grainy=clumps(q*125.);
   float cleft=1.-smoothstep(.008,.084,abs(plates+.26*fibre+.12*grainy));
   float lenticel=smoothstep(.26,.46,clumps(q*vec2(9.,79.)));
   float deep=smoothstep(.04,.115,kind.y);
   float lichen=smoothstep(.16,.38,knot+.25*grainy+.17*fibre);
   float scale=.45+.38*deep+.2*kind.x;
   float shade=1.+.44*plates+detail*(.47*fibre+.4*grainy-cleft*(.24+.25*deep)-.31*lenticel)*scale;
   // Scattered, elliptical callus ridges around old branch scars.
   vec2 cell=q*vec2(2.2,.74);
   vec2 scar=(fract(cell)-.5)*vec2(1.,1.64);
   float knotRadius=length(scar)+.007*fibre;
   float rim=1.-smoothstep(.004,.022,abs(knotRadius-.093));
   float old=step(.21,grain(floor(cell)))*detail;
   shade+=old*(.31*rim-.4*(1.-smoothstep(.032,.081,knotRadius)));
   shade*=.69+.31*smoothstep(.0,.58,trunk.y);
   diffuseColor.rgb*=shade;
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.28,.296,.19),lichen*.39);
   float moss=(1.-smoothstep(.03,.68,trunk.y))*smoothstep(-.15,.27,knot+.24*grainy+.14*plates);
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.049,.073,.018)*shade,moss*.81);
  `
    )
    .replace(
     '#include <normal_fragment_begin>',
     `
   #include <normal_fragment_begin>
   float relief=(.002*plates-.0018*cleft+.0008*fibre+.005*rim*old)*detail*scale;
   vec3 dx=dFdx(vViewPosition),dy=dFdy(vViewPosition);
   vec3 a=cross(dy,normal),b=cross(normal,dx);
   float det=dot(dx,a);
   normal=normalize(normal+sign(det)*(dFdx(relief)*a+dFdy(relief)*b)/max(abs(det),.00001));
  `
    );
 };
 return mat;
}

export function treeBases(
 parent: T.Object3D,
 ground: CameraGround,
 mask: ReturnType<typeof lawnMask>,
 phone: boolean,
 district: number[][]
) {
 const trees: Tree[] = [];
 const m = new T.Matrix4();
 for (const child of parent.children) {
  if (child.name !== 'Survey trunks') continue;
  const mesh = child as T.InstancedMesh;
  for (let i = 0; i < mesh.instanceMatrix.count; i++) {
   mesh.getMatrixAt(i, m);
   const e = m.elements;
   trees.push({
    x: e[12],
    y: e[13],
    z: e[14],
    radius: Math.hypot(e[0], e[2]) * 0.023,
    height: e[5],
    turn: Math.atan2(-e[2], e[0]),
    garden: false,
    upright: false,
    pine: i >= mesh.userData.broad
   });
  }
 }
 const count = parent.userData.districtTrees;
 if (count)
  for (const [i, [x, y, z, h, r]] of parent.userData.leafEmitters.slice(-count).entries()) {
   trees.push({
    x,
    y,
    z,
    radius: r * 0.076,
    height: h,
    turn: 0,
    garden: true,
    upright: district[i][3] === 2,
    pine: false
   });
  }
 const material = bark(),
  limit = phone ? 90 : 260;
 const stems = [0, 1, 2].map(kind => new T.InstancedMesh(bole(kind > 0, kind === 2), material, limit));
 const root = new T.InstancedMesh(
  new T.CylinderGeometry(0.61, 1, 1, 8, 1, true),
  new T.MeshStandardMaterial({roughness: 1}),
  limit * 24
 );
 root.material.onBeforeCompile = timber;
 root.name = 'Flared roots';
 for (const mesh of [...stems, root]) {
  mesh.count = 0;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  parent.add(mesh);
 }
 // A metre grid also thins grass around the flared foot.
 const bases = new Map<number, Tree[]>();
 for (const p of trees) {
  const key = Math.floor(p.x / 4) * 10000 + Math.floor(p.z / 4);
  if (!bases.has(key)) bases.set(key, []);
  bases.get(key)!.push(p);
 }
 function growth(x: number, z: number) {
  let value = 1;
  for (let i = Math.floor((x - 1.6) / 4); i <= Math.floor((x + 1.6) / 4); i++)
   for (let j = Math.floor((z - 1.6) / 4); j <= Math.floor((z + 1.6) / 4); j++) {
    const items = bases.get(i * 10000 + j);
    if (items)
     for (const p of items)
      value = Math.min(
       value,
       T.MathUtils.smoothstep((p.x - x) ** 2 + (p.z - z) ** 2, p.radius ** 2, 13 * p.radius ** 2)
      );
   }
  return 0.22 + 0.78 * value;
 }
 const last = new T.Vector3(Infinity, 0, 0),
  obj = new T.Object3D(),
  up = new T.Vector3(0, 1, 0);
 function update(eye: T.Vector3) {
  if (last.distanceToSquared(eye) < 2) return;
  last.copy(eye);
  root.count = 0;
  for (const mesh of stems) mesh.count = 0;
  const distance = (p: Tree) => (p.x - eye.x) ** 2 + (p.z - eye.z) ** 2 + (p.y - eye.y) ** 2;
  const span = phone ? 18 : 35,
   local: Tree[] = [];
  for (let i = Math.floor((eye.x - span) / 4); i <= Math.floor((eye.x + span) / 4); i++)
   for (let j = Math.floor((eye.z - span) / 4); j <= Math.floor((eye.z + span) / 4); j++) {
    const items = bases.get(i * 10000 + j);
    if (items) for (const tree of items) if (distance(tree) < span * span) local.push(tree);
   }
  const nearby = local.sort((a, b) => distance(a) - distance(b)).slice(0, limit);
  if (nearby.length) mask.update(eye.x, eye.z);
  for (const p of nearby) {
   const {x, y, z, radius: r, height: h, turn, garden} = p;
   const rnd = treeRandom(x, z, 769),
    tone = new T.Color(tones[p.pine ? 4 : Math.floor(rnd() * tones.length)]);
   const mesh = stems[garden ? (p.upright ? 2 : 1) : 0];
   obj.position.set(x, y, z);
   obj.scale.set(r, h, r);
   obj.rotation.set(0, turn, 0);
   obj.updateMatrix();
   mesh.setColorAt(mesh.count, tone);
   mesh.setMatrixAt(mesh.count++, obj.matrix);
   if (distance(p) > (phone ? 12 : 24) ** 2 || mask.sample(x, z) < 0 || r < 0.11) continue;
   for (let i = 0; i < 6; i++) {
    const angle = (i * tau) / 6 - turn + 0.23 * (rnd() - 0.5),
     length = r * (2.8 + rnd() * 2.1);
    let a = new T.Vector3(x, y + 0.91 * r, z);
    for (let j = 1; j <= 4; j++) {
     const t = j * 0.25,
      d = length * t,
      theta = angle + 0.24 * Math.sin(4 * t + i);
     const u = x + d * Math.cos(theta),
      v = z + d * Math.sin(theta),
      lift = mask.sample(u, v);
     if (lift < 0) break;
     const floor = ground.height(u, v) + lift;
     if (Math.abs(floor - y) > d * 0.75 + 0.25) break;
     const b = new T.Vector3(u, floor + r * (0.22 - 0.38 * t), v);
     const w = r * 0.53 * (1.12 - t);
     obj.position.lerpVectors(a, b, 0.5);
     obj.scale.set(w, a.distanceTo(b) + w * 0.35, w);
     obj.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize());
     obj.updateMatrix();
     root.setColorAt(root.count, tone.clone().multiplyScalar(0.56));
     root.setMatrixAt(root.count++, obj.matrix);
     a = b;
    }
   }
  }
  for (const mesh of [...stems, root]) {
   mesh.visible = mesh.count > 0;
   mesh.instanceMatrix.needsUpdate = true;
   if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }
 }
 return {update, growth};
}
