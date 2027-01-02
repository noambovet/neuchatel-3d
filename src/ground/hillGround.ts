import * as THREE from 'three';
import {smoothNormals} from '../rendering/vertexStorage';
import {trimTerrain} from './terrainRange';
import type {TerrainGrid} from '../data/geography';
import {shadeGround} from '../rendering/hillLight';
import {cityImagery} from './centreImagery';
import {groundCover} from './green';
import {terraceSubgrade} from './hochbergTerraces';

// Material IDs are stored in a lossless, south-up mask.
// The relief and paving share vertices so that no ribbons float at junctions.
export function hillGround(t: TerrainGrid, paving: THREE.Texture, edge: number[][], light: THREE.Texture) {
 let geo = new THREE.PlaneGeometry(t.width, t.depth, t.columns - 1, t.rows - 1);
 geo.rotateX(-Math.PI / 2);
 geo.translate(t.minX + t.width / 2, 0, t.minZ + t.depth / 2);
 const pos = geo.attributes.position;
 for (let i = 0; i < pos.count; i++) {
  pos.setY(i, t.heights[i] - 429);
  // Bring the adjacent high and low rows inside the 35 cm surveyed shell.
  // Otherwise the diagonal of each half-metre cell protrudes through stone.
  const x = pos.getX(i),
   z = pos.getZ(i);
  const k = edge.findIndex(p => p[0] >= x);
  if (k <= 0) continue;
  const [a, b] = edge[k - 1],
   [c, d] = edge[k];
  const front = THREE.MathUtils.lerp(b, d, (x - a) / (c - a));
  const delta = z - front;
  if (delta >= -0.67 && delta < 0.33) pos.setZ(i, front + (delta < -0.17 ? -0.26 : -0.08));
 }
 // Retriangulate the terrace neighborhood at 25 cm rather than cutting
 // holes into the original 50 cm hill with a texture mask. Fine boundary
 // vertices are interpolated on the unchanged coarse edges, so the patch
 // remains watertight even where it meets the original grid.
 const fine = new THREE.PlaneGeometry(60, 32, 240, 128);
 fine.rotateX(-Math.PI / 2);
 fine.translate(-108, 0, -170);
 const pp = fine.attributes.position;
 const baseUv = geo.attributes.uv,
  baseIndex = geo.index!;
 const xyz = Array.from(pos.array),
  tex = Array.from(baseUv.array),
  indices: number[] = [];
 const inside = (i: number) => pos.getX(i) >= -138 && pos.getX(i) <= -78 && pos.getZ(i) >= -186 && pos.getZ(i) <= -154;
 for (let i = 0; i < baseIndex.count; i += 3) {
  const a = baseIndex.getX(i),
   b = baseIndex.getX(i + 1),
   c = baseIndex.getX(i + 2);
  if (!(inside(a) && inside(b) && inside(c))) indices.push(a, b, c);
 }
 for (let i = 0; i < pp.count; i++) {
  const x = pp.getX(i),
   z = pp.getZ(i);
  const u = ((x - t.minX) / t.width) * (t.columns - 1),
   v = ((z - t.minZ) / t.depth) * (t.rows - 1);
  const a = Math.floor(u),
   b = Math.floor(v),
   fx = u - a,
   fz = v - b;
  const y = (i: number, j: number) => pos.getY(j * t.columns + i);
  const height = THREE.MathUtils.lerp(
   THREE.MathUtils.lerp(y(a, b), y(a + 1, b), fx),
   THREE.MathUtils.lerp(y(a, b + 1), y(a + 1, b + 1), fx),
   fz
  );
  const edge = x === -138 || x === -78 || z === -186 || z === -154;
  xyz.push(x, edge ? height : terraceSubgrade(x, z, height), z);
  tex.push(u / (t.columns - 1), 1 - v / (t.rows - 1));
 }
 const offset = pos.count;
 for (const i of fine.index!.array) indices.push(offset + i);
 fine.dispose();
 geo.dispose();
 geo = new THREE.PlaneGeometry(1, 1);
 geo.clearGroups();
 geo.setAttribute('position', new THREE.Float32BufferAttribute(xyz, 3));
 geo.setAttribute('uv', new THREE.Float32BufferAttribute(tex, 2));
 geo.setIndex(indices);
 smoothNormals(geo);
 const aerial = cityImagery();
 // Paving and ground use the identical half-metre mesh. Select their colour
 // in a single fragment pass, retaining the independent layer controls.
 paving.flipY = false;
 paving.needsUpdate = true;
 paving.generateMipmaps = false;
 paving.magFilter = paving.minFilter = THREE.NearestFilter;
 const ground = new THREE.MeshStandardMaterial({map: paving, roughness: 1});
 ground.userData.seasonGrass = '(pavement&&id<24.?1.:0.)';
 const showRoads = {value: true},
  showTerrain = {value: true};
 ground.onBeforeCompile = s => {
  s.uniforms.uPhoto = {value: aerial};
  s.uniforms.uShowRoads = showRoads;
  s.uniforms.uShowTerrain = showTerrain;
  s.vertexShader = s.vertexShader
   .replace('#include <common>', '#include <common>\nvarying vec3 vHill;')
   .replace('#include <begin_vertex>', '#include <begin_vertex>\nvHill=position;');
  s.fragmentShader =
   groundCover +
   s.fragmentShader
    .replace(
     '#include <common>',
     `#include <common>
   uniform sampler2D uPhoto;
   uniform bool uShowRoads,uShowTerrain;
   varying vec3 vHill;
   float stoneRand(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`
    )
    .replace(
     '#include <map_fragment>',
     `
    float id=texture2D(map,vMapUv).r*255.;
    bool pavement=uShowRoads&&id>=10.;
    if(!pavement&&!uShowTerrain)discard;
    vec2 p=vHill.xz;
    vec3 photo=texture2D(uPhoto,vec2((p.x+3000.)/6000.,1.-(p.y+2500.)/5000.)).rgb;
    vec2 d=min(p-vec2(-262.,-230.),vec2(-66.,-94.)-p);
    float blend=smoothstep(0.,9.,min(d.x,d.y));
    float green=smoothstep(.0,.038,photo.g-photo.r);
    float grain=fract(sin(dot(floor(p*15.),vec2(41.3,17.1)))*4537.);
    vec3 base=mix(vec3(.224,.204,.158),vec3(.084,.134,.047),green)*(.83+.30*grain);
    diffuseColor.rgb=mix(photo,base,blend*.88);
    if(!pavement)diffuseColor.rgb=mix(diffuseColor.rgb,turf(diffuseColor.rgb,p,length(fwidth(p)),.4),green*blend);
    // The street and square use staggered shallow fans of granite.
    // Keep the course phase continuous across parking and carriageway.
    bool road=id>70.&&id<81., plaza=id>110.&&id<117.;
    bool slabs=id>165.&&id<231., walk=id>117.&&id<120.;
    bool gutter=id>230.,landing=id>81.&&id<84.;
    p=plaza?mat2(.883,.469,-.469,.883)*p:mat2(.924,.3815,-.3815,.924)*p;
    // Use exact edges along the parked cars, independent of mask resolution.
    vec2 local=p+mat2(.924,.3815,-.3815,.924)*vec2(176.54,127.04);
    float across=local.y, edge=abs(across)-(across>0.?4.335:2.175);
    if(local.x>2.4&&local.x<37.2&&edge>-.25&&edge<1.6){
     walk=edge>=.16&&edge<1.5;
     slabs=edge>=0.&&edge<.16;
     gutter=edge<0.&&edge>-.14&&across<0.;
     road=!walk&&!slabs&&!gutter;
    }
    vec2 size=slabs?vec2(.44,.245):walk?vec2(.36,.225):landing?vec2(.124,.104):vec2(.16,.13);
    vec2 tile=p/size;
    if(road||plaza){
     // Fold adjacent arches into one field. A row never jumps on a fan boundary.
     float q=fract(p.x/1.48)-.5;
     p.y+=.014*clumps(p*1.8);
     tile=vec2(p.x/.107,(p.y+.36*(1.-sqrt(1.-3.63*q*q)))/.093);
    }
    vec2 aa=max(fwidth(tile),vec2(.0001));
    tile.x+=floor(tile.y)*.5+.32*stoneRand(vec2(floor(tile.y),1.));
    vec2 f=fract(tile);
    float fleck=stoneRand(floor(p*124.))-.5;
    vec2 bevel=smoothstep(vec2(.005),vec2(.05)+aa*.48,min(f,1.-f)+fleck*.019);
    float detail=1.-smoothstep(.32,1.08,max(aa.x,aa.y));
    float hue=stoneRand(floor(tile))-.5;
    vec3 color=road?vec3(.148,.129,.115):landing?vec3(.255,.195,.163):walk?vec3(.315,.289,.241):vec3(.241,.218,.19);
    if(slabs)color=vec3(.426,.393,.332);
    if(gutter)color=vec3(.083,.077,.069);
    if(id<50.){
     // Fine pale garden gravel from M18; preserve the surveyed paving mask.
     color=looseGround(vec3(.365,.324,.246),vHill.xz,length(fwidth(vHill.xz)),1.);
     detail=0.;
    }
    float relief=(.49*hue-.49*(1.-bevel.x*bevel.y)+.1*(f.y-.5))*detail;
    if(road||plaza||landing)color+=vec3(.041,.006,-.024)*(stoneRand(floor(tile)+73.)-.5)*detail;
    relief+=.17*clumps(p*.69)+.13*clumps(p*6.)*detail;
    if(pavement)diffuseColor.rgb=color*(.99+relief+.08*fleck+.044*sin(p.x*.72)*sin(p.y*1.25));
    if(pavement&&id<24.){
     // Keep mown strips and grass flecks inside the surveyed lawn mask.
     float growth=.5+.27*sin(p.x*.72)*sin(p.y*1.25)+.18*sin(p.y*.64+p.x*.32);
     vec3 lawn=mix(vec3(.067,.132,.038),vec3(.162,.208,.054),growth);
     diffuseColor.rgb=turf(lawn,p,length(fwidth(p)),1.);
    }
   `
    )
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(pavement)roughnessFactor=.86;');
  shadeGround(s, light);
 };
 const terrain = new THREE.Mesh(geo, ground);
 terrain.receiveShadow = true;
 terrain.name = 'Hill relief';
 trimTerrain(terrain);
 const roads = new THREE.Mesh(geo, ground);
 roads.receiveShadow = true;
 roads.name = 'Continuous stone paving';
 roads.visible = false;
 return {
  terrain,
  roads,
  setLayers(land: boolean, streets: boolean) {
   showTerrain.value = land;
   showRoads.value = streets;
   roads.visible = !land && streets;
  }
 };
}
