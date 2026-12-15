import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

// From the Grasmushof corner, +u goes north and +d faces Kapucijnenvoer.
const yaw = Math.atan2(8.0625, 0.8125), c = Math.cos(yaw), s = Math.sin(yaw);
const at = (u, d) => ({ x: -695.75 + c * u + s * d, z: 346.3125 - s * u + c * d });
const baseline = process.env.BASELINE === '1';

await streetWalk('trente', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1100, height: 714 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Kapucijnenvoer · Botaniq')
    : () => window.scene.getObjectByName('Trente_Letters');
  await arrive(at(11.9, 6.45), at(4, 0), ready, process.env.SMALL === '1');
  const ground = await page.evaluate(() => {
    return (window.scene.getObjectByName('Trente') ?? window.scene.getObjectByName('Kapucijnenvoer · Botaniq')).position.y;
  });
  console.log('Paving level', ground);
  await look('north', at(4, 0), 0.15);
  await walk(at(3.75, 7.44));
  await look('front', at(4.05, 0), 0.213);
  await walk(at(-5, 5.94));
  await look('south', at(1.4, -1.6), 0.187);
  await walk(at(-5.58, -10.28));
  await look('lane', at(0, -4.1), 0.207);
  await walk(at(-6.84, -4.1));
  await look('side', at(0, -4.1), 0.227);
  const door = at(-1.88, -4.1);
  await walk(door);
  await look('door', at(0, -4.1), 0.113);
  const p = await position();
  assert.ok(Math.hypot(p.x - door.x, p.z - door.z) < 0.44);
  await walk(at(-2.25, 2.4));
  await walk(at(10.78, 2.4));
  if (!baseline) {
    const names = await page.evaluate(() => ['Kapucijnenvoer · Botaniq', 'Kapucijnenvoer · Trente',
      'Trente_Lime', 'Trente_Letters'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(names, [0, 0, 1, 1]);
  }
  await overhead(at(4, -6), ground + 26, yaw);
});
