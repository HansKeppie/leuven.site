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
  async tour({ page, walk, look, frames, inside, lighting, shot, arrive }) {
    if (process.env.CUSTOMERS) {
      await arrive(chipShop.point(0, 0.9), pepas, () => window.scene?.getObjectByName('Pepas_Counter'), true);
      await page.waitForFunction(() => {
        const customers = window.scene.children.filter((a) => a.name === 'Pepas customer');
        return customers.length === 2 && customers.every((a) => a.getObjectByName('neck'));
      });
      // Hold the middle of the opening. Both rigs should settle back
      // from the player, then pass the sill after the player backs away.
      await walk(pepas);
      await page.waitForTimeout(5100);
      const positions = () =>
        page.evaluate(() =>
          window.scene.children
            .filter((a) => a.name === 'Pepas customer')
            .map(({ position: { x, y, z } }) => ({ x, y, z })),
        );
      const waiting = await positions();
      await shot('waiting');
      await page.waitForTimeout(800);
      const still = await positions();
      for (const [i, p] of still.entries()) {
        const q = waiting[i];
        assert.ok(Math.hypot(p.x - q.x, p.z - q.z) < 0.015, JSON.stringify({ waiting, still }));
        assert.ok(Math.abs(chipShop.local(p).d) > 0.72);
      }
      await page.keyboard.down('s');
      try {
        await page.waitForFunction(
          ({ x, z }) => {
            const p = window.lb.U.uTorch.value;
            return Math.hypot(p.x - x, p.z - z) > 3.6;
          },
          pepas,
          { timeout: 5000 },
        );
      } finally {
        await page.keyboard.up('s');
      }
      await shot('passing');
      await page.waitForFunction(
        ({ site, sides }) => {
          const people = window.scene.children.filter((a) => a.name === 'Pepas customer');
          return (
            people.length === 2 &&
            people.every(
              ({ position: { x, z } }, i) =>
                ((x - site.x) * Math.sin(site.yaw) + (z - site.z) * Math.cos(site.yaw)) * sides[i] < -0.15,
            )
          );
        },
        { site: pepas, sides: still.map((p) => Math.sign(chipShop.local(p).d)) },
        { timeout: 6500 },
      );
      await look('after', pepas, -0.13);
      const crossed = await positions();
      assert.ok(crossed.every((p, i) => chipShop.local(p).d * chipShop.local(still[i]).d < 0));
      console.log('Pepas customers held, passed and resumed', still.map(chipShop.local), crossed.map(chipShop.local));
    }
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
