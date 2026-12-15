import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { boule, bouleSide, frontPoint } from '../../../shared/fittedFronts.ts';

const front = (u, d) => frontPoint(boule, u, d);
const side = (u, d) => frontPoint(bouleSide, u, d);
const baseline = process.env.BASELINE === '1',
  small = process.env.SMALL === '1';
await streetWalk('w264', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:30:00Z'));
  const ready = baseline
    ? () => window.scene?.getObjectByName('Augustijnenstraat · In Den Boule')
    : () => window.scene?.getObjectByName('Boule_Neon');
  const door = front(boule.door, 0),
    corner = front(boule.right, 0),
    tank = side(3.267, 0);
  await arrive(front(-9.296, -3.652), front(-5.566, -1.38), ready, small);
  await look('west', front(-5.044, -1.386), 0.278);
  await walk(front(-7.878, 1.536));
  await look('turn', door, 0.203);
  await look('mural', front(-4.661, -0.625), 0.842);
  await walk(front(-4.007, 4.161));
  await look('front', front(0.816, 0), 0.349);
  await walk(front(boule.door, 4.587));
  await look('entry', door, 0.207);
  await look('upper', door, 0.741);
  await walk(front(boule.door, 2.569));
  await look('neon', door, 0.665);
  await look('door', door, 0.031);
  if (!baseline) {
    await walk(front(boule.door, 1.142));
    await look('diamond', door, -0.082);
  }
  await walk(front(3.461, 4.455));
  await look('window', front(2.122, 0), 0.181);
  await walk(front(8.558, 6.819));
  await look('corner', front(3.266, -0.586), 0.367);
  await look('lion', corner, 0.585);
  await walk(side(1.11, 6.583));
  await look('side', tank, 0.296);
  await walk(side(3.276, 4.913));
  await look('tank', tank, 0.643);
  await walk(side(6.866, 3.951));
  await look('blade', side(4.578, 0), 0.521);
  await walk(side(11.286, 4.366));
  // A van may cross the pavement view between the corner and this stop.
  await page.waitForTimeout(1700);
  await look('north', side(4.068, 0), 0.287);
  await page.waitForTimeout(2400);
  await look('return', side(4.068, 0), 0.287);
  await walk(side(-3.188, 4.126));
  await walk(front(1.636, 3.843));
  await walk(front(-7.868, 1.933));
  if (!baseline) {
    for (const n of ['Boule_Neon', 'Boule_Door', 'Boule_Tank'])
      assert.equal(await page.evaluate((name) => window.scene.getObjectsByProperty('name', name).length, n), 1);
    assert.equal(
      await page.evaluate(() => window.scene.getObjectsByProperty('name', 'Augustijnenstraat · In Den Boule').length),
      0,
    );
  }
  await overhead(front(0.413, -3.562), 48.283, -boule.yaw);
  if (!baseline) {
    await arrive(front(boule.door, 4.587), door, ready, small);
    await page.getByLabel('Street lighting').selectOption('night', { force: true });
    await page.waitForFunction(() => window.lb.U.uLamps.value > 0.94);
    if (await page.evaluate(() => window.lb.U.uTorch.value.w > 0)) await page.keyboard.press('t');
    await page.waitForFunction(() => window.lb.U.uTorch.value.w === 0);
    await look('night', door, 0.207);
  }
});
