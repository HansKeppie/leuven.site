import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://127.0.0.1:8787', out = 'shots/pottery'] = process.argv.slice(2);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(origin).hostname));
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1032, height: 652 }, hasTouch: true });
page.setDefaultTimeout(22000);
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => {
  if (/shader error|webgl.*invalid/i.test(m.text())) errors.push(m.text());
});
const button = name => page.getByRole('button', { name, exact: true });
const panel = page.locator('.pottery-view[open]');
const shot = name => page.screenshot({ path: join(out, name + '.jpg'), quality: 81 });
async function load() {
  await page.goto(origin + '/?roam=95,73,2.22&light=day', { waitUntil: 'domcontentloaded' });
  await page.locator('.explore:enabled').waitFor();
  await page.evaluate(() => {
    const post = window.lb.e.post, render = post.render;
    post.render = function (scene, cam, ...args) {
      window.pot = scene.getObjectByName('Steengoed');
      return render.call(this, scene, cam, ...args);
    };
  });
}
async function find(label, prompt) {
  await page.locator('.explore').tap();
  await page.getByRole('searchbox').fill('keramiek');
  await button(label).tap();
  await button(prompt).waitFor();
  await page.waitForFunction(() => window.pot && !window.lb.e.city.pending);
  await page.waitForTimeout(500);
}
const pot = () => page.evaluate(() => ({
  weights: window.pot.morphTargetInfluences,
  color: window.pot.material.color.getHexString(),
}));
try {
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', window.innerWidth < 500 ? '"mini"' : '"medium"');
  });
  await load();
  await find('Pottery · Parijsstraat', 'Shape pottery (F)');
  await shot('approach');
  const start = await page.evaluate(() => window.lb.U.uTorch.value.z);
  await page.keyboard.down('w');
  await page.waitForFunction(z => window.lb.U.uTorch.value.z < z - .84, start);
  await page.keyboard.up('w');
  await page.keyboard.press('f');
  await panel.waitFor();
  await page.waitForTimeout(500);
  await shot('wheel');
  const clay = { weights: [0, 0, 0], color: 'cc8b6a' };
  assert.deepEqual(await pot(), clay);
  await button('Cobalt').click();
  await button('Pull up the walls').click();
  await button('Round the belly').waitFor();
  assert.deepEqual((await pot()).weights, [1, 0, 0]);
  await page.keyboard.press('Escape');
  await button('Shape pottery (F)').click();
  await button('Pull up the walls').waitFor();
  assert.deepEqual(await pot(), clay);
  await button('Cobalt').click();
  await button('Pull up the walls').click();
  await button('Round the belly').waitFor();
  await page.keyboard.press('Space');
  await button('Finish the rim').waitFor();
  assert.deepEqual((await pot()).weights, [0, 1, 0]);
  await page.keyboard.press('Enter');
  await button('New piece').waitFor();
  const blue = { weights: [0, 0, 1], color: '3158bd' };
  assert.deepEqual(await pot(), blue);
  await shot('cobalt');
  await button('New piece').click();
  await button('Honey').click();
  await button('Pull up the walls').click();
  await button('Leave workbench').click();
  await page.waitForTimeout(900);
  assert.deepEqual(await pot(), blue);
  await shot('display');
  await button('Explore').click();
  await button('Grote Markt').click();
  await button('Shape pottery (F)').waitFor({ state: 'hidden' });
  await find('Pottery · Parijsstraat', 'Shape pottery (F)');
  assert.deepEqual(await pot(), blue);
  console.log('Walk, all three stages, interruption and return', await pot());
  await page.evaluate(() => localStorage.setItem('leuven.language.v1', 'nl'));
  await page.setViewportSize({ width: 390, height: 844 });
  await load();
  await find('Pottenbakken · Parijsstraat', 'Pottenbakken (F)');
  assert.deepEqual(await pot(), clay);
  await button('Pottenbakken (F)').tap();
  await button('Honing').tap();
  for (const step of ['Trek de wanden op', 'Maak de buik rond', 'Werk de rand af']) await button(step).tap();
  await button('Nieuw stuk').waitFor();
  assert.deepEqual(await pot(), { weights: [0, 0, 1], color: 'd78938' });
  await shot('phone');
  await button('Werkbank verlaten').tap();
  await page.keyboard.press('h');
  await page.setViewportSize({ width: 940, height: 640 });
  // Only the roof clearance check uses a camera outside normal play.
  await page.evaluate(() => {
    const post = window.lb.e.post, render = post.render;
    post.render = function (scene, cam, ...args) {
      const top = cam.clone();
      top.position.set(-164, window.lb.U.uTorch.value.y + 26, 262);
      top.up.set(0, 0, -1);
      top.lookAt(-164, 0, 262);
      return render.call(this, scene, top, ...args);
    };
  });
  await page.waitForTimeout(700);
  await shot('overhead');
  console.log('Fresh visit, low resolution, touch and Dutch', await pot());
  assert.deepEqual(errors, []);
} catch (error) {
  console.error(errors.slice(0, 2));
  await shot('error');
  throw error;
} finally {
  await browser.close();
}
