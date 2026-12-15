import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { landing, localQuay, quay, quayHeight, steps, waterline } from '../../../shared/vaartkom.ts';

await streetWalk('opek', async ({ page, arrive, walk, aim, position, shot, look, overhead, syncAim }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('H_Entrepot') &&
    window.scene.getObjectByName('P_Steiger') &&
    window.scene.getObjectByName('OPEK');
  const lighting = async (value) => {
    for (let i = 0; i < 4; i++) {
      if ((await page.getByLabel('Street lighting').inputValue()) === value) break;
      await page.keyboard.press('l');
    }
    await page.waitForFunction(
      (night) => (night ? window.lb.U.uNight.value > 0.8 : window.lb.U.uNight.value < 0.1),
      value === 'night',
    );
  };
  const at = (p) =>
    page.waitForFunction(
      ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) < 0.2,
      p,
      { timeout: 5000 },
    );
  const watch = () =>
    page.evaluate(() => {
      const { e, U } = window.lb;
      const render = e.post.render;
      window.heights = [];
      e.post.render = function (...args) {
        const { x, y, z } = U.uTorch.value;
        window.heights.push({ x, y: y - 1.43, z });
        return render.call(this, ...args);
      };
    });
  const compare = async () => {
    const samples = await page.evaluate(() => window.heights);
    let count = 0,
      max = 0;
    const levels = new Set();
    for (const { x, y, z } of samples) {
      const h = quayHeight(x, z);
      if (h === undefined) continue;
      count++;
      levels.add(h.toFixed(3));
      max = Math.max(max, Math.abs(h - y));
    }
    console.log(count, 'supported frames, largest gap', max, 'levels', [...levels]);
    assert.ok(max < 0.002 && count > 10);
    return levels;
  };
  await arrive(quay(steps, -3.15), quay(steps, 2.4), ready);
  await lighting('day');
  await look('steps', quay(steps, 1.08), -0.49);
  await watch();
  await walk(quay(steps, 2.27));
  await walk(quay(25.44, 2.25));
  await look('landing', quay(steps, 0.78), -0.09);
  await walk(quay(steps, 2.25));
  await walk(quay(steps, -2.5));
  await look('pier', quay(18, 1.75), -0.29);
  await walk(quay(steps, 2.27));
  await walk(quay(19, 2.27));
  const levels = await compare();
  assert.ok(levels.size >= 6);
  await page.keyboard.press('e');
  await page.waitForSelector('.street-head span:text("Electric boat")', { state: 'attached' });
  await page.waitForTimeout(540);
  await syncAim();
  const building = { x: -14.72, z: -872 };
  await look('from-boat', quay(steps, 0.43), -0.052);
  await lighting('night');
  // Record actual render calls to the mirror target while facing OPEK.
  await page.evaluate(() => {
    const { U } = window.lb;
    window.passes = {};
    for (const name of ['H_Entrepot', 'OPEK', 'P_Steiger', 'H_Tuin']) {
      const mesh = window.scene.getObjectByName(name),
        draw = mesh.onBeforeRender;
      window.passes[name] = 0;
      mesh.onBeforeRender = function (...args) {
        if (U.uStreetReflPass.value && U.uNight.value > 0.8) window.passes[name]++;
        draw.apply(this, args);
      };
    }
  });
  await look('aboard-night', building, -0.034);
  await look('rail-night', quay(steps, 0), -0.17);
  const reflection = await page.evaluate(() => ({
    passes: window.passes,
    water: window.lb.U.uStreetWaterLevel.value,
    active: window.lb.U.uStreetReflOn.value,
  }));
  console.log(reflection);
  assert.equal(reflection.active, 1);
  assert.ok(Math.abs(reflection.water - waterline) < 0.01);
  assert.ok(Object.values(reflection.passes).every((v) => v > 0));
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(() => window.scene.getObjectByName('Vaarplezier').position.x > 34, null, {
      timeout: 9000,
    });
  } finally {
    await page.keyboard.up('w');
  }
  const p = await position();
  assert.ok(localQuay(p.x, p.z).u > 33);
  await shot('cruise');
  await page.keyboard.press('e');
  await at(landing);
  await syncAim();
  await look('ashore-night', quay(17, 2.2), -0.23);
  await arrive(quay(-13, 11), quay(0, 11), ready);
  await lighting('day');
  await watch();
  await walk(quay(-1.45, 11));
  await look('view', quay(20, 14), -0.066);
  await walk(quay(-1.45, 17.31));
  const surface = await compare();
  assert.equal(surface.size, 2);
  const stand = await position();
  const seat = quay(-3.59, 16.62);
  await walk(quay(-2.09, 16.62));
  await aim(seat, -0.34);
  const before = await position();
  await page.keyboard.press('e');
  await at(seat);
  await shot('seated');
  await page.keyboard.press('e');
  await at(before);
  await syncAim();
  await walk(stand);
  // Cross in both directions. Use only frames beyond the shoreline for
  // comparing grades, since the buried ramp toes share the bank surface.
  await arrive(quay(5, -2), quay(5, 30), ready);
  await lighting('day');
  await look('crossing', quay(5, 11), -0.128);
  await watch();
  await walk(quay(5, 30));
  await look('south', quay(5, 20), -0.09);
  await walk(quay(5, -2));
  const route = await page.evaluate(() => window.heights);
  let largest = 0,
    supported = 0;
  for (const { x, z, y } of route) {
    const { d } = localQuay(x, z);
    if (d > 0.15 && d < 27.6) {
      largest = Math.max(largest, Math.abs(y - quayHeight(x, z)));
      supported++;
    }
  }
  console.log(supported, 'frames across the basin, max height error', largest);
  assert.ok(largest < 0.002 && supported > 75);
  await overhead(quay(5, 12), 74, -0.122);
  await shot('basin');
  const door = { x: 24, z: -869 };
  await arrive(door, building, ready);
  await lighting('day');
  await look('door', building, 0.103);
  await walk({ x: -3, z: -863 });
  await look('apron', { x: -14, z: -873 }, 0.089);
  await overhead({ x: -27, z: -873 }, 93, 0.118);
  await arrive(door, building, ready, true);
  await lighting('night');
  await look('warehouse-night', building, 0.103);
});
