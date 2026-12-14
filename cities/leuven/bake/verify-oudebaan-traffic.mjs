import { streetMeters } from './streetMeters.mjs';
import { streetWalk } from './streetWalk.mjs';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';
import { oudebaanParking } from '../../../shared/oudebaanParking.ts';
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const origin = process.argv[2] ?? 'http://localhost:8787';
const browser = await chromium.launch({ channel: process.env.CHROME_CHANNEL ?? 'chrome' });
const errors = [];
try {
  // Measure both sides of the house row. An empty track behind the houses
  // would give silence without demonstrating that the wall filter works.
  async function listen(drop) {
    const page = await streetMeters(browser, origin, errors, drop);
    try {
      await page.waitForFunction(() => window.road.scene && window.lb.e.city.pending === 0);
      await page.waitForTimeout(9300);
      const sound = await page.evaluate(() => window.road.tracks.flat());
      assert.ok(sound.length > 10, drop);
      const tyre = Math.max(...sound.map((r) => r.tyre));
      const muffled = sound.filter((r) => r.cutoff < 550 && r.tyre > 0.0001).length;
      console.log(drop, sound.length, 'audio samples, peak tyre gain', tyre, 'filtered', muffled);
      return { tyre, muffled };
    } finally {
      await page.close();
    }
  }
  const road = await listen('4295.07,1898.81,.1');
  const garden = await listen('4307,1935.3,0');
  assert.ok(road.tyre > 0.055 && garden.tyre < road.tyre * 0.45 && garden.muffled > 5);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

await streetWalk('oudebaan-traffic', async ({ page, arrive, walk, shot }) => {
  async function observe(name, x, z, u, v, small = false) {
    await arrive({ x, z }, { x: u, z: v }, undefined, small);
    const { samples, parked } = await page.evaluate(
      async ({ x, z }) => {
        const samples = [];
        for (let i = 0; i < 20; i++) {
          await new Promise((resolve) => setTimeout(resolve, 300));
          samples.push(
            window.scene.children
              .filter(
                (c) =>
                  c.visible &&
                  ['walking', 'cycling', 'driving'].includes(c.name) &&
                  Math.hypot(x - c.position.x, z - c.position.z) < 65,
              )
              .map((c) => [c.name, c.position.x, c.position.z]),
          );
        }
        const parked = [];
        const matrix = window.cam.matrix.clone();
        for (const batch of window.scene.children) {
          if (!batch.visible || !/^Leuven (close-)?(car|van)\d+$/.test(batch.name)) continue;
          for (let i = 0; i < batch.count; i++) {
            batch.getMatrixAt(i, matrix);
            parked.push([matrix.elements[12], matrix.elements[14]]);
          }
        }
        return { samples, parked };
      },
      { x, z },
    );
    await shot(name);
    const rows = samples.flat();
    const [walkers, bikes, cars] = ['walking', 'cycling', 'driving'].map(
      (k) => rows.filter(([n]) => n === k).length / samples.length,
    );
    const grass = rows.filter(([n, x, z]) => n === 'walking' && oudebaanSurface(x, z) === 'grass');
    console.log(name, { walkers, bikes, cars, grass: grass.length });
    assert.equal(grass.length, 0, String(grass[0]));
    assert.ok(walkers > 0);
    for (const [, a, b] of oudebaanParking)
      if (Math.hypot(a - x, b - z) < 42)
        assert.ok(
          parked.some(([u, v]) => Math.hypot(u - a, v - b) < 0.01),
          [a, b].join(','),
        );
    return cars;
  }
  const main = await observe('traffic', 4295.07, 1898.81, 4350, 1919, true);
  await observe('parking', 3874.31, 1971.45, 3913.88, 1975.5);
  await observe('eight', 3870, 2015.5, 3886, 2010, true);
  await observe('loop', 4086, 1931, 4117, 1930);
  await observe('rondelaan', 3981.03, 1969.73, 4002, 1972, true);
  await observe('bend', 3947, 2072.5, 3920, 2087);
  const quiet = await observe('oudebaan', 4200.1, 2019.38, 4100, 2026);
  assert.ok(main > quiet);
  await page.keyboard.press('l');
  await page.waitForTimeout(1200);
  assert.equal(await page.locator('select[aria-label="Street lighting"]').inputValue(), 'dusk');
  await walk({ x: 4200, z: 2016.45 });
  await shot('dusk');
  await walk({ x: 4172, z: 2018.1 });
  await shot('home');
});
