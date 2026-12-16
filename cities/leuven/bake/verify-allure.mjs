import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { frontPoint, allureWall } from '../../../shared/fittedFronts.ts';

const baseline = process.env.BASELINE === '1';
const { cut, arch, yaw } = allureWall;
const at = (u, d) => frontPoint(allureWall, u, d);
const corner = at(cut / 2, -cut / 2);

await streetWalk('allure', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1280, height: 812 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const ready = baseline
    ? () => window.scene.getObjectByName('Peter Benoitlaan · Allure')
    : () => window.scene.getObjectByName('Allure_Door');
  await arrive(at(-6.839, -15.335), corner, ready, process.env.SMALL === '1');
  const h = await page.evaluate(() => (window.scene.getObjectByName('Allure') ??
    window.scene.getObjectByName('Peter Benoitlaan · Allure')).position.y);
  console.log('Ground level', h);
  await look('north', corner, 0.12);
  await walk(at(-6.802, -10.181));
  await look('hedge', at(0, -4.751), 0.203);
  await walk(at(-6.605, -4.889));
  await look('side', at(0, -5.361), 0.172);
  await walk(at(-5.94, 0.072));
  await look('turn', at(0, -2.72), 0.171);
  await walk(at(-6.194, 4.27));
  await look('posts', corner, 0.071);
  await walk(at(-6.642, 8.255));
  await look('corner', corner, 0.11);
  await walk(at(-2.157, 7.992));
  await look('west', corner, 0.151);
  await walk(at(3.746, 7.479));
  await look('front', at(6.831, 0), 0.159);
  await walk(at(8.407, 7.66));
  await look('return', at(4.434, 0), 0.092);
  await walk(at(12.839, 7.674));
  await walk(at(17.016, 7.557));
  await look('east', corner, 0.151);
  await walk(at(15.244, 3.717));
  await look('path', at(0.464, -0.472), 0.051);
  await walk(at(11.177, 3.13));
  await look('garage', at(11.203, 0), -0.029);
  await walk(at(8.183, 2.923));
  await look('arch', at(7.873, 0), -0.058);
  await walk(at(4.717, 2.896));
  await look('window', at(4.521, 0), 0.064);
  await walk(at(2.314, 2.861));
  await look('sign', at(4.459, 0), 0.246);
  await walk(at(0.721, 1.779));
  await look('street', corner, -0.102);
  await walk(at(-0.772, 1.326));
  await look('door', corner, -0.041);
  await walk(at(-1.445, -0.626));
  await look('pots', corner, -0.089);
  await walk(at(-2.299, -1.908));
  await look('plate', at(0, -2.588), 0.475);
  await walk(at(-2.612, -3.851));
  await look('shutter', at(0, -4.223), 0.217);
  await walk(at(-2.776, -6.857));
  await look('fan', at(0, -6.227), 0.064);
  await walk(at(-3.174, -8.156));
  await walk(at(-3.672, -10.68));
  await look('garden', at(-1.138, -7.457), -0.116);
  await walk(at(-3.684, -13.471));
  await look('down', at(0.122, -2.892), 0.118);
  await walk(at(-3.845, -8.489));
  await walk(at(-3.92, -3.522));
  await walk(at(-3.798, 1.099));
  await look('flat', at(0, -2.063), 0.473);
  await walk(at(-2.356, 2.758));
  await look('roof', corner, 0.754);
  await walk(at(-0.922, 1.153));
  await look('canopy', corner, 0.495);
  if (!baseline) {
    await walk(at(0.2, -0.174));
    const p = await position();
    assert.ok(Math.hypot(p.x - corner.x, p.z - corner.z) < 1.193, 'reach the salon step under the canopy');
    await look('threshold', corner, -0.622);
    await walk(at(-0.818, 1.168));
    await walk(at(1.411, 1.514));
    await walk(at(4.337, 1.518));
    await walk(at(arch, 1.525));
    await walk(at(arch, -0.323));
    await look('lobby', at(arch, -1.78), -0.119);
    await walk(at(arch, 1.313));
    await walk(at(11.603, 1.425));
    await look('clear', at(0.738, 0.678), -0.117);
    const count = await page.evaluate(() => ['Peter Benoitlaan · Allure', 'Allure', 'Allure_Door',
      'Allure_Canopy', 'Allure_Signs'].map(name => window.scene.getObjectsByProperty('name', name).length));
    assert.deepEqual(count, [0, 1, 1, 1, 1]);
  }
  await overhead(at(4.966, -3.183), h + 25, -yaw);
});
