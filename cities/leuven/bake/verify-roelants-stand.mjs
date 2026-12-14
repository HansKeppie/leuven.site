import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { arena, arenaLocal, arenaPoint } from '../../../shared/roelants.ts';
import { arenaSeats } from '../../../shared/arenaStand.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-grandstand'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|Roelants unavailable/i.test(m.text())) errors.push(m.text());
  });
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
  });
  const forward = -Math.PI / 2 - arena.yaw;
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  async function arrive(u, v, angle, level = 'medium') {
    const { x, z } = arenaPoint(u, v);
    await page.addInitScript(
      ({ level, at }) => {
        if (location.search === at) localStorage.setItem('lb.quality', JSON.stringify(level));
      },
      { level, at: '?roam=' + [x, z, angle].join(',') },
    );
    await page.goto(origin + '/?roam=' + [x, z, angle].join(','), { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.evaluate(() => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, ...args) {
        window.terrace = scene.getObjectByName('Atletiekarena Gaston Roelants');
        return draw.call(this, scene, ...args);
      };
    });
    const seats = arenaSeats().filter((p) => p.name === 'Kuipstoel').length;
    await page.waitForFunction(
      (count) =>
        window.terrace?.visible &&
        window.terrace.getObjectByName('Tribune')?.count === 1 &&
        window.terrace.getObjectByName('Elfkamper')?.count === 1 &&
        window.terrace.getObjectByName('Kuipstoel')?.count === count &&
        window.lb.e.city.pending === 0,
      seats,
    );
    await page.waitForTimeout(500);
  }
  await arrive(-80, -20, forward - 0.79, 'mini');
  await shot('opposite-bend');
  await arrive(-54, 76, forward + Math.PI / 2);
  await shot('sportpleinpad');
  await arrive(-68, 53.35, forward);
  const position = async () => {
    const [x, , z] = await page.evaluate(() => window.lb.U.uTorch.value.toArray());
    return arenaLocal(x, z);
  };
  async function look(angle) {
    await page.mouse.move(640, 380);
    await page.mouse.down();
    await page.mouse.move(640 - angle / 0.004, 380, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(160);
  }
  for (const [u, label] of [
    [-54, 'elfkamper'],
    [-34, 'barrier'],
    [-7.6, 'doors'],
    [34, 'clock'],
    [46, 'south'],
  ]) {
    const limit = Date.now() + 22000;
    let p = await position();
    if (label !== 'elfkamper') await page.keyboard.down('Shift');
    await page.keyboard.down('w');
    while (p.u < u && Date.now() < limit) {
      await page.waitForTimeout(40);
      p = await position();
      assert.ok(Math.abs(p.v - 53.35) < 0.35, JSON.stringify(p));
    }
    await page.keyboard.up('w');
    await page.keyboard.up('Shift');
    assert.ok(p.u >= u, 'Unable to pass ' + label + ' at ' + JSON.stringify(p));
    const angle = label === 'barrier' ? -0.44 : -Math.PI / 2;
    await look(angle);
    await shot(label);
    await look(-angle);
    console.log(label, p.u.toFixed(2), p.v.toFixed(2));
  }
  await arrive(0, 2, forward - Math.PI / 2);
  await page.keyboard.press('h');
  await shot('stand');
  const centre = arenaPoint(0, 48);
  await page.evaluate(
    ({ x, z, yaw }) => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, cam, ...args) {
        const o = cam.clone();
        o.position.set(x, 111, z);
        o.up.set(Math.sin(yaw), 0, -Math.cos(yaw));
        o.lookAt(x, 33, z);
        o.updateMatrixWorld(true);
        return draw.call(this, scene, o, ...args);
      };
    },
    { ...centre, yaw: arena.yaw },
  );
  await page.waitForTimeout(450);
  await shot('overhead');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
