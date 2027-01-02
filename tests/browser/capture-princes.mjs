// Optional local comparison. Run on each build and keep the captures outside the checkout.
import {mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {serve} from './server.mjs';

const folder = mkdtempSync(join(tmpdir(), 'princes-'));
console.log(folder);
const server = await serve();
const browser = await chromium.launch({args: ['--use-angle=metal', '--enable-gpu']});
try {
 for (const phone of [false, true]) {
  const page = await browser.newPage({
   viewport: phone ? {width: 430, height: 780} : {width: 1200, height: 700},
   hasTouch: phone
  });
  page.on('pageerror', console.error);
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
   ['park', [-304, 107, -48], [-302, 32, -120]],
   ['grove', [-314, 38, -128], [-286, 39, -134]],
   ['bend', [-334, 35, -95], [-278, 30, -105]],
   ['bridge', [-268, 39, -133], [-266, 41, -151]],
   ['deck', [-275, 44, -148.4], [-254.78, 47.6, -155.43]]
  ]) {
   await page.evaluate(({position, target}) => window.neuchatel.goTo('', {position, target, fov: 55}), {
    position,
    target
   });
   await page.waitForTimeout(3000);
   for (const hour of [14, 20]) {
    await page.locator('#time').evaluate((input, h) => {
     input.value = h;
     input.dispatchEvent(new Event('input'));
    }, hour);
    await page.waitForTimeout(650);
    await page.screenshot({path: join(folder, (phone ? 'phone-' : '') + name + hour + '.png')});
   }
  }
  await page.close();
 }
} finally {
 await browser.close();
 await server.close();
}
