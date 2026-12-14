import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { denayerPoint, denayerWalk } from '../../../shared/denayer.ts';
import { sportkotPoint } from '../../../shared/sportkot.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-denayer'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|DeNayer unavailable/i.test(m.text())) errors.push(m.text());
  });
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', window.name === 'small' ? '"mini"' : '"medium"');
  });

  const bearing = (p, q) => Math.atan2(p.x - q.x, p.z - q.z);
  let yaw;
  async function arrive(from, to) {
    yaw = bearing(from, to);
    await page.goto(origin + '/?roam=' + [from.x, from.z, yaw].join(','), { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.evaluate(() => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, ...args) {
        window.route = scene.getObjectByName('Sporthal De Nayer');
        return draw.call(this, scene, ...args);
      };
    });
    await page.waitForFunction(
      () =>
        window.route?.visible &&
        window.route.getObjectByName('Sporthal')?.count === 1 &&
        window.route.getObjectByName('Haag')?.count === 3 &&
        window.lb.e.city.pending === 0,
    );

    await page.waitForTimeout(650);
  }
  const position = async () => {
    const [x, y, z] = await page.evaluate(() => window.lb.U.uTorch.value.toArray());
    return { x, z, floor: y - 1.43 };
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
      console.log(name, p.x.toFixed(2), p.z.toFixed(2));
      await shot(name);
    }
    return length;
  }

  const path = denayerWalk.map(([u, v]) => denayerPoint(u, v));
  await arrive(path[0], path[1]);
  await shot('bend');
  let length = 0;
  const labels = ['approach', 'corner', 'forecourt', 'front', 'racks', 'south', 'fork', 'trails', 'rugby'];
  for (const [i, p] of path.slice(1).entries()) {
    length += await walk(p, labels[i]);
    if (i === 2) {
      await page.waitForSelector('.street-head strong:text("Sporthal De Nayer")');
      await aim(bearing(await position(), denayerPoint(6.9, 0.45)));
      await page.waitForTimeout(500);
      await shot('canopy');
      await walk(denayerPoint(6.9, 1.67), 'steps');
      assert.ok(Math.abs((await position()).floor - 23.6) < 0.02);
      await walk(denayerPoint(10.4, 1.67), 'landing');
      await walk(denayerPoint(10.4, 7.6), 'ramp');
      assert.ok(Math.abs((await position()).floor - 23.28) < 0.04);
      await walk(denayerPoint(10.4, 13.2), 'exit');
      await walk(path[3]);
    }
    if (i === 4) {
      await walk(denayerPoint(43, 13.04), 'athletes');
      assert.ok(Math.abs((await position()).floor - 23.38) < 0.02);
      await walk(path[5]);
    }
  }
  console.log('Bend to rugby', length.toFixed(2), 'm');
  await aim(bearing(await position(), denayerPoint(51, 13)));
  await page.waitForTimeout(350);
  await shot('reverse');
  // Return past the bicycle stands and the projecting wing.
  for (const i of [7, 6, 5, 4, 3]) await walk(path[i], 'back-' + i);
  await arrive(denayerPoint(-3.2, 9.7), denayerPoint(6.95, 1));
  await shot('entrance');
  await page.evaluate(() => {
    window.name = 'small';
  });
  await arrive(sportkotPoint(12, 39.46), denayerPoint(6, 1));
  await shot('lane');
  await page.keyboard.press('h');
  await page.evaluate(
    ({ x, z }) => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, cam, ...args) {
        const o = cam.clone();
        o.position.set(x, 137, z);
        o.up.set(0.712, 0, 0.703);
        o.lookAt(x, 23, z);
        o.updateMatrixWorld(true);
        return draw.call(this, scene, o, ...args);
      };
    },
    denayerPoint(33, -10),
  );
  await page.waitForTimeout(600);
  await shot('overhead');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
