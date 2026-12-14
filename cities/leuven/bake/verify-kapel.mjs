import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { kapelPoint, riverWalk } from '../../../shared/kapel.ts';
import { sportkotPoint } from '../../../shared/sportkot.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-kapel'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|Kapel unavailable|Sportpleinpark unavailable/i.test(m.text()))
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
        window.route = scene.getObjectByName('Padel aan de Dijle');
        window.chapel = scene.getObjectByName('Kapel bij de piste');
        return draw.call(this, scene, ...args);
      };
    });
    await page.waitForFunction(
      () =>
        window.route?.visible &&
        window.chapel?.getObjectByName('Kapel')?.count === 1 &&
        window.route.getObjectByName('Padelnet')?.count === 5 &&
        window.route.getObjectByName('Glas')?.count === 90 &&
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

  const path = riverWalk.map(([u, v]) => kapelPoint(u, v));
  await arrive(path[0], path[1]);
  await shot('bends');
  for (const [name, route] of [
    ['south', path],
    ['north', [...path].reverse()],
  ]) {
    let length = 0;
    for (const [i, p] of route.slice(1).entries()) {
      length += await walk(p, name + '-' + i);
      if (i === 1) {
        await aim(bearing(await position(), kapelPoint(3.26, 26.5)));
        await page.waitForTimeout(360);
        await shot(name + '-mesh');
      }
    }
    console.log(name, length.toFixed(2), 'm');
  }
  // Walk through a side gate on the former shed footprint.
  await arrive(kapelPoint(0.52, -6.8), kapelPoint(0.52, -3.3));
  await walk(kapelPoint(0.52, -3.3), 'gate');
  await walk(kapelPoint(6.7, -3.3), 'lines');
  await arrive(kapelPoint(-11.75, -7.76), kapelPoint(-1, 4));
  await shot('approach');
  await arrive(kapelPoint(-3, 68.24), kapelPoint(8, 68.24));
  await page.waitForSelector('.street-head strong:text("Kapel")');
  await shot('chapel');
  await walk(kapelPoint(7.7, 68.24), 'steps');
  assert.ok((await position()).floor > 22.91);
  await page.evaluate(() => {
    window.name = 'small';
  });
  await arrive(sportkotPoint(2, -39.62), kapelPoint(0, 32));
  await shot('lane');
  await page.keyboard.press('h');
  await page.evaluate(
    ({ x, z }) => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, cam, ...args) {
        const o = cam.clone();
        o.position.set(x, 101, z);
        o.up.set(0.152, 0, -0.988);
        o.lookAt(x, 23, z);
        o.updateMatrixWorld(true);
        return draw.call(this, scene, o, ...args);
      };
    },
    kapelPoint(0, 34),
  );
  await page.waitForTimeout(600);
  await shot('overhead');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
