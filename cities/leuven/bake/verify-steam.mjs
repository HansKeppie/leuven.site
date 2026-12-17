import assert from 'node:assert/strict';
import { chipShop, pepas, shopPoint } from '../../../shared/pepas.ts';
import { verifyWalkIn } from './verifyWalkIn.mjs';

const tray = shopPoint(0.19, -4.269);
await verifyWalkIn({
  name: 'Pepas Vegan Frituur',
  site: pepas,
  room: chipShop,
  mesh: 'Pepas · hot tray',
  explore: 'fritkot',
  enter: 'Enter Pepas (E)',
  exit: 'Back to Naamsestraat (E)',
  old: { x: -1.6, z: 335.5, yaw: -2.83 },
  lookAt: tray,
  async tour({ page, walk, look, frames, inside, lighting }) {
    const motion = page.getByLabel('Travel motion');
    await motion.selectOption('full', { force: true });
    await page.evaluate(() => {
      const steam = window.scene.getObjectByName('Pepas · hot tray');
      window.steamDraws = 0;
      steam.onAfterRender = () => window.steamDraws++;
    });
    async function sample(label) {
      const result = await page.evaluate(async () => {
        const steam = window.scene.getObjectByName('Pepas · hot tray');
        const { time, breeze } = steam.material.uniforms;
        const before = window.steamDraws;
        const start = time.value,
          initial = breeze.value;
        for (let i = 0; i < 30; i++) await new Promise((resolve) => requestAnimationFrame(resolve));
        return {
          visible: steam.visible,
          draws: window.steamDraws - before,
          particles: steam.visible ? steam.geometry.instanceCount : 0,
          elapsed: time.value - start,
          breeze: breeze.value - initial,
        };
      });
      console.log(label, result);
      return result;
    }
    assert.equal((await sample('Street')).draws, 0);
    await walk(chipShop.entry);
    await walk(shopPoint(0.19, -3.22));
    assert.equal(await inside(), true);
    await look('tray', tray, -0.42);
    const active = await sample('Tray');
    assert.equal(active.particles, 12);
    assert.ok(active.draws > 25 && active.draws <= 31);
    assert.ok(active.elapsed > 0 && active.breeze !== 0);
    await frames('Counter');
    await lighting('night');
    await page.getByLabel('Weather', { exact: true }).selectOption('rain', { force: true });
    await page.waitForFunction(() => window.lb.U.uShower.value > 0.97);
    await look('steam', tray, -0.42);
    await motion.selectOption('reduced', { force: true });
    await page.waitForTimeout(150);
    await look('still', tray, -0.42);
    const still = await sample('Reduced motion');
    assert.equal(still.draws, 0);
    assert.equal(still.elapsed, 0);
    await motion.selectOption('full', { force: true });
    await walk(chipShop.entry);
    await walk(chipShop.approach);
    assert.equal((await sample('Returned to street')).draws, 0);
  },
});
