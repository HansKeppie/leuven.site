import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, multipharma } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const { wall, door } = multipharma;
const at = (u, d) => frontPoint(wall, u, d);

await streetWalk('multipharma', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Désiré Mellaertsstraat · Multipharma')
    : () => window.scene.getObjectByName('Multipharma_Cross');
  await arrive(at(-17.42, 3.8), at(door, 0), ready, process.env.SMALL === '1');
  const ground = await page.evaluate(() => (window.scene.getObjectByName('Multipharma') ??
    window.scene.getObjectByName('Désiré Mellaertsstraat · Multipharma')).position.y);
  console.log('Paving level', ground);
  await look('west', at(door, 0), 0.146);
  await walk(at(-11.46, 2.77));
  await look('shutters', at(-9.85, 0), 0.12);
  await walk(at(-6.57, 2.88));
  await look('join', at(-1.25, 0), 0.247);
  await walk(at(-2.81, 3.09));
  await look('name', at(-2.18, 0), 0.347);
  await walk(at(door, 3.23));
  await look('door', at(door, 0), -0.084);
  await walk(at(3.75, 2.83));
  await look('window', at(3.04, 0), 0.033);
  await walk(at(8.46, 2.7));
  await look('corner', at(door, 0), 0.19);
  await walk(at(9.22, -3.58));
  await look('side', at(5, -2.1), 0.184);
  await walk(at(11.03, -6.66));
  await look('roof', at(5, -6.32), 0.413);
  await walk(at(12.68, 3.94));
  await look('east', at(door, 0), 0.188);
  await walk(at(4.4, 6.17));
  await look('cross', at(0.1, 0), 0.182);
  await walk(at(0.4, 8.83));
  await look('front', at(0.1, 0), 0.211);
  await walk(at(-3.61, 8.07));
  await look('upper', at(-4, 0), 0.473);
  await walk(at(-8.37, 5.08));
  await look('row', at(-3.4, 0), 0.272);
  await walk(at(-14.6, 2.84));
  await look('return', at(-3.4, 0), 0.113);
  if (!baseline) {
    await walk(at(-9.74, 1.05));
    await walk(at(-3.48, 1.05));
    await walk(at(door, 1.05));
    const p = await position(), entry = at(door, 0);
    assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 1.34, 'reach number 123');
    await look('threshold', at(door, 0), -0.64);
    await walk(at(6.5, 1.05));
    await look('posts', at(-2.57, 1.38), -0.227);
    await walk(at(6.5, -4.58));
    await walk(at(6.5, 1.05));
    await walk(at(-5.71, 1.05));
    const count = await page.evaluate(() => ['Désiré Mellaertsstraat · Multipharma', 'Multipharma',
      'Multipharma_Cross', 'Multipharma_Posts'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1]);
  }
  await overhead(at(-4.3, -4), ground + 43, -wall.yaw);
});
