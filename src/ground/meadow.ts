import * as T from 'three';
import type {CameraGround} from './cameraGround';
import type {lawnMask} from './lawnMask';
import {treeRandom} from './planting';
import {seasonAppearance} from './season';
import {foliageTime} from './vegetation';

// Continuous colour field in world metres, shared by close blades and
// the three intersecting sprays in each distant tuft.
export function greens(x: number, z: number, c: T.Color) {
 const band = Math.sin(x * 0.067 + Math.sin(z * 0.11)) * 0.5 + Math.sin(z * 0.16 + x * 0.04) * 0.5;
 const fleck = 0.5 + 0.23 * Math.sin(x * 0.86 + Math.sin(z * 3)) + 0.21 * Math.cos(z * 1.72 + x * 0.44);
 return c.setRGB(
  0.022 + 0.061 * fleck + 0.016 * band,
  0.068 + 0.108 * fleck + 0.022 * band,
  0.031 + 0.03 * fleck - 0.015 * band
 );
}

function spray() {
 const canvas = document.createElement('canvas');
 canvas.width = 512;
 canvas.height = 128;
 const ctx = canvas.getContext('2d')!,
  rnd = treeRandom(71993);
 for (let i = 0; i < 750; i++) {
  const x = rnd() * 512,
   lean = (rnd() - 0.5) * 96,
   h = 35 + 90 * rnd(),
   w = 1.4 + 2.3 * rnd();
  const v = 80 + rnd() * 170;
  ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')';
  ctx.beginPath();
  ctx.moveTo(x - w, 128);
  ctx.quadraticCurveTo(x + lean * 0.18 - w, 128 - h * 0.62, x + lean, 128 - h);
  ctx.quadraticCurveTo(x + lean * 0.18 + w, 128 - h * 0.62, x + w, 128);
  ctx.fill();
 }
 const map = new T.CanvasTexture(canvas);
 map.anisotropy = 2;
 return map;
}

export function meadow(parent: T.Object3D, ground: CameraGround, mask: ReturnType<typeof lawnMask>, phone: boolean) {
 const range = phone ? 50 : 120,
  reach = range + 15;
 const geo = new T.BufferGeometry(),
  p: number[] = [],
  uv: number[] = [],
  normal: number[] = [],
  index: number[] = [];
 for (let i = 0; i < 3; i++) {
  const a = (i * Math.PI) / 3,
   base = p.length / 3;
  for (const y of [0, 1])
   for (const k of [-1, 1]) {
    p.push(0.39 * k * Math.cos(a), y, 0.39 * k * Math.sin(a));
    uv.push(0.5 + 0.5 * k, y);
    normal.push(0, 1, 0);
   }
  index.push(base, base + 1, base + 2, base + 1, base + 3, base + 2);
 }
 geo.setAttribute('position', new T.Float32BufferAttribute(p, 3));
 geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
 geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3));
 geo.setIndex(index);
 const material = new T.MeshStandardMaterial({map: spray(), side: T.DoubleSide, alphaTest: 0.46, roughness: 1});
 material.customProgramCacheKey = () => 'meadow' + range;
 material.onBeforeCompile = s => {
  s.uniforms.gust = foliageTime;
  s.uniforms.season = seasonAppearance;
  s.vertexShader =
   'uniform float gust; uniform vec3 season;\n' +
   s.vertexShader.replace(
    '#include <begin_vertex>',
    `
   #include <begin_vertex>
   vec3 root=instanceMatrix[3].xyz;
   float d=distance(cameraPosition,root);
   float fade=smoothstep(${phone ? '3.,9.' : '5.,15.'},d)*(1.-smoothstep(${range * 0.7}.,${range}.,d));
   float steep=abs(cameraPosition.y-root.y)/max(d,.01);
   transformed*=fade*(1.-smoothstep(.11,.38,steep));
   transformed.x+=.02*transformed.y*sin(root.x*.73+root.z*.44+gust*1.87);
   vColor.rgb*=mix(vec3(.29,.34,.33),vec3(1.3,1.26,1.2),position.y);
   float greenness=vColor.g;
   float field=.5+.28*sin(root.x*.25+sin(root.z*.18))+.22*cos(root.z*.49+root.x*.13);
   vec3 straw=mix(vec3(.181,.212,.053),vec3(.434,.266,.072),field)*(.36+min(1.14,greenness*4.6));
   vColor.rgb=mix(vColor.rgb,straw,season.y*.96);
   vColor.rgb=mix(vColor.rgb,vec3(.38,.296,.208),season.z);
   transformed.y*=1.-smoothstep(.49,.93,season.z);
   vColor.rgb*=1.+season.x*vec3(.06,.12,-.05);
  `
   );
  s.fragmentShader = s.fragmentShader.replace(
   '#include <normal_fragment_begin>',
   `
   #include <normal_fragment_begin>
   normal*=faceDirection;
  `
  );
 };
 // Populate a larger area than is visible. Camera rotation and short
 // walks only change the shader fade, never the deterministic placement.
 const mesh = new T.InstancedMesh(geo, material, Math.ceil(Math.PI * (reach + 2) ** 2) * 4);
 mesh.count = 0;
 mesh.name = 'Long grass';
 mesh.userData.excludeFromAO = true;
 mesh.frustumCulled = false;
 mesh.receiveShadow = true;
 parent.add(mesh);
 const last = new T.Vector3(Infinity, 0, 0),
  obj = new T.Object3D(),
  color = new T.Color();
 return (eye: T.Vector3) => {
  // The shader lays the tufts flat under snow.
  mesh.visible = seasonAppearance.value.z < 0.93 && eye.y - ground.height(eye.x, eye.z) < range;
  if (!mesh.visible || (last.distanceToSquared(eye) < 100 && mask.current())) return;
  last.copy(eye);
  mask.update(eye.x, eye.z);
  mesh.count = 0;
  const cx = Math.floor(eye.x),
   cz = Math.floor(eye.z);
  for (let x = cx - reach; x <= cx + reach; x++)
   for (let z = cz - reach; z <= cz + reach; z++) {
    if ((x - cx) ** 2 + (z - cz) ** 2 > reach * reach) continue;
    if ((ground.roofs?.floor(x + 0.5, z + 0.5) ?? -Infinity) > -Infinity) continue;
    for (let i = 0; i < 4; i++) {
     const seed = Math.sin(x * 23.21 + z * 19.12 + i * 78.45) * 971.3;
     const u = x + 0.25 + (i & 1) * 0.5 + 0.197 * Math.sin(seed),
      v = z + 0.25 + (i >> 1) * 0.5 + 0.197 * Math.cos(seed * 1.7);
     const lift = mask.sample(u, v);
     if (lift < 0) continue;
     const y = ground.height(u, v);
     if (y < 0.18) continue;
     const a = ground.height(u + 0.4, v) - ground.height(u - 0.4, v),
      b = ground.height(u, v + 0.4) - ground.height(u, v - 0.4);
     if (Math.abs(a) + Math.abs(b) > 1.1) continue;
     const theta = seed * 0.079;
     obj.position.set(u, y + lift - 0.035, v);
     obj.rotation.y = theta;
     obj.scale.set(1, (lift ? 0.17 : 0.23) + 0.06 + 0.06 * Math.cos(seed), 1);
     obj.updateMatrix();
     const m = obj.matrix.elements;
     m[1] = (m[0] * a + m[2] * b) / 0.8;
     m[9] = (m[8] * a + m[10] * b) / 0.8;
     mesh.setMatrixAt(mesh.count, obj.matrix);
     mesh.setColorAt(mesh.count++, greens(u, v, color).multiplyScalar(1 + 0.22 * Math.sin(seed * 0.4)));
    }
   }
  if (mesh.count)
   for (const attribute of [mesh.instanceMatrix, mesh.instanceColor!]) {
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, mesh.count * attribute.itemSize);
    attribute.needsUpdate = true;
   }
 };
}
