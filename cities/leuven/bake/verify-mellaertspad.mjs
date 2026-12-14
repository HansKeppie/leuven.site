import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import {
  mellaertspad,
  pitchLocal,
  pitchPoint,
  pathAcross,
  grounds,
  arenaGate,
  footballGate,
} from '../../../shared/boudewijn.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-mellaertspad'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|Boudewijn unavailable|Sportkot unavailable/i.test(m.text())) errors.push(m.text());
  });
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"medium"');
  });
  const start = pitchPoint(...mellaertspad[0]);
  const bearing = (p, q) => Math.atan2(p.x - q.x, p.z - q.z);
  let yaw = bearing(start, pitchPoint(...mellaertspad[1]));
  await page.goto(origin + '/?roam=' + [start.x, start.z, yaw].join(','), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.evaluate(() => {
    const post = window.lb.e.post,
      draw = post.render;
    post.render = function (scene, ...args) {
      window.route = scene.getObjectByName('Désiré Mellaertspad');
      window.football = scene.getObjectByName('Boudewijnstadion');
      return draw.call(this, scene, ...args);
    };
  });
  await page.waitForFunction(
    () =>
      window.route?.visible &&
      window.route.getObjectByName('Poort')?.count === 4 &&
      window.football?.getObjectByName('Voetbaldoel')?.count === 4 &&
      window.lb.e.city.pending === 0,
  );
  const position = async () => {
    const [x, , z] = await page.evaluate(() => window.lb.U.uTorch.value.toArray());
    return { x, z, ...pitchLocal(x, z) };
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
  async function walkGate(name, gate, side) {
    const direction = (side > 0 ? -Math.PI / 2 : Math.PI / 2) - grounds.yaw;
    await aim(direction);
    await shot(name + '-gate');
    for (const [key, limit] of [
      ['w', 5.9],
      ['s', 0.04],
    ]) {
      const until = Date.now() + 8000;
      await page.keyboard.down(key);
      let p;
      do {
        await page.waitForTimeout(35);
        p = await position();
        assert.ok(Math.abs(p.u - gate.u) < 0.55, JSON.stringify(p));
      } while ((key === 'w' ? 1 : -1) * (side * (p.v - pathAcross(p.u)) - limit) < 0 && Date.now() < until);
      await page.keyboard.up(key);
      p = await position();
      assert.ok(Math.abs(side * (p.v - pathAcross(p.u)) - limit) < 0.56, JSON.stringify({ name, p }));
      if (key === 'w') await shot(name + '-inside');
    }
    console.log(name, 'entered and returned');
  }
  await shot('sportpleinpad');
  let error = 0,
    distance = 0;
  let p = await position();
  const through = mellaertspad.at(-1)[0];
  for (const [name, target] of [
    ['north', 42],
    ['football', footballGate.u],
    ['arena', arenaGate.u],
    ['pavement', through - 7.5],
    ['street', through],
  ]) {
    const deadline = Date.now() + 48000;
    await aim(bearing(p, pitchPoint(p.u + 3, pathAcross(p.u + 3))));
    await page.keyboard.down('w');
    while (p.u < target - 0.05 && Date.now() < deadline) {
      await page.waitForTimeout(45);
      const q = await position();
      distance += Math.hypot(q.x - p.x, q.z - p.z);
      p = q;
      error = Math.max(error, Math.abs(p.v - pathAcross(p.u)));
      assert.ok(error < 0.8, JSON.stringify(p));
      const look = Math.min(through, p.u + 2.55);
      if (look > p.u + 0.5) await aim(bearing(p, pitchPoint(look, pathAcross(look))));
    }
    await page.keyboard.up('w');
    p = await position();
    console.log(name, p.u.toFixed(2), p.v.toFixed(2));
    assert.ok(Math.abs(p.u - target) < 0.35, JSON.stringify(p));
    const label = name === 'street' ? 'Désiré Mellaertsstraat' : 'Désiré Mellaertspad';
    await page.locator('.street-head strong').filter({ hasText: label }).waitFor({ timeout: 3000 });
    await shot(name);
    if (name === 'pavement') {
      await page.keyboard.press('v');
      await aim(bearing(p, pitchPoint(165, -24)));
      await shot('look-back');
      await aim(bearing(p, { x: 2105, z: -444 }));
      await shot('sports-hall');
      await page.keyboard.press('v');
    }
    if (name === 'football') await walkGate(name, footballGate, 1);
    if (name === 'arena') await walkGate(name, arenaGate, -1);
    p = await position();
  }
  const end = pitchPoint(...mellaertspad.at(-1));
  assert.ok(Math.hypot(end.x - p.x, end.z - p.z) < 0.43);
  console.log('Walk', distance.toFixed(2), 'm, maximum deviation', error.toFixed(2), 'm');
  await page.keyboard.press('h');
  await page.evaluate(
    ({ x, z }) => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, cam, ...args) {
        const o = cam.clone();
        o.position.set(x, 230, z);
        o.up.set(1, 0, 0);
        o.lookAt(x, 33, z);
        o.updateMatrixWorld(true);
        return draw.call(this, scene, o, ...args);
      };
    },
    pitchPoint(108, 0),
  );
  await page.waitForTimeout(600);
  await shot('overhead');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
