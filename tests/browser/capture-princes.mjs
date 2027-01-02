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
  page.on('pageerror', console.error);
  page.on('console', msg => {
   if (msg.type() === 'error') console.error(msg.text().slice(0, 700));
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
   ['bridge', [-268, 39, -133], [-266, 41, -151]],
   ['shrubs', [-303, 36, -122], [-289, 34, -119]],
   ['grass', [-306, 35, -116], [-296, 33, -115]],
   ['rock', [-264, 37.5, -144], [-251, 40, -147]],
   ['park', [-304, 107, -48], [-302, 32, -120]],
   ['grove', [-314, 38, -128], [-286, 39, -134]],
   ['bend', [-334, 35, -95], [-278, 30, -105]],
   ['deck', [-275, 44, -148.4], [-254.78, 47.6, -155.43]]
  ]) {
   await page.evaluate(({position, target}) => window.neuchatel.goTo('', {position, target, fov: 55}), {
    position,
    target
   });
   await page.waitForTimeout(3200);
   await page.waitForFunction(() => window.neuchatel.layers.vegetation.getObjectByName('Princes garden'), null, {
    timeout: 30000
   });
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
  await page.close();
 }
} finally {
 await browser.close();
 await server.close();
}
