import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { vaartstraatPoint } from '../../../shared/vaartstraatBridge.ts';
import { clearPavement } from '../../../web/src/game/pavement.ts';
import { playableGrid } from '../tests/playableGrid.ts';

const grid = playableGrid();
await streetWalk('pavement', async ({ page, arrive, walk, position, shot }) => {
  page.setDefaultTimeout(90000);
  await page.addInitScript(() => {
    localStorage.setItem('leuven.multiplayer', 'off');
    localStorage.setItem('leuven.stamps', '["Boekarest"]');
    localStorage.setItem('leuven.vaartkom', '33.2');
  });
  const button = page.getByRole('button', { name: 'Return to clear pavement', exact: true });
  const progress = () =>
    page.evaluate(() => ['leuven.visited', 'leuven.stamps', 'leuven.vaartkom'].map((k) => localStorage.getItem(k)));
  async function recover(name, start, end, loaded = () => true) {
    await arrive(start, end, undefined, true);
    await walk(end);
    const stuck = await position();
    assert.ok(!clearPavement(grid, stuck, loaded), JSON.stringify(stuck));
    const before = await progress();
    await page.keyboard.press('h');
    await page.keyboard.press('m');
    await button.waitFor();
    await shot(name + '-before');
    await button.click();
    await page.waitForFunction(({ x, z }) => {
      const p = window.lb.U.uTorch.value;
      return Math.hypot(x - p.x, z - p.z) >= 1.59;
    }, stuck);
    const back = await position();
    assert.ok(clearPavement(grid, back, loaded), JSON.stringify(back));
    assert.deepEqual(await progress(), before);
    await shot(name + '-back');
    await page.keyboard.down('s');
    try {
      await page.waitForFunction(
        ({ x, z }) => {
          const p = window.lb.U.uTorch.value;
          return Math.hypot(x - p.x, z - p.z) > 0.6;
        },
        back,
        { timeout: 5000 },
      );
    } finally {
      await page.keyboard.up('s');
    }
    console.log(name, stuck, 'returned to', back);
  }
  await recover('rail', vaartstraatPoint(8, 2), vaartstraatPoint(8, 6.46));
  await recover('terrace', { x: -65.009, z: 154.441 }, { x: -69.12, z: 154.441 });

  let missing = 0;
  await page.context().route('**/city/g/1_0.bin*', (route) => {
    missing++;
    return route.abort();
  });
  // An unloaded tile keeps city's pending count positive. For this one
  // leg wait only for the near side and the live first-person camera.
  await page.goto((process.argv[2] ?? 'http://localhost:8787') + '/?roam=995,-145,-1.57079633', {
    waitUntil: 'domcontentloaded',
  });
  await page.waitForSelector('.street-head span:text("Free roam")');
  await page.waitForFunction(() => window.lb.e.city.groundLoaded(995, -145));
  await page.keyboard.press('v');
  await page.keyboard.press('h');
  await page.waitForTimeout(800);
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(() => window.lb.U.uTorch.value.x > 1003, undefined, { timeout: 25000 });
  } finally {
    await page.keyboard.up('w');
  }
  assert.ok(missing > 0);
  assert.equal(await page.evaluate(() => window.lb.e.city.groundLoaded(1003, -145)), false);
  await page.keyboard.press('h');
  await page.keyboard.press('m');
  await button.click();
  await page.waitForFunction(() => window.lb.U.uTorch.value.x < 1000);
  const back = await position();
  assert.ok(
    clearPavement(grid, back, (p) => p.x < 1000),
    JSON.stringify(back),
  );
  await shot('tile-back');
  console.log('tile', missing, 'missing responses, returned to', back);
});
