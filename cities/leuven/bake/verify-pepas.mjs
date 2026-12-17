import assert from 'node:assert/strict';
import { chipShop, pepas, shopPoint } from '../../../shared/pepas.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

await verifyWalkIn({
  name: 'Pepas Vegan Frituur',
  site: pepas,
  room: chipShop,
  mesh: 'Pepas_Counter',
  explore: 'fritkot',
  enter: 'Enter Pepas (E)',
  exit: 'Back to Naamsestraat (E)',
  old: { x: -1.6, z: 335.5, yaw: -2.83 },
  lookAt: shopPoint(1.33, -4.66),
  async tour({ page, walk, look, frames, inside, lighting }) {
    await walk(chipShop.entry);
    assert.equal(await inside(), true);
    await look('case', shopPoint(1.33, -4.66), -0.12);
    await frames('Counter');
    await look('neon', shopPoint(3, -1.62), -0.01);
    await walk(shopPoint(0.92, -3.48));
    await look('street', pepas, -0.05);
    await lighting('night');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await look('shelter', shopPoint(2.48, -1.44), -0.06);
    await walk(chipShop.entry);
    await look('night', shopPoint(1.49, -4.66), -0.09);
    await walk(chipShop.approach);
    assert.equal(await inside(), false);
    await look('evening', pepas, 0.22);
    await lighting('day');
    await page.getByLabel('Weather', { exact: true }).selectOption('clear', { force: true });
    await walk({ x: -6, z: 300.25 });
    await look('collegeberg', shopPoint(-1.25, -2.14), 0.16);
    await walk({ x: 1.75, z: 299.6 });
    await walk({ x: 1.75, z: 292.8 });
    await look('naamsestraat', shopPoint(1.95, 0), 0.24);
  },
});
