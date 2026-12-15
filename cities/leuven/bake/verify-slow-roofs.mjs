import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { boardingLawn } from '../../../shared/arenberg.ts';
import { launch } from '../../../shared/bibliotheek.ts';
import { buildingTileMargin } from '../../../shared/packedMesh.ts';
import { views } from '../../../web/src/game/balloon.ts';

const [origin = 'http://127.0.0.1:8787', out = 'shots/slow-roofs'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const page = await browser.newPage({ viewport: { width: 820, height: 540 } });
page.setDefaultTimeout(75000);
const errors = [], flights = [];
page.on('pageerror', (err) => errors.push(err.message));
const button = (name) => page.getByRole('button', { name, exact: true });
const shot = (name) => page.screenshot({ path: join(out, name + '.jpg'), quality: 90 });
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const position = () => page.evaluate(() => {
  const { x, y, z } = window.lb.U.uTorch.value;
  return { x, y, z, time: window.lb.e.time, rate: document.querySelector('.glide-rate strong')?.textContent };
});

async function fly(reverse) {
  const name = reverse ? 'from-library' : 'to-library';
  const from = reverse ? launch : views[1], to = reverse ? views[1] : launch;
  const spawn = reverse ? { x: 401, z: 104, yaw: -2.46 } : boardingLawn;
  await page.goto(origin + '/?roam=' + [spawn.x, spawn.z, spawn.yaw].join(','), { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.street-head span:text("Free roam")');
  if (!reverse) {
    await button('Fly balloon (E)').click();
    await button('Next view (Z)').waitFor();
    await page.waitForFunction(() => window.lb.U.uTorch.value.x < -1100);
  }
  // Hold real building tile requests, including the collision worker's
  // independent copy. The rest of the city keeps streaming as usual.
  const tile = '/city/b/' + (reverse ? '-1_-1' : '0_-1') + '.bin';
  const pattern = '**' + tile + '*';
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  let requests = 0;
  await page.context().route(pattern, async (route) => {
    requests++;
    await gate;
    await route.continue();
  });
  try {
    if (reverse) {
      await page.keyboard.press('m');
      await button('Paraglide').click();
    } else {
      await page.keyboard.press('z');
      await page.waitForFunction(({ x, z }) => {
        const p = window.lb.U.uTorch.value;
        return Math.hypot(p.x - x, p.z - z) < 1;
      }, from);
      await button('Paraglide (E)').click();
    }
    await page.locator('.street-head span').filter({ hasText: 'Paraglide' }).waitFor();
    const start = await position();
    assert.ok(distance(from, start) < 16);
    const yaw = Math.atan2(from.x - to.x, from.z - to.z);
    await page.mouse.move(410, 260);
    await page.mouse.down();
    await page.mouse.move(410 + ((reverse ? 1.31 : from.yaw) - yaw) / 0.004, 260);
    await page.mouse.up();
    await page.keyboard.down('w');
    if (reverse) await page.keyboard.down('Space');
    console.log(name, 'launched', start, tile);
    const waiting = page.locator('.glide-rate').filter({ hasText: 'Loading rooftops' });
    await waiting.waitFor();
    const held = await position();
    assert.ok(requests > 0);
    assert.ok(distance(start, held) > 90, 'Stopped before reaching the delayed tile');
    assert.ok(reverse ? held.x > buildingTileMargin : held.x < -buildingTileMargin);
    await page.keyboard.up('Space');
    await page.keyboard.down('Shift');
    await page.waitForFunction((time) => window.lb.e.time > time + 2.5, held.time);
    await page.keyboard.up('Shift');
    const after = await position();
    assert.equal(after.rate, '0.0 m/s');
    assert.ok(distance(held, after) < 0.01 && Math.abs(held.y - after.y) < 0.01);
    await shot(name + '-waiting');
    console.log(name, 'held', requests, held, after);
    release();
    await waiting.waitFor({ state: 'hidden' });
    await page.keyboard.down('Space');
    await page.waitForFunction(() => window.lb.U.uTorch.value.y > 260);
    await page.keyboard.up('Space');
    const clear = await position();
    assert.ok(distance(held, clear) > 10);
    assert.ok(distance(to, clear) < distance(to, held));
    console.log(name, 'resumed', clear);
    for (const metres of [700, 400, 100, 25]) {
      await page.waitForFunction(({ to, metres }) => {
        const p = window.lb.U.uTorch.value;
        return Math.hypot(p.x - to.x, p.z - to.z) < metres;
      }, { to, metres });
      console.log(name, metres, 'metres to go', await position());
    }
    await page.keyboard.up('w');
    const end = await position();
    assert.ok(await page.locator('.glide-rate').isVisible());
    await shot(name + '-arrival');
    flights.push({ name, tile, requests, start, held, after, clear, end });
    await writeFile(join(out, 'flights.json'), JSON.stringify(flights, null, 2));
  } finally {
    release();
    await page.context().unroute(pattern);
  }
}

try {
  await page.addInitScript(() => {
    sessionStorage.setItem('lb.force', '1');
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('lb.quality', '"mini"');
  });
  await fly(false);
  await fly(true);
  assert.deepEqual(errors, []);
} catch (error) {
  console.error(errors, await position(), await page.locator('.street-head, .glide-rate').allInnerTexts());
  await shot('failed');
  throw error;
} finally {
  await browser.close();
}
