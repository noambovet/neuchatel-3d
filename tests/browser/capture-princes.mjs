// Optional local comparison. Run on each build and keep the captures outside the checkout.
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {develop, serve} from './server.mjs';

const folder = mkdtempSync(join(tmpdir(), 'princes-'));
console.log(folder);
const fast = process.argv.includes('--quick');
const server = process.argv.includes('--dev') ? await develop() : await serve();
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 for (const phone of fast ? [false] : [false, true]) {
  const page = await browser.newPage({
   viewport: phone ? {width: 430, height: 780} : {width: 1200, height: 700},
   hasTouch: phone
  });
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  page.on('console', msg => {
   if (msg.text().startsWith('grass range')) console.log(msg.text());
   if (msg.type() === 'error') errors.push(msg.text().slice(-700));
  });
  await page.goto(server.origin);
  await page.waitForFunction(() => window.neuchatel?.ready, null, {timeout: 90000});
  await page.keyboard.press('h');
  console.log(
   await page.evaluate(() => {
    const {ground} = window.neuchatel;
    return Array.from({length: 28}, (_, i) => ground.height(-279.45 + 0.945 * i, -146.87 - 0.328 * i).toFixed(1));
   })
  );
  for (const [name, position, target] of [
   ['court', [-279, 49, -175], [-268, 37, -164]],
   ['pine', [-321, 45, -103], [-341, 44, -121]],
   ['jardin', [535, 6, -302], [553, 4, -319]],
   ['bark', [-302.2, 36, -118.2], [-300, 35, -119]],
   ['slope', [-326, 36, -119], [-279, 37, -137]],
   ['macro', [-306, 35, -116], [-304.9, 34, -115.65]],
   ['blades', [-306, 34.25, -116], [-303, 33.15, -115]],

   ['rives', [830, 4, -168], [815, 2, -181]],
   ['bridge', [-268, 39, -133], [-266, 41, -151]],
   ['shrubs', [-303, 36, -122], [-289, 34, -119]],
   ['grass', [-306, 35, -116], [-296, 33, -115]],
   ['rock', [-264, 37.5, -144], [-251, 40, -147]],
   ['park', [-304, 107, -48], [-302, 32, -120]],
   ['grove', [-314, 38, -128], [-286, 39, -134]],
   ['bend', [-334, 35, -95], [-278, 30, -105]],
   ['deck', [-275, 44, -148.4], [-254.78, 47.6, -155.43]]
  ]) {
   if (fast && !['jardin', 'slope', 'grass', 'bridge', 'bark', 'court', 'pine'].includes(name)) continue;
   if (['macro', 'blades', 'jardin', 'rives', 'bark'].includes(name)) {
    const y = await page.evaluate(([x, , z]) => window.neuchatel.ground.height(x, z), position);
    position[1] = y + (name === 'macro' ? 0.35 : name === 'blades' ? 0.47 : 1.8);
    target[1] = y + (name === 'bark' ? 1.28 : name === 'blades' ? -0.32 : 0);
   }
   await page.evaluate(
    ({position, target, name}) => window.neuchatel.goTo('', {position, target, fov: name === 'macro' ? 26 : 55}),
    {
     name,
     position,
     target
    }
   );
   await page.waitForTimeout(3200);
   await page.waitForFunction(() => window.neuchatel.layers.vegetation.getObjectByName('Princes garden'), null, {
    timeout: 30000
   });
   if (['court', 'slope', 'jardin', 'rives'].includes(name)) {
    const counts = [];
    // End in spring so the paving check covers every stem.
    for (const date of ['2026-06-21', '2026-04-20']) {
     await page.locator('#date').evaluate((input, d) => {
      input.value = d;
      input.dispatchEvent(new Event('change', {bubbles: true}));
     }, date);
     await page.waitForTimeout(850);
     counts.push(
      await page.evaluate(
       () => window.neuchatel.layers.vegetation.getObjectByName('Princes garden').userData.flowerCounts
      )
     );
    }
    const [summer, spring] = counts.map(a => a.reduce((s, n) => s + n, 0));
    console.log(name, 'spring', spring, 'summer', summer);
    if (!summer || spring < summer * 2 || counts[1].length !== 30 || counts[1].some(n => !n))
     throw Error('Seasonal coverage at ' + name);
   }
   // Independent check in world coordinates. No tuft may reach the
   // rendered street triangles, including under the strongest gust.
   const checked = await page.evaluate(() => {
    const {
     camera,
     layers: {roads, vegetation}
    } = window.neuchatel;
    const pos = roads.geometry.attributes.position.array,
     index = roads.geometry.index.array;
    const {x, z} = camera.position;
    let tested = 0;
    for (const distant of [false, true]) {
     const extent = distant ? 150 : 30;
     const scale = distant ? 6 : 20,
      size = 2 * extent * scale,
      canvas = document.createElement('canvas');
     canvas.width = canvas.height = size;
     const ctx = canvas.getContext('2d');
     ctx.setTransform(scale, 0, 0, scale, size / 2 - x * scale, size / 2 - z * scale);
     ctx.lineWidth = distant ? 0.82 : 0.48;
     ctx.lineJoin = 'round';
     for (let i = 0; i < index.length; i += 3) {
      const a = 3 * index[i],
       b = 3 * index[i + 1],
       c = 3 * index[i + 2];
      if (
       Math.min(pos[a], pos[b], pos[c]) > x + extent ||
       Math.max(pos[a], pos[b], pos[c]) < x - extent ||
       Math.min(pos[a + 2], pos[b + 2], pos[c + 2]) > z + extent ||
       Math.max(pos[a + 2], pos[b + 2], pos[c + 2]) < z - extent
      )
       continue;
      ctx.beginPath();
      ctx.moveTo(pos[a], pos[a + 2]);
      ctx.lineTo(pos[b], pos[b + 2]);
      ctx.lineTo(pos[c], pos[c + 2]);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
     }
     const pixels = ctx.getImageData(0, 0, size, size).data;
     if (distant)
      for (const mesh of vegetation.getObjectByName('Princes garden').children) {
       if (!mesh.visible || !mesh.name.startsWith('Princes flowers ')) continue;
       const m = mesh.instanceMatrix.array;
       for (let i = 0; i < mesh.count; i++) {
        const u = Math.floor((m[i * 16 + 12] - x) * scale + size / 2),
         v = Math.floor((m[i * 16 + 14] - z) * scale + size / 2);
        if (pixels[4 * (u + v * size) + 3] > 127)
         throw Error('Flower entered paving at ' + m[i * 16 + 12] + ',' + m[i * 16 + 14]);
       }
      }
     for (const name of distant ? ['Long grass'] : ['Folded grass', 'Meadow grass']) {
      const mesh = vegetation.getObjectByName(name);
      if (!mesh?.visible) continue;
      const m = mesh.instanceMatrix.array;
      for (let i = 0; i < mesh.count; i++) {
       const u = Math.floor((m[i * 16 + 12] - x) * scale + size / 2),
        v = Math.floor((m[i * 16 + 14] - z) * scale + size / 2);
       if (pixels[4 * (u + v * size) + 3] > 127)
        throw Error(name + ' entered paving at ' + m[i * 16 + 12] + ',' + m[i * 16 + 14]);
       tested++;
      }
     }
    }
    const {shrubTypes} = vegetation.getObjectByName('Princes garden').userData;
    if (shrubTypes !== 20) throw Error('Missing plant variety');
    const far = vegetation.getObjectByName('Long grass');
    let farthest = 0;
    if (far?.visible)
     for (let i = 0; i < far.count; i++) {
      const m = far.instanceMatrix.array;
      const d = Math.hypot(m[i * 16 + 12] - x, m[i * 16 + 14] - z);
      if (d < (innerWidth < 500 ? 50 : 120)) farthest = Math.max(d, farthest);
     }
    if (tested)
     console.log(
      'grass range',
      farthest,
      'park shrubs',
      vegetation.getObjectByName('Princes garden').userData.parkShrubs
     );
    if (tested && far?.visible && farthest < (innerWidth < 500 ? 35 : 80))
     throw Error('Short grass range: ' + farthest);
    return tested;
   });
   console.log(name, checked, 'tufts checked');
   if (['blades', 'jardin', 'rives'].includes(name) && !checked) throw Error('Missing grass in ' + name);
   for (const hour of fast ? [14] : [14, 20]) {
    await page.locator('#time').evaluate((input, h) => {
     input.value = h;
     input.dispatchEvent(new Event('input'));
    }, hour);
    await page.waitForTimeout(650);
    console.log(
     name,
     hour,
     await page.evaluate(() => {
      const {calls, triangles} = window.neuchatel.renderer.info.render;
      return [calls, triangles];
     })
    );
    await page.screenshot({path: join(folder, (phone ? 'phone-' : '') + name + hour + '.png')});
   }
  }
  if (errors.length) throw Error(errors.join('\n'));
  await page.close();
 }
} finally {
 await browser.close();
 await server.close();
}
