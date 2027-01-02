import * as T from 'three';
import {Sprig} from './princesFlowers';
import {seasonAppearance} from './season';
import {treeRandom} from './planting';
import {foliageTime} from './vegetation';
import {timber} from '../rendering/patina';
const V = T.Vector3;
type Tree = {x: number; y: number; z: number; h: number; r: number};
type Survey = Tree & {
 crown: T.InstancedMesh;
 index: number;
 trunks: T.InstancedMesh;
 pineTrunks: T.InstancedMesh;
 deciduous: number;
};

// A needle spray along a central rachis. Light through the fresh tips,
// older dark needles in the fork. Draw once for all tiers.
function needles() {
 const canvas = document.createElement('canvas');
 canvas.width = 384;
 canvas.height = 512;
 const c = canvas.getContext('2d')!,
  rand = treeRandom(386);
 function line(x: number, y: number, u: number, v: number, width: number, tone: number) {
  c.strokeStyle = 'rgb(' + tone + ',' + tone + ',' + tone + ')';
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.stroke();
 }
 line(192, 0, 192, 502, 4, 91);
 for (let i = 0; i < 49; i++) {
  const t = i / 49,
   side = i % 2 ? 1 : -1;
  const start = 8 + t * 443;
  const dx = side * (60 + 95 * rand()) * (1 - t * 0.74),
   dy = 34 + 76 * rand() * (1 - t * 0.8);
  line(192, start, 192 + dx, start + dy, 2, 156);
  for (let j = 0; j < 65; j++) {
   const k = rand(),
    x = 192 + k * dx,
    y = start + k * dy;
   const a = Math.atan2(dy, dx) + (j % 2 ? 1 : -1) * (0.35 + 0.79 * rand());
   const len = 12 + 18 * rand();
   line(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len, 1.44 + rand(), 117 + 69 * k + rand() * 63);
  }
 }
 const map = new T.CanvasTexture(canvas);
 map.anisotropy = 4;
 return map;
}
export function boughs({x, z, h, r}: Tree, phone: boolean) {
 const wood = new Sprig(),
  leaf = new Sprig(),
  uv: number[] = [];
 const rnd = treeRandom(x, z),
  bark = new T.Color(0x80644f);
 const levels = (phone ? 12 : 17) + (h > 20 ? 3 : 0),
  radius = Math.min(h, 14) * 0.021;
 const colour = new T.Color().setHSL(0.238 + 0.072 * rnd(), 0.32 + 0.22 * rnd(), 0.262 + 0.051 * rnd());
 const leader = (t: number) => new V(0.18 * t * t * Math.sin(t * 7), h * t, 0.14 * t * t);
 // Taper continuously from the already fluted base to the tip.
 for (let i = 0; i < 15; i++) {
  const thick = (t: number) => radius * (1 - (0.966 * t) / 15);
  wood.stem(leader(i / 15), leader((i + 1) / 15), thick(i), bark, thick(i + 1), 12);
 }
 function spray(p: T.Vector3, q: T.Vector3, width: number, angle: number) {
  const side = new V(-Math.sin(angle), 0.35 * (rnd() - 0.5), Math.cos(angle)).multiplyScalar(width);
  const mid = p.clone().lerp(q, 0.56);
  mid.y -= 0.12 * width;
  const col = colour.clone().multiplyScalar(0.79 + 0.48 * rnd());
  for (let k = 0; k < 3; k++) {
   const v = [p, mid, q][k],
    w = [0.42, 1, 0.41][k];
   const i = leaf.vertex(v.clone().addScaledVector(side, -w), col, 0.59 + 0.27 * k);
   leaf.vertex(v.clone().addScaledVector(side, w), col, 0.65 + 0.31 * k);
   uv.push(0, 1 - k * 0.5, 1, 1 - k * 0.5);
   if (k) leaf.indices.push(i - 2, i - 1, i, i, i - 1, i + 1);
  }
 }
 const start = 0.21 + 0.12 * rnd();
 for (let i = 0; i < levels; i++) {
  const t = i / levels,
   at = start + t * (1 - start);
  const phase = i * 2.4 + rnd(),
   branches = i < 2 ? 4 : 5 + Math.floor(rnd() * 3);
  for (let j = 0; j < branches; j++) {
   const a = phase + (j * 6.283) / branches + 0.35 * rnd(),
    u = new V(Math.cos(a), 0, Math.sin(a)),
    v = new V(-u.z, 0, u.x);
   const joint = leader(at + 0.026 * rnd()),
    dry = i < 2 || rnd() < 0.09;
   const length = r * (1 - t) ** 0.77 * (dry ? 0.21 + 0.4 * rnd() : 0.64 + 0.29 * rnd());
   const curve = rnd() * 0.21 - 0.105;
   const point = (f: number) => {
    const pos = joint
     .clone()
     .addScaledVector(u, length * f)
     .addScaledVector(v, length * curve * f * f);
    pos.y += length * ((-0.54 + 0.34 * t) * f + 0.39 * f ** 3);
    return pos;
   };
   const size = 0.014 + 0.067 * (1 - t);
   for (let k = 0; k < 4; k++)
    wood.stem(point(k * 0.25), point((k + 1) * 0.25), size * (1 - k * 0.21), bark, size * (0.79 - k * 0.21), 5);
   const parts = phone ? 8 : 12;
   for (let k = 0; k < parts; k++) {
    const f = 0.18 + 0.8 * (k / parts),
     origin = point(f),
     sign = k % 2 ? 1 : -1;
    const span = Math.min(1.4, length * 0.52) * (1.04 - 0.58 * f) * (0.8 + 0.43 * rnd());
    const end = origin
     .clone()
     .addScaledVector(u, span * 0.79)
     .addScaledVector(v, span * sign * 0.74);
    end.y -= span * (0.38 + rnd() * 0.44);
    wood.stem(origin, end, 0.013, bark, 0.003, 3);
    if (dry) continue;
    for (let m = 0; m < (phone ? 3 : 5); m++) {
     const base = origin.clone().lerp(end, m * 0.21);
     const tip = base
      .clone()
      .addScaledVector(u, span * (0.25 + 0.37 * rnd()))
      .addScaledVector(v, span * sign * (0.05 + 0.34 * rnd()));
     tip.y -= span * (0.3 + 0.68 * rnd());
     spray(base, tip, span * (0.22 + 0.21 * rnd()), a + sign * (0.2 + rnd()));
    }
   }
   if (!dry) spray(point(0.69), point(1.05), Math.min(0.32, length * 0.27), a);
  }
 }
 const foliage = leaf.finish();
 foliage.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
 return {wood: wood.finish(), foliage};
}
export function pines(parent: T.Group, trees: Survey[] = [], phone: boolean) {
 const mat = new T.MeshStandardMaterial({
  vertexColors: true,
  side: T.DoubleSide,
  roughness: 0.91,
  map: needles(),
  alphaTest: 0.37
 });
 mat.onBeforeCompile = s => {
  s.uniforms.time = foliageTime;
  s.vertexShader =
   'uniform float time;\n' +
   s.vertexShader.replace(
    '#include <begin_vertex>',
    `
 #include <begin_vertex>
 transformed.x+=.038*(1.-uv.y)*sin(1.62*time+position.z+position.y*.61);
 `
   );
 };
 const bark = new T.MeshStandardMaterial({vertexColors: true, roughness: 0.96});
 bark.onBeforeCompile = timber;
 const records = trees.map(tree => {
  const {x, y, z, crown, index, trunks, pineTrunks, deciduous} = tree;
  const group = new T.Group();
  group.position.set(x, y, z);
  group.name = 'Princes pine';
  const swap = (mesh: T.InstancedMesh, i: number) => {
   const original = new T.Matrix4();
   mesh.getMatrixAt(i, original);
   const stub = original.clone().scale(new V(0.00001, 0.00001, 0.00001));
   return (on: boolean) => {
    mesh.setMatrixAt(i, on ? stub : original);
    mesh.instanceMatrix.needsUpdate = true;
   };
  };
  const replace = [swap(crown, index), swap(trunks, index + deciduous), swap(pineTrunks, index)];
  group.visible = false;
  parent.add(group);
  return {group, replace, tree};
 });
 return (eye: T.Vector3) => {
  for (const {group, replace, tree} of records) {
   const near = eye.distanceTo(group.position) < (phone ? 77 : 128);
   if (near && !group.children.length) {
    const {wood, foliage} = boughs(tree, phone);
    group.add(new T.Mesh(wood, bark), new T.Mesh(foliage, mat));
    for (const part of group.children) part.castShadow = part.receiveShadow = true;
   }
   if (group.visible !== near) {
    for (const toggle of replace) toggle(near);
    group.visible = near;
   }
   if (near) group.children[1].visible = seasonAppearance.value.z <= 0.5;
  }
 };
}
