import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { clearPath } from '../../../shared/game.ts';
import { playableGrid } from '../tests/playableGrid.ts';

const [origin = 'http://127.0.0.1:8787', out = 'shots/directions', only] = process.argv.slice(2);
const station = [1013, -142, -1.34];
const markt = { name: 'Grote Markt', x: 95, z: 73 };
const hof = { name: 'Groot Begijnhof', x: -258.7, z: 899.32 };
const walks = [
  ['markt', station, markt],
  ['east', [-184.45, 905.27, 1.524], hof],
  ['west', [-335.96, 882.37, -1.95], hof],
  ['hof', station, hof],
];
if (only && only !== 'fallback' && !walks.some(([id]) => id === only)) throw Error('Unknown walk ' + only);
await mkdir(out, { recursive: true });
const nav = playableGrid();
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 1100, height: 680 } });
page.setDefaultTimeout(75000);
const errors = [];
page.on('pageerror', (err) => errors.push(err.message));
await page.addInitScript(() => {
  localStorage.setItem('leuven.multiplayer', 'off');
  localStorage.setItem('lb.quality', '"mini"');
  sessionStorage.setItem('lb.force', '1');
});
const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 92 });
const button = (name) => page.getByRole('button', { name, exact: true });
const marker = page.locator('.roam-marker');
async function select(start, name) {
  await page.goto(origin + '/?roam=' + start.join(','), { waitUntil: 'domcontentloaded' });
  await button('Explore').click();
  await page.getByLabel('How to explore').selectOption('mark');
  await button(name).click();
  await marker.filter({ hasText: name }).waitFor();
}

async function walk(id, start, target) {
  await select(start, target.name);
  await marker.filter({ hasText: 'on foot' }).waitFor();
  await shot(id + '-start');
  console.log(id, await marker.textContent());
  // Use only the bends displayed on the minimap to steer.
  let cursor = start === station ? 930 : 550, yaw = start[2], previous, travel = 0, captures = 0;
  let checkpoint = Date.now(), progress = 0;
  let moving = false;
  await page.mouse.move(cursor, 330);
  await page.mouse.down();
  await page.keyboard.down('Shift');
  const end = Date.now() + 900000;
  while (Date.now() < end) {
    const p = await page.evaluate(() => {
      const { x, z } = window.lb.U.uTorch.value;
      const label = document.querySelector('.roam-marker');
      const trail = document.querySelector('.minimap-route').getAttribute('points');
      return { x, z, arrived: label.hidden, label: label.textContent, trail };
    });
    if (!previous) assert.ok(Math.hypot(p.x - start[0], p.z - start[1]) < 0.1);
    else travel += Math.hypot(previous.x - p.x, previous.z - p.z);
    previous = p;
    if (p.arrived) break;
    if (!p.trail) {
      if (moving) await page.keyboard.up('w');
      moving = false;
      await marker.filter({ hasText: 'on foot' }).waitFor();
      continue;
    }
    const points = p.trail.split(' ').map((s) => {
      const [x, z] = s.split(',').map(Number);
      return { x: x + p.x, z: z + p.z };
    });
    assert.match(p.label, /on foot/);
    for (let i = 1; i < points.length; i++) {
      assert.ok(clearPath(nav, points[i - 1], points[i]), 'Obstruction on minimap ' + p.trail);
    }
    const next = points.find((q) => Math.hypot(q.x - p.x, q.z - p.z) > 0.8) ?? points.at(-1);
    const delta = Math.atan2(p.x - next.x, p.z - next.z) - yaw;
    const turn = Math.atan2(Math.sin(delta), Math.cos(delta));
    if (cursor < 120 || cursor > 980) {
      await page.mouse.up();
      cursor = 550;
      await page.mouse.move(cursor, 330);
      await page.mouse.down();
    }
    cursor -= turn / 0.004;
    yaw += turn;
    await page.mouse.move(cursor, 330);
    if (!moving) await page.keyboard.down('w');
    moving = true;
    if (Date.now() - checkpoint > 20000) {
      assert.ok(travel > progress + 1, 'Stalled ' + JSON.stringify(p));
      console.log(id, Math.round(travel), p.x.toFixed(1), p.z.toFixed(1), p.label);
      progress = travel;
      checkpoint = Date.now();
    }
    if (travel > (captures + 1) * (start === station ? 440 : 35)) await shot(id + '-' + ++captures);
    await page.waitForTimeout(30);
  }
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  await page.mouse.up();
  assert.ok(previous.arrived && !previous.trail, JSON.stringify(previous));
  assert.ok(Math.hypot(previous.x - target.x, previous.z - target.z) <= 15.5);
  assert.ok(clearPath(nav, previous, target));
  await shot(id + '-arrival');
  console.log(id, 'arrived after', travel.toFixed(1), 'm');
}

try {
  if (!only || only === 'fallback') {
    // This small enclosed patch has no exit on the Leuven grid.
    await select([47.44, -24.77, 0], markt.name);
    await marker.filter({ hasText: '109 m straight line' }).waitFor();
    await page.waitForTimeout(600);
    assert.match(await marker.textContent(), /Grote Markt · 109 m straight line/);
    assert.equal(await page.locator('.minimap-route').getAttribute('points'), '');
    assert.ok(await page.locator('.minimap-disc circle[transform]').isVisible());
    await shot('fallback');
    await button('Explore').click();
    await button('Clear marker · Grote Markt').click();
    await marker.waitFor({ state: 'hidden' });
    console.log('Disconnected marker, straight-line distance and clear passed');
  }
  for (const [id, start, target] of walks) {
    if (!only || id === only) await walk(id, start, target);
  }
  assert.deepEqual(errors, []);
} catch (error) {
  await shot('failure');
  console.error(errors);
  throw error;
} finally {
  await browser.close();
}
