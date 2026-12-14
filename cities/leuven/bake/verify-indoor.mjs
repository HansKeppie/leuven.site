import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { hallPoint, passageWalk } from '../../../shared/indoor.ts';
import { sportkotPoint } from '../../../shared/sportkot.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-indoor'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|Indoor unavailable|Sportpleinpark unavailable/i.test(m.text()))
      errors.push(m.text());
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
        window.route = scene.getObjectByName('Indoor Atletiekhal en Arena');
        return draw.call(this, scene, ...args);
      };
    });
    await page.waitForFunction(
      () =>
        window.route?.visible &&
        window.route.getObjectByName('Atletiekhal')?.count === 1 &&
        window.route.getObjectByName('Zitboog')?.count === 32 &&
        window.lb.e.city.pending === 0,
    );

    await page.waitForTimeout(650);
  }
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
      console.log(name, p.x.toFixed(2), p.z.toFixed(2));
      await shot(name);
    }
    return length;
  }

  const path = passageWalk.map(([u, v]) => hallPoint(u, v));
  await arrive(path[0], path[1]);
  await shot('start');
  let length = 0;
  const labels = ['east', 'turn', 'return', 'clay', 'west', 'end'];
  for (const [i, p] of path.slice(1).entries()) {
    length += await walk(p, labels[i]);
    if (i === 3) await page.waitForSelector('.street-head strong:text("Indoor Atletiekhal")');
  }
  console.log('Passage', length.toFixed(2), 'm');
  await aim(bearing(await position(), path[4]));
  await shot('reverse');
  await arrive(hallPoint(54, -6), hallPoint(35, -7.2));
  await shot('entrance');
  await walk(hallPoint(38, 1.42), 'doors');
  await arrive(hallPoint(-54, 44), hallPoint(-45, 26));
  await shot('arena');
  await walk(hallPoint(-45, 26), 'lawn');
  await aim(bearing(await position(), hallPoint(-39, 1)));
  await page.waitForTimeout(350);
  await shot('seating');
  // Look across the oval on the lowest resolution setting.
  await page.evaluate(() => {
    window.name = 'small';
  });
  const opposite = sportkotPoint(-18, -42);
  await arrive(opposite, hallPoint(14, -6));
  await shot('opposite');
  await page.keyboard.press('h');
  await page.evaluate(
    ({ x, z }) => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, cam, ...args) {
        const o = cam.clone();
        o.position.set(x, 137, z);
        o.up.set(0.601, 0, -0.799);
        o.lookAt(x, 23, z);
        o.updateMatrixWorld(true);
        return draw.call(this, scene, o, ...args);
      };
    },
    hallPoint(-11, -6),
  );
  await page.waitForTimeout(600);
  await shot('overhead');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
