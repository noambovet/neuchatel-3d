import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {Raycaster, Vector3} from 'three';
import {createSeyon} from '../../src/history/shore/seyon.ts';

const dispose = mesh => {
 for (const piece of mesh.children) piece.geometry.dispose();
 mesh.children[0].material.dispose();
};

test('the diversion dries the bed and each bridge leaves in its own year, on jumps in either direction', () => {
 const {mesh, update} = createSeyon();
 const [water, bed, ...decks] = mesh.children;
 assert.equal(mesh.visible, false);
 assert.equal(decks.length, 5);
 // Petites-Boucheries, Boutiques, the central crossing, Poste and Pont-Neuf.
 const ends = [1846, 1847, 1850, 1850, 1850];
 for (const year of [1776, 1830, 1843, 1842.9, 1946, 1850, 1845.5, 1846, 1847, 1849.9, 1769, 1768, 1776, 2023]) {
  update(year);
  assert.equal(mesh.visible, year >= 1769 && year < 1850);
  assert.equal(water.visible, year >= 1769 && year < 1843);
  assert.equal(bed.visible, year >= 1843 && year < 1850);
  decks.forEach((deck, i) => assert.equal(deck.visible, year >= 1769 && year < ends[i], `crossing ${i} in ${year}`));
 }
 assert.ok(mesh.children.reduce((sum, piece) => sum + piece.geometry.index.count / 3, 0) < 700);
 // The dry bed keeps the banks of the river and stops at the last crossing.
 assert.equal(bed.geometry.index.count, water.geometry.index.count - 18);
 dispose(mesh);
});

test('the open water follows the street survey and passes beneath five distinct crossings', () => {
 const {mesh, update} = createSeyon();
 update(1776);
 const ray = new Raycaster(new Vector3(), new Vector3(0, -1, 0));
 const levels = (x, z) => {
  ray.ray.origin.set(x, 30, z);
  return ray.intersectObject(mesh).map(hit => hit.point.y);
 };
 const {roads} = JSON.parse(readFileSync('public/data/geography.json'));
 const outlet = [56, 60, 62, 64, 66, 67].map(z => levels(56, z).at(-1));
 assert.ok(outlet[0] > 5 && outlet.at(-1) < 0);
 assert.ok(outlet.slice(1).every((height, i) => height < outlet[i]));
 const points = roads
  .find(road => road.id === 758400646)
  .points.slice(0, -1)
  .reverse();
 let last = Infinity;
 for (let i = 1; i < points.length; i++) {
  for (let j = 1; j < 20; j++) {
   const [x, z] = points[i].map((v, k) => points[i - 1][k] + ((v - points[i - 1][k]) * j) / 20);
   const water = levels(x, z).at(-1);
   assert.ok(water <= last && water > 5, 'downstream at ' + z);
   last = water;
  }
 }
 for (const [x, z, slope] of [
  [-4, -211, -0.44],
  [22.4, -148.65, -0.28],
  [36, -88, 0.07],
  [48.36, 0.14, 0.32],
  [56, 50, 0.1]
 ]) {
  const hits = levels(x, z);
  assert.ok(Math.abs(hits[0] - hits.at(-1) - 0.46) < 0.001, 'deck clearance at ' + z);
  for (const dx of [-7, 7]) assert.ok(levels(x + dx, z + slope * dx).length);
 }
 for (const [x, z] of [
  [-10, -230],
  [14, -170],
  [30, -115],
  [41, -50],
  [52, 25]
 ]) {
  // Adjacent faces can both hit on the same seam.
  assert.equal(new Set(levels(x, z).map(h => h.toFixed(3))).size, 1);
  assert.deepEqual(levels(x + 6, z), []);
 }
 dispose(mesh);
});
