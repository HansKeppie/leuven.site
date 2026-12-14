import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { arena, arenaPoint, arenaLocal } from '../../../shared/roelants.ts';
import { cages, fieldPoint, jump, mats } from '../../../shared/arenaField.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-field-events'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|Atletiekveld unavailable/i.test(m.text())) errors.push(m.text());
  });
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"medium"');
  });
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  const position = async () => {
    const [x, , z] = await page.evaluate(() => window.lb.U.uTorch.value.toArray());
    return { x, z, ...arenaLocal(x, z) };
  };
  async function arrive(start, yaw) {
    await page.goto(origin + '/?roam=' + [start.x, start.z, yaw].join(','), { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.evaluate(() => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, ...args) {
        window.field = scene.getObjectByName('Kessel-Lo infield');
        return draw.call(this, scene, ...args);
      };
    });
    await page.waitForFunction(
      () =>
        window.field?.visible &&
        window.field.getObjectByName('Werpkooi')?.count === 2 &&
        window.field.getObjectByName('Hoogspringen')?.count === 2 &&
        window.field.getObjectByName('Polsstok')?.count === 1 &&
        window.lb.e.city.pending === 0,
    );
    const p = await position();
    assert.ok(Math.hypot(p.x - start.x, p.z - start.z) < 0.25, JSON.stringify(p));
    await page.waitForTimeout(500);
  }
  await arrive(arenaPoint(jump.start - 1, jump.v), -Math.PI / 2 - arena.yaw);
  await shot('north-pit');
  await page.keyboard.down('Shift');
  await page.keyboard.down('w');
  const end = Date.now() + 32000;
  let p = await position();
  let approach = false;
  while (p.u < jump.end && Date.now() < end) {
    await page.waitForTimeout(45);
    p = await position();
    assert.ok(Math.abs(p.v - jump.v) < 0.15, JSON.stringify(p));
    if (p.u > jump.end - 9 && !approach) {
      await shot('takeoff');
      approach = true;
    }
  }
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  assert.ok(p.u >= jump.end && p.u < jump.end + 3, JSON.stringify(p));
  await shot('south-pit');
  console.log('Both pits and the runway passed');
  for (const [name, obj, expected] of [
    ['high-jump', mats[0], 2.74],
    ['pole-vault', mats[2], 5.06],
    ['north-cage', cages[0], -2.94],
    ['south-cage', cages[1], -2.94],
  ]) {
    const from = fieldPoint(obj, 0, 13);
    await arrive(from, obj.rotation);
    await shot(name);
    await page.keyboard.down('Shift');
    await page.keyboard.down('w');
    const until = Date.now() + 13000;
    let distance = 13;
    while (distance > expected + 0.15 && Date.now() < until) {
      await page.waitForTimeout(50);
      p = await position();
      distance = (p.x - obj.x) * Math.sin(obj.rotation) + (p.z - obj.z) * Math.cos(obj.rotation);
    }
    await page.waitForTimeout(420);
    await page.keyboard.up('w');
    await page.keyboard.up('Shift');
    p = await position();
    const along = (p.x - obj.x) * Math.sin(obj.rotation) + (p.z - obj.z) * Math.cos(obj.rotation);
    const across = (p.x - obj.x) * Math.cos(obj.rotation) - (p.z - obj.z) * Math.sin(obj.rotation);
    // An angled approach can slide along the net. Check clearance normal to the contacted panel.
    if (expected < 0) {
      const clearance = (3.54 * 0.928 + along) * Math.cos(Math.PI / 8) - Math.abs(across) * Math.sin(Math.PI / 8);
      assert.ok(Math.abs(across) < 1 && clearance > 0.22 && clearance < 0.49, JSON.stringify({ name, p, clearance }));
    } else {
      assert.ok(Math.hypot(across, along - expected) < 0.3, JSON.stringify({ name, p, expected }));
    }
    console.log(name, 'stopped at', along.toFixed(2), 'm, lateral movement', across.toFixed(2), 'm');
  }
  await page.keyboard.press('h');
  await page.evaluate(({ x, z, yaw }) => {
    const post = window.lb.e.post,
      draw = post.render;
    post.render = function (scene, cam, ...args) {
      const o = cam.clone();
      o.position.set(x, 176, z);
      o.up.set(Math.sin(yaw), 0, -Math.cos(yaw));
      o.lookAt(x, 33, z);
      o.updateMatrixWorld(true);
      return draw.call(this, scene, o, ...args);
    };
  }, arena);
  await page.waitForTimeout(500);
  await shot('overhead');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
