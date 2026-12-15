import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';

await streetWalk('oudebaan-24', async ({ page, arrive, walk, look, overhead, position }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () => window.scene.getObjectByName('Oudebaan · Korbeek-Lo')?.children.length > 0;
  const door = { x: 4238.53, z: 2012.9 };
  const south = { x: 4236.9, z: 2022 };
  await arrive(south, door, ready);
  const elevations = () =>
    page.evaluate(() =>
      [22, 24, 26, 27, 29].map((n) => {
        const wall = window.scene.getObjectByName('Oudebaan ' + n);
        return [wall.position.x, wall.geometry.index.count, wall.children.length];
      }),
    );
  const full = await elevations();
  assert.ok(full[2][0] < full[1][0] && full[1][0] < full[0][0]);
  assert.equal(full[1][2], 2, 'glazing and number plate');
  await look('front', { x: 4236.9, z: 2013 }, 0.237);
  await look('pair', { x: 4233.9, z: 2013 }, 0.216);
  await look('opposite', { x: 4241, z: 2032 }, 0.163);
  await walk({ x: 4243, z: 2017 });
  await look('from-22', door, 0.19);
  await walk({ x: 4242.7, z: 2013.94 });
  await look('threshold', door, -0.084);
  await walk({ x: 4237.68, z: 2014.22 });
  await look('plate', door, 0.014);
  for (const [x, z] of [
    [4230, 2014.68],
    [4226, 2014.94],
  ]) {
    await walk({ x, z });
    const p = await position();
    assert.equal(oudebaanSurface(p.x, p.z), 'path');
  }
  await look('from-26', { x: 4238.6, z: 2013 }, 0.05);
  await overhead({ x: 4236, z: 2017 }, 99, 0);
  await arrive(south, door, ready, true);
  assert.deepEqual(await elevations(), full);
  await look('small', { x: 4236.9, z: 2013 }, 0.237);
  console.log('Same wall geometry on both settings', full);
});
