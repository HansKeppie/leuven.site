import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { heverleeDoor, stationDoor } from '../../../shared/spoorlijn.ts';

const [base = 'http://localhost:8787', out = 'shots/rail-board'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1360, height: 800 } });
page.setDefaultTimeout(45000);
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
const button = (name) => page.getByRole('button', { name, exact: true });
const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 93 });
const source = 'NMBS-SNCB – Open Data – 2026-12-11';
const scheduledTime = Math.floor(Date.now() / 60000) * 60000 + 12 * 60000;
const original = scheduledTime + 2 * 60000, corrected = scheduledTime + 60000;
let request = 0;
async function check(name, time, estimated) {
  await page.waitForFunction(({ time, estimated }) => {
    const row = window.board?.userData.departures[0];
    return row?.time === time && row.estimated === estimated;
  }, { time, estimated });
  const result = await page.evaluate(() => {
    const panel = window.board;
    return { status: panel.userData.status, png: panel.material.map.image.toDataURL() };
  });
  if (estimated) assert.match(result.status, /^NMBS-SNCB · Laatste update \d\d:\d\d$/);
  else assert.equal(result.status, 'Geen livegegevens · ' + source);
  await writeFile(join(out, name + '-board.png'), Buffer.from(result.png.split(',')[1], 'base64'));
  await shot(name);
  console.log('Poll', request, name, result.status, new Date(time).toISOString());
}
try {
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"medium"');
  });
  // Leave the clock and the 20-second polling loop alone. Simulate a lost
  // response, a corrected estimate and then a response missing the board.
  await page.route('**/api/street-transit', (route) => {
    request++;
    if (request === 2) return; // Hold the request open until the client times out.
    const at = Date.now();
    const station = [
      { line: 'S9', destination: 'Landen', platform: '4', scheduledTime,
        time: request === 1 ? original : corrected, estimated: true, updatedAt: at - 30000 },
      ...['Kortrijk', 'Hasselt', 'Brussel-Zuid'].map((destination, i) => ({
        line: 'IC', destination, platform: String(i + 1), time: scheduledTime + (i + 4) * 60000, estimated: false,
      })),
    ];
    return route.fulfill({ json: { at, journeys: [], sources: [source], station: request >= 4 ? undefined : station } });
  });
  const { x, z, yaw } = stationDoor;
  await page.goto(base + '/?roam=' + [x, z, yaw].join(','), { waitUntil: 'domcontentloaded' });
  await button('Platform 1 (E)').waitFor();
  await page.evaluate(() => {
    const post = window.lb.e.post, render = post.render;
    post.render = function (scene, ...args) {
      window.board = scene.getObjectByName('Leuven · Vertrek');
      if (window.board) post.render = render;
      return render.call(this, scene, ...args);
    };
  });
  await page.keyboard.press('v');
  await page.mouse.move(660, 480);
  await page.mouse.down();
  await page.mouse.move(660, 300, { steps: 4 });
  await page.mouse.up();
  await check('estimate', original, true);
  await check('missed', scheduledTime, false);
  await check('recovered', corrected, true);
  await check('missing', scheduledTime, false);
  assert.equal(request, 4);
  await page.keyboard.press('e');
  await button('Ride to Heverlee (E)').waitFor();
  await page.locator('.street-head span').filter({ hasText: 'Simulated train' }).waitFor();
  await shot('platform');
  await page.keyboard.press('e');
  await button('Next station (Z)').waitFor();
  await shot('ride');
  await page.keyboard.press('z');
  await button('Step off (E)').waitFor();
  await page.keyboard.press('e');
  await button('Naamsesteenweg (Z)').waitFor();
  await page.keyboard.press('z');
  await page.waitForFunction(({ x, z }) => {
    const p = window.lb.U.uTorch.value;
    return Math.hypot(p.x - x, p.z - z) < 0.2;
  }, heverleeDoor);
  await shot('heverlee');
  assert.deepEqual(errors, []);
  console.log('Board recovered automatically. Simulated ride to Heverlee passed during the second outage.');
} catch (error) {
  await shot('failure');
  console.error(errors);
  throw error;
} finally {
  await browser.close();
}
