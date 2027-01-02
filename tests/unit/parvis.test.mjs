import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {roundBend} from '../../src/ground/parvis.ts';

test('the Collégiale walk eases the bend without detaching either end or changing neighbouring kerbs', () => {
 const {curbs} = JSON.parse(readFileSync('public/data/hill.json', 'utf8'));
 const result = curbs.map(roundBend);
 const changed = result.filter((p, i) => p !== curbs[i]);
 assert.equal(changed.length, 1);
 const walk = changed[0],
  source = curbs[result.indexOf(walk)];
 assert.deepEqual(walk[0], source[0]);
 assert.deepEqual(walk.at(-1), source.at(-1));
 const bend = p =>
  Math.max(
   ...p.slice(1, -1).map(([x, z], i) => Math.hypot(p[i][0] + p[i + 2][0] - 2 * x, p[i][1] + p[i + 2][1] - 2 * z))
  );
 assert.ok(bend(walk.slice(-25)) < bend(source.slice(-25)) * 0.5);
 for (const [i, [x, z]] of walk.entries()) assert.ok(Math.hypot(x - source[i][0], z - source[i][1]) < 1.5);
});
