import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { fietslab, frontPoint } from '../../../shared/fittedFronts.ts';

const at = (u, d) => frontPoint(fietslab, u, d);
const { door, gate } = fietslab;
const baseline = process.env.BASELINE === '1';

await streetWalk('fietslab', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Rijdende-Artillerielaan · Fietslab')
    : () => window.scene.getObjectByName('Fietslab_Letters');
  await arrive(at(8.5, 6.2), at(-5.3, 0), ready, process.env.SMALL === '1');
  const ground = await page.evaluate(() =>
    (window.scene.getObjectByName('Fietslab') ?? window.scene.getObjectByName('Rijdende-Artillerielaan · Fietslab')).position.y);
  console.log('Paving level', ground);
  await look('east', at(-4.8, 0), 0.203);
  await walk(at(-7.3, 5.85));
  await look('front', at(-7.3, 0), 0.266);
  await walk(at(-23, 6));
  await look('west', at(-14, 0), 0.233);
  await walk(at(door, 3.35));
  await look('door', at(door, 0), 0.072);
  await walk(at(door, 0.93));
  const p = await position();
  assert.ok(Math.hypot(p.x - at(door, 0).x, p.z - at(door, 0).z) < 1.28);
  await walk(at(door, 1.82));
  await walk(at(-25, 1.61));
  await walk(at(2, 1.61));
  await walk(at(gate, 4));
  await look('gate', at(gate, 0), 0.105);
  await walk(at(gate, 1.24));
  if (!baseline) {
    const names = await page.evaluate(() => ['Rijdende-Artillerielaan · Fietslab', 'Fietslab',
      'Fietslab_Gate', 'Fietslab_Bikes'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(names, [0, 1, 1, 1]);
  }
  await overhead(at(-11.8, -6), ground + 31, -fietslab.yaw);
});
