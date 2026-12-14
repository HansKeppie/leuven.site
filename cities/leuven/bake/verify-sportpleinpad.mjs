import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { arenaGate, sportpleinParking } from '../../../shared/sportpleinpad.ts';
import { footprints } from '../../../shared/livingCity.ts';

const [origin = 'http://localhost:8787', out = '/tmp/leuven-sportpleinpad'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
const parked = sportpleinParking.flatMap(footprints);
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (err) => errors.push(err.message));
  page.on('console', (m) => {
    if (/shader error|webgl.*invalid|Sportpleinpad unavailable/i.test(m.text())) errors.push(m.text());
  });
  const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('lb.quality', '"medium"');
  });
  const delta = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
  async function position() {
    return await page.evaluate(() => {
      const { x, z } = window.lb.U.uTorch.value;
      const d = window.lb.U.uTorchDir.value;
      return { x, z, yaw: Math.atan2(-d.x, -d.z) };
    });
  }
  async function brake() {
    await page.keyboard.up('w');
    await page.keyboard.down('s');
    await page.getByText('Cycling · 0 km/h', { exact: true }).waitFor();
    await page.keyboard.up('s');
  }
  async function aim(yaw) {
    // Use short drags so the bicycle fork has time to catch up with the pointer.
    for (let i = 0; i < 60; i++) {
      const p = await position();
      const turn = delta(yaw - p.yaw);
      if (Math.abs(turn) < 0.014) return;
      await page.mouse.move(640, 380);
      await page.mouse.down();
      await page.mouse.move(640 - Math.min(0.1, Math.max(-0.1, turn)) / 0.004, 380);
      await page.mouse.up();
      await page.waitForTimeout(41);
    }
    throw Error('Could not steer to ' + yaw + ' at ' + JSON.stringify(await position()));
  }
  for (const [name, side] of [
    ['west', -1],
    ['east', 1],
  ]) {
    const corner = { x: 2124.36, z: -540.95 };
    const yaw = (side * Math.PI) / 2 + 0.1373;
    const start = { x: corner.x + side * 22, z: corner.z - side * 3.04 };
    await page.goto(origin + '/?roam=' + [start.x, start.z, yaw].join(','), { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.street-head span:text("Free roam")');
    await page.evaluate(() => {
      const post = window.lb.e.post,
        draw = post.render;
      post.render = function (scene, ...args) {
        window.arrival = scene.getObjectByName('Diestsesteenweg arrival');
        return draw.call(this, scene, ...args);
      };
    });
    await page.waitForFunction(
      () =>
        window.arrival?.visible &&
        window.arrival.getObjectByName('Toegangshek')?.count === 2 &&
        window.arrival.children.length === 5 &&
        window.lb.e.city.pending === 0,
    );
    await page.keyboard.press('c');
    await page.waitForSelector('.street-head span:text("Cycling")');
    await page.keyboard.down('w');
    let p = await position();
    let deadline = Date.now() + 15000;
    let seen = false;
    while ((p.x - corner.x) * side > 2.42 && Date.now() < deadline) {
      p = await position();
      if (!seen && (p.x - corner.x) * side < 14) {
        await shot(name);
        seen = true;
      }
      await page.waitForTimeout(34);
    }
    await brake();
    p = await position();
    console.log(name, 'crossing', p);
    assert.ok(Math.hypot(p.x - corner.x, p.z - corner.z) < 1.4, JSON.stringify(p));
    const road = [
      [2129.9, -503.4],
      [2133.5, -485.8],
      [2135.3, -479.2],
      [2141.9, -464.1],
      [2143.6, -456],
      [2143.7, -448.5],
      [2142.1, -439.6],
      [arenaGate.x, arenaGate.z],
      [2140.2, -430.1],
    ];
    const bearing = (p, [x, z]) => Math.atan2(p.x - x, p.z - z);
    await aim(bearing(p, road[0]));
    await page.keyboard.down('w');
    let nearest = Infinity;
    deadline = Date.now() + 49000;
    let previous = [p.x, p.z];
    for (const [index, target] of road.entries()) {
      const [x, z] = target;
      const [a, b] = previous;
      const dx = x - a,
        dz = z - b;
      while (Date.now() < deadline) {
        p = await position();
        const deviation = Math.abs((p.x - a) * dz - (p.z - b) * dx) / Math.hypot(dx, dz);
        assert.ok(deviation < 1.6, JSON.stringify({ name, p, index, deviation }));
        for (const f of parked) nearest = Math.min(nearest, Math.hypot(p.x - f.x, p.z - f.z) - f.radius);
        if (p.z >= z - (index === road.length - 1 ? 2.45 : 1.55)) break;
        const turn = delta(bearing(p, target) - p.yaw);
        if (Math.abs(turn) > 0.018) {
          await page.mouse.move(640, 380);
          await page.mouse.down();
          await page.mouse.move(640 - Math.min(0.091, Math.max(-0.091, turn)) / 0.004, 380);
          await page.mouse.up();
        }
        await page.waitForTimeout(40);
      }
      assert.ok(p.z >= z - 2.6, JSON.stringify({ name, p, index }));
      if (index === 0 || index === 2 || index === 4) await shot(name + '-' + ['fork', '', 'arena', '', 'club'][index]);
      previous = target;
    }
    await brake();
    await page.keyboard.press('c');
    await page.waitForSelector('.street-head span:text("Free roam")');
    p = await position();
    console.log(name, 'through gate', p, 'minimum parking clearance', nearest.toFixed(2));
    assert.ok(nearest > 1.2 && Math.hypot(p.x - 2140.2, p.z + 430.1) < 1.8);
    await shot(name + '-gate');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
