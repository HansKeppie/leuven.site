import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, vanDeMoer } from '../../../shared/fittedFronts.ts';
import { stationPoint } from '../../../shared/benedenplein.ts';
import { measuredPaving } from './stationWalk.ts';

const at = (u, d) => frontPoint(vanDeMoer, u, d);
const baseline = process.env.BASELINE === '1';
const door = vanDeMoer.door;

await streetWalk('vandemoer', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Benedenplein · Van De Moer Instruments')
    : () => window.scene.getObjectByName('VanDeMoer_Letters');
  await arrive(stationPoint(-9, -0.55), stationPoint(2, -0.55), ready, process.env.SMALL === '1');
  await page.waitForFunction(() => window.scene.getObjectByName('Onderdoorgang')?.count === 1 &&
    window.scene.getObjectByName('Benedenplein'));
  const ground = await page.evaluate(() => (window.scene.getObjectByName('VanDeMoer') ??
    window.scene.getObjectByName('Benedenplein · Van De Moer Instruments')).position.y);
  console.log('Paving level', ground);
  const mesh = measuredPaving(await page.evaluate(() =>
    Array.from(window.scene.getObjectByName('Benedenplein').geometry.attributes.position.array)));
  async function step(q) {
    await walk(q);
    const { x, z } = await position();
    const height = await page.evaluate(() => window.lb.U.uTorch.value.y);
    assert.ok(Math.abs(height - mesh.elevation(x, z) - 1.43) < 0.008, 'walk on the lower square');
  }
  await look('tunnel', stationPoint(3, -0.55));
  await step(stationPoint(2, -0.55));
  await look('station', at(-0.74, 0), 0.237);
  await step(at(door, 3.8));
  await look('door', at(door, 0), 0.121);
  await step(at(door, 1.96));
  const p = await position(), entry = at(door, 0);
  assert.ok(Math.hypot(p.x - entry.x, p.z - entry.z) < 2.26);
  await step(at(0.13, 2.13));
  await look('display', at(-0.6, 0), -0.012);
  await step(at(-5, 2.1));
  await step(at(-8.04, 3.41));
  await look('other', at(-4.81, 0), 0.214);
  await step(at(-8, 9.3));
  await look('stairs', at(-6.87, 0), 0.273);
  await step(at(-17, 10.36));
  await look('east', at(-1.59, 0), 0.197);
  await step(at(-8.4, 8.9));
  await look('portal', at(4, 0), 0.147);
  await step(at(-1.5, 9));
  await look('wall', at(-2.27, 0), 0.294);
  await look('upper', at(-2.27, 0), 0.768);
  await step(at(-1, 4.7));
  await look('sign', at(-0.64, 0), 0.423);
  await step(at(door, 3.8));
  await step(stationPoint(2, -0.55));
  await step(stationPoint(-9, -0.55));
  if (!baseline) {
    const count = await page.evaluate(() => ['Benedenplein · Van De Moer Instruments', 'VanDeMoer',
      'VanDeMoer_Letters', 'VanDeMoer_Instruments'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1]);
  }
  await overhead(at(-2, -1), ground + 43, -vanDeMoer.yaw);
});
