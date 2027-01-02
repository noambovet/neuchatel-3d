import * as THREE from 'three';
import {firstYear} from '../era.ts';

// Rue du Seyon (OSM 758400646), downstream to Place Pury. Scene metres
// x, z, inferred surface above lake, optional crossing width, dz/dx and
// the first year without the crossing.
// See docs/history-seyon.md and docs/history-1776-streets.md. The earlier
// Pont-Neuf stands in for the predecessor of the 1799 reconstruction.
// The water leaves in 1843. The dry bed stays open until the street proxy of 1850.
const diverted = 1843,
 paved = 1850;
// The bridges outlive the river (Allanfranchini, entries 254, 380, 495 to 498). Boutiques
// went in 1847 and Pont-Neuf in 1850. Petites-Boucheries stood in 1844 and lost its stalls
// in 1845, shortly before the bridge: 1846 is an estimate. The two others are not dated
// and stay until the bed is paved.
const reach = [
 [-49, -315, 9.88],
 [-39, -298, 9.42],
 [-26, -271, 8.89],
 [-13, -241, 8.08],
 [-4, -211, 7.55, 5, -0.44, 1846],
 [22.4, -148.65, 6.8, 10, -0.28, 1847],
 [30, -115, 6.45],
 [36, -88, 6.15, 9, 0.07, paved],
 [38, -71, 6.05],
 [43, -39, 5.85],
 [48.36, 0.14, 5.64, 6, 0.32, paved],
 [56, 50, 5.64, 8, 0.1, 1850],
 // Inferred outlet from the last crossing to the notch in the reconstructed bank.
 [56, 60, 5.55]
];

export function createSeyon() {
 let positions: number[] = [],
  colors: number[] = [],
  indices: number[] = [];
 const material = new THREE.MeshStandardMaterial({vertexColors: true});
 const mesh = new THREE.Group();
 mesh.visible = false;
 const parts: [THREE.Mesh, number, number][] = [];
 // Close the triangles emitted so far as one part, shown from `start` until `end`.
 function part(start: number, end: number) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const piece = new THREE.Mesh(geometry, material);
  piece.receiveShadow = true;
  mesh.add(piece);
  parts.push([piece, start, end]);
  positions = [];
  colors = [];
  indices = [];
 }
 // Extrude an open section along each segment, shading the water
 // under the two coping stones. Duplicate the corners for flat normals.
 function strip(a: number[], b: number[], profile: number[][], crossing?: number[]) {
  for (let i = 1; i < profile.length; i++) {
   const n = positions.length / 3;
   for (const [dx, dy, tint] of [profile[i - 1], profile[i]]) {
    for (const [x, z, y] of [a, b]) {
     if (crossing) {
      const [cx, cz, level, , slope] = crossing;
      positions.push(cx + z, level + y + dy, cz + z * slope - dx);
     } else positions.push(x + dx, y + dy, z);
     colors.push(...new THREE.Color(tint).toArray());
    }
   }
   indices.push(n, n + 1, n + 2, n + 2, n + 1, n + 3);
  }
 }
 const stone = 0xc6ad89,
  shade = 0x796654,
  edge = 0x224849,
  blue = 0x37747a,
  mud = 0x6f6250,
  silt = 0x8a7a63;
 const channel = (rim: number, floor: number) => [
  [-5, -1, shade],
  [-5, 0.36, stone],
  [-4.3, 0.36, stone],
  [-4.3, 0, rim],
  [-3.1, 0, floor],
  [3.1, 0, floor],
  [4.3, 0, rim],
  [4.3, 0.36, stone],
  [5, 0.36, stone],
  [5, -1, shade]
 ];
 const section = channel(edge, blue);
 for (let i = 1; i < reach.length; i++) strip(reach[i - 1], reach[i], section);
 // Carry only the water down the bank into the lake, without projecting quay walls.
 strip(reach[reach.length - 1], [56, 67, -0.35], section.slice(3, 7));
 part(firstYear, diverted);
 // The same banks over a dry floor, from the diversion until the street is made.
 for (let i = 1; i < reach.length; i++) strip(reach[i - 1], reach[i], channel(mud, silt));
 part(diverted, paved);
 for (const point of reach) {
  const width = point[3];
  if (!width) continue;
  const half = width / 2;
  // Cross the channel along the approach streets. Rotate the section
  // through a quarter turn and shear the deck to match the junction.
  const deck = [
   [-half, 0.1, shade],
   [-half, 1, stone],
   [-half + 0.45, 1, stone],
   [-half + 0.45, 0.46, shade],
   [half - 0.45, 0.46, shade],
   [half - 0.45, 1, stone],
   [half, 1, stone],
   [half, 0.1, shade]
  ];
  strip([0, -5, 0], [0, 5, 0], deck, point);
  const ramp = deck.map(([x, h, tint]) => [x, h === 0.1 ? -0.8 : h, tint]);
  strip([0, -11, -1.25], [0, -5, 0], ramp, point);
  strip([0, 5, 0], [0, 11, -1.25], ramp, point);
  part(firstYear, point[5]);
 }
 return {
  mesh,
  update(year: number) {
   for (const [piece, start, end] of parts) piece.visible = year >= start && year < end;
   mesh.visible = year >= firstYear && year < paved;
  }
 };
}
