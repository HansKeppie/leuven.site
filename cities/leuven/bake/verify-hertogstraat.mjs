import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { hartPoint } from '../../../shared/heiligHart.ts';
import { schoolWalk } from '../../../shared/hertogstraat.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-hertogstraat'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|Hertogstraat unavailable|HeiligHart unavailable/i.test(m.text()))
      errors.push(m.text());
  });
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"medium"');
  });
  const start = schoolWalk[0];
  const bearing = (p, q) => Math.atan2(p.x - q.x, p.z - q.z);
  let yaw = bearing(start, schoolWalk[1]);
  await page.goto(origin + '/?roam=' + [start.x, start.z, yaw].join(','), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.evaluate(() => {
    const post = window.lb.e.post,
      draw = post.render;
    post.render = function (scene, ...args) {
      window.route = scene.getObjectByName('Hertogstraat school gate');
      return draw.call(this, scene, ...args);
    };
  });
  await page.waitForFunction(
    () =>
      window.route?.visible &&
      window.route.getObjectByName('Hertogpoort')?.count === 1 &&
      window.route.getObjectByName('Stalling')?.count === 18 &&
      window.lb.e.city.pending === 0,
  );
  const position = async () => {
    const [x, , z] = await page.evaluate(() => window.lb.U.uTorch.value.toArray());
    return { x, z };
  };
  async function aim(angle) {
    const turn = Math.atan2(Math.sin(angle - yaw), Math.cos(angle - yaw));
    if (Math.abs(turn) < 0.002) return;
    const dx = Math.round(turn / 0.004);
    await page.mouse.move(720 + Math.round(dx / 2), 410);
    await page.mouse.down();
    await page.mouse.move(720 + Math.round(dx / 2) - dx, 410);
    await page.mouse.up();
    yaw += dx * 0.004;
  }

  const distance = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);
  async function walk(to, name) {
    const from = await position();
    const length = distance(from, to);
    const deadline = Date.now() + 7000 + length * 850;
    let p = from;
    await aim(bearing(from, to));
    await page.keyboard.down('w');
    while (distance(from, p) < length - 0.08 && Date.now() < deadline) {
      await page.waitForTimeout(38);
      p = await position();
    }
    await page.keyboard.up('w');
    p = await position();
    assert.ok(distance(p, to) < 0.43, JSON.stringify({ name, p, to }));
    if (name) {
      const label = ['gate', 'pavement', 'exit'].includes(name) ? 'Hertogstraat' : 'Heilig Hartinstituut';
      await page.locator('.street-head strong').filter({ hasText: label }).waitFor({ timeout: 3000 });
      console.log(name, p.x.toFixed(2), p.z.toFixed(2));
      await shot(name);
    }
    return length;
  }
  await page.waitForSelector('.street-head strong:text("Hertogstraat")');
  await shot('crossing');
  let length = 0;
  const labels = ['pavement', 'gate', 'inside', 'bend', 'path', 'straight'];
  for (const [i, p] of schoolWalk.slice(1).entries()) length += await walk(p, labels[i]);
  await page.waitForSelector('.street-head strong:text("Heilig Hartinstituut")');
  await aim(bearing(await position(), hartPoint(0, 16.06)));
  await shot('track');
  for (const i of [5, 4, 3]) await walk(schoolWalk[i], i === 3 ? 'return' : null);
  const parking = [
    [102.5, 23],
    [102.8, 36.3],
    [107.84, 42],
    [107.84, 46.85],
    [88, 46.85],
  ].map(([u, v]) => hartPoint(u, v));
  for (const [i, p] of parking.entries()) await walk(p, [null, 'shelters', null, null, 'aisle'][i]);
  for (const p of parking.slice(0, -1).reverse()) await walk(p, null);
  for (const i of [3, 2, 1, 0]) await walk(schoolWalk[i], i === 2 ? 'exit' : null);
  assert.ok(distance(start, await position()) < 0.43);
  console.log('Hertogstraat to the track', length.toFixed(2), 'm, returned via the bike shelters');
  await page.keyboard.press('h');
  await page.evaluate(
    ({ x, z }) => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, cam, ...args) {
        const o = cam.clone();
        o.position.set(x, 117, z);
        o.up.set(0, 0, -1);
        o.lookAt(x, 33, z);
        o.updateMatrixWorld(true);
        return draw.call(this, scene, o, ...args);
      };
    },
    hartPoint(90, 34),
  );
  await page.waitForTimeout(600);
  await shot('overhead');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
