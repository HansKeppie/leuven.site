import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('oudebaan', async ({ page, arrive, walk, shot, look, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('Oudebaan gardens') && window.scene.getObjectByName('Oudebaan boundaries');
  const open = { x: 4255.99, z: 2016.72 };
  await arrive(open, { x: 4258, z: 2082 }, ready);
  // Three.js only uploads the draped ground when it is actually drawn.
  // An absent bound can otherwise leave the trees on the old grey surface.
  await page.waitForFunction(() =>
    window.scene
      .getObjectsByProperty('name', 'Oudebaan gardens')
      .some((o) => o.visible && o.geometry.attributes.pos4.array === null),
  );
  await shot('field');
  await look('west', { x: 4200, z: 2026 });
  await walk({ x: 4248, z: 2017.2 });
  await look('east', { x: 4297, z: 2018 });
  await look('panel', { x: 4249, z: 2046 });
  await walk({ x: 4256, z: 2025 });
  await arrive({ x: 4256, z: 2025 }, { x: 4258, z: 2069 }, ready);
  await shot('edge');
  await arrive({ x: 4104.96, z: 2178.22 }, { x: 4103, z: 2112 }, ready, true);
  await shot('drive');
  await walk({ x: 4112, z: 2179 });
  await look('south-gardens', { x: 4122, z: 2145 });
  await arrive({ x: 4011.89, z: 2039.73 }, { x: 4012, z: 2090 }, ready);
  await shot('tile-join');
  await overhead({ x: 4128, z: 2094 }, 296);
  // Neighbouring gardens north of z=2000 can also be loaded.
  const tiles = await page.evaluate(() =>
    window.scene.getObjectsByProperty('name', 'Oudebaan boundaries')
      .filter((o) => o.position.z === 2500 && o.geometry.index.count > 0)
      .map((o) => o.position.x).sort(),
  );
  assert.deepEqual(tiles, [3500, 4500]);
  console.log('Both sides of the tile join', tiles);
  for (const [key, start, to] of [
    ['c', { x: 4200.1, z: 2019.38 }, { x: 4130, z: 2024.48 }],
    ['b', { x: 4191, z: 2184 }, { x: 4230, z: 2183.25 }],
  ]) {
    await arrive(start, to, ready);
    await page.keyboard.press('v');
    await page.keyboard.press(key);
    await page.waitForFunction(
      (name) => window.scene.getObjectByName(name)?.visible,
      key === 'b' ? 'Leuven · electric longboard' : 'Leuven · city bike',
    );
    await page.keyboard.down('w');
    try {
      await page.waitForFunction(
        ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) > 22,
        start,
        { timeout: 8500 },
      );
      await shot(key === 'b' ? 'board' : 'bike');
    } finally {
      await page.keyboard.up('w');
    }
  }
  const origin = new URL(page.url()).origin;
  await page.goto(origin + '/#4174,2011,1287,140,59', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.lb?.e?.city?.loadedOnce && window.lb.e.city.pending === 0);
  await page.waitForTimeout(600);
  await shot('overview');
});
