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
  // Squeeze the triangles which cross the stair trench into the
  // thickness of the two retaining walls. Preserve the tread and landings.
  if (x >= -205 && x <= -191 && z >= -142 && z <= -129) {
   const side = (x + 201.15) * 0.88 - (z + 141.08) * 0.474;
   const delta = Math.abs(side) - 2.54;
   if (Math.abs(delta) < 0.71) {
    const shift = Math.sign(side) * delta * 0.88;
    pos.setX(i, x - 0.88 * shift);
    pos.setZ(i, z + 0.474 * shift);
   }
  }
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
 // Only the distances from pave-hill use interpolation. The shader
 // fetches all discrete materials at their original pixel centres.
 paving.magFilter = paving.minFilter = THREE.LinearFilter;
 const ground = new THREE.MeshStandardMaterial({map: paving, roughness: 1});
 ground.userData.seasonGrass = '(pavement&&id<24.?1.:0.)';
 const showRoads = {value: true},
  showTerrain = {value: true};
 ground.onBeforeCompile = s => {
  s.uniforms.uPhoto = {value: aerial};
  s.uniforms.uShowRoads = showRoads;
  s.uniforms.uShowTerrain = showTerrain;
  s.fragmentShader =
   groundCover +
   s.fragmentShader
    .replace(
     '#include <common>',
     `#include <common>
   uniform sampler2D uPhoto;
   uniform bool uShowRoads,uShowTerrain;`
    )
    .replace(
     '#include <map_fragment>',
     `
    ivec2 res=textureSize(map,0);
    float id=round(texelFetch(map,min(ivec2(vMapUv*vec2(res)),res-1),0).r*255.);
    if(id>150.&&id<182.){
     float dist=texture2D(map,vMapUv).r*255.;
     if(abs(dist-id)<3.)id=dist;
     id=id<159.?76.:id<166.?246.:id<174.?188.:118.;
    }
    bool pavement=uShowRoads&&id>=10.;
    if(!pavement&&!uShowTerrain)discard;
    vec2 p=vec2(-262.,-94.)+vMapUv*vec2(196.,-136.);
    vec3 photo=texture2D(uPhoto,vec2((p.x+3000.)/6000.,1.-(p.y+2500.)/5000.)).rgb;
    vec2 d=min(p-vec2(-262.,-230.),vec2(-66.,-94.)-p);
    float blend=smoothstep(0.,9.,min(d.x,d.y));
    float green=smoothstep(.0,.038,photo.g-photo.r);
    float noiseValue=grain(floor(p*15.))+.5;
    vec3 base=mix(vec3(.224,.204,.158),vec3(.084,.134,.047),green)*(.83+.30*noiseValue);
    diffuseColor.rgb=mix(photo,base,blend*.88);
    if(!pavement||id>35.&&id<64.)diffuseColor.rgb=mix(diffuseColor.rgb,turf(diffuseColor.rgb,p,length(fwidth(p)),.4),green*blend);
    bool road=id==76.||id==78., plaza=id==115.;
    bool slabs=id>165.&&id<231., walk=id==118.;
    bool gutter=id>230.,landing=id==82.;
    mat2 axis=mat2(.924,.3815,-.3815,.924);
    vec2 local=axis*(p+vec2(176.54,127.04));
    p=plaza?mat2(.883,.469,-.469,.883)*p:axis*p;
    float across=local.y, edge=abs(across)-(across>0.?4.335:2.175);
    if(local.x>2.4&&local.x<37.2&&edge>-.25&&edge<1.6){
     walk=edge>=.16&&edge<1.5;
     slabs=edge>=0.&&edge<.16;
     gutter=edge<0.&&edge>-.14&&across<0.;
     road=!walk&&!slabs&&!gutter;
    }
    vec2 size=slabs?vec2(.57,.26):walk?vec2(.275,.168):landing?vec2(.124,.104):vec2(.16,.13);
    vec2 tile=p/size;
    if(road||plaza){
     float wave=sin(p.y*1.8), q=fract(p.x/1.57+.058*wave)-.5;
     p.y+=.019*clumps(p*1.8);
     tile=vec2((p.x+.046*wave)/.106,(p.y+.63*q*q)/.096);
    }
    vec2 aa=max(fwidth(tile),vec2(.0001));
    tile.x+=floor(tile.y)*.5+.32*grain(vec2(floor(tile.y),1.))+.16;
    vec2 f=fract(tile);
    float fleck=grain(floor(p*124.));
    vec2 bevel=smoothstep(vec2(.005),vec2(.05)+aa*.48,min(f,1.-f)+fleck*.019);
    float detail=1.-smoothstep(.32,1.08,max(aa.x,aa.y));
    float hue=grain(floor(tile));
    vec3 color=road?vec3(.188,.17,.149):landing?vec3(.218,.17,.146):walk?vec3(.296,.264,.216):vec3(.241,.218,.19);
    if(slabs)color=vec3(.367,.335,.281);
    if(gutter)color=vec3(.112,.105,.091);
    if(id<64.){
     color=(id==35.?vec3(.17,.145,.101):vec3(.365,.324,.246))*(1.+.38*clumps(p*21.));
     if(id>35.)color=mix(color,diffuseColor.rgb,smoothstep(34.,64.,id+5.*clumps(p*6.)));
     detail=0.;
    }
    float relief=(.39*hue-.35*(1.-bevel.x*bevel.y)+.09*(f.y-.5))*detail;
    if(road||plaza||landing)color+=vec3(.033,.006,-.021)*grain(floor(tile)+73.)*detail;
    relief+=.24*clumps(p*.69)+.20*clumps(p*6.)*detail;
    if(pavement)diffuseColor.rgb=color*(.99+relief+.08*fleck);
    if(pavement&&id<24.){
     diffuseColor.rgb=turf(vec3(.109,.176,.048),p,length(fwidth(p)),1.);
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
 const roads = terrain.clone();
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
