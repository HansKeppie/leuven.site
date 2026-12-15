import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { breweryPoint, breweryLocal } from '../../../shared/deHoorn.ts';
import { hallCentre, hallKettles } from '../../../shared/hoornVisit.ts';

const at = (u, offset = 0) => breweryPoint(u, hallCentre + offset);
await streetWalk('dehoorn-hall', async ({ page, arrive, walk, look }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () => window.scene.getObjectByName('De Hoorn')?.getObjectByName('Koepel')?.count === 8;
  const start = at(5.83);
  await arrive(start, at(0), ready, process.env.LOW === '1');
  await look('entrance', at(0), 0.128);
  await page.evaluate(() => {
    const { e, U } = window.lb;
    const render = e.post.render;
    window.samples = [];
    e.post.render = function (scene, cam, ...args) {
      const { x, y, z } = U.uTorch.value;
      window.samples.push({ x, y: y - 1.43, z });
      return render.call(this, scene, cam, ...args);
    };
  });
  await walk(at(1.38));
  await page.waitForFunction(() => window.scene.getObjectByName('PoortNoord').position.z < -0.95);
  await look('foyer', at(-5), 0.348);
  await walk(at(-1.28));
  await look('supports', at(-4.64, 3.98), 0.247);
  await look('ascent', at(-9), 0.43);
  await walk(at(-8.57));
  await look('hall', at(-18), 0.207);
  await walk(at(-11.89, 0.94));
  await look('hatch', at(-11.31, 4.34), 0.006);
  await walk(at(-15.27, 0));
  await walk(at(-15.27, 4.59));
  await look('aisle', at(-18.53, 4.34), 0.015);
  await look('flue', at(-11.89, 4.34), 0.672);
  await walk(at(-15.27, 0));
  await walk(at(-17.18));
  await look('stair', at(-24.44), 0.211);
  await walk(at(-25.52));
  await look('gallery', at(-3.1), -0.131);
  await look('upper', at(-27.177, -4.34), 0.133);
  await page.getByLabel('Street lighting').selectOption('dusk', { force: true });
  await page.waitForFunction(() => window.lb.U.uLamps.value > 0.8);
  await look('gallery-evening', at(-3.1), -0.131);
  await walk(at(-15.27));
  await look('east', at(-4.78), 0.132);
  await walk(at(-8.56));
  await look('return', at(0), -0.325);
  await walk(start);
  await page.waitForFunction(() => window.scene.getObjectByName('PoortNoord').position.z === 0);
  await look('outside', at(0), 0.466);
  const samples = await page.evaluate(() => window.samples);
  let min = Infinity,
    step = 0,
    main = 0,
    upper = 0;
  for (const [i, p] of samples.entries()) {
    if (i > 0) step = Math.max(step, Math.abs(p.y - samples[i - 1].y));
    const { u, d } = breweryLocal(p);
    for (const k of hallKettles) min = Math.min(min, Math.hypot(u - k.u, d - k.d) - k.radius);
    if (u < -8.16 && u > -20) {
      assert.ok(Math.abs(p.y - 23.02) < 0.002, String(p.y));
      main++;
    }
    if (u < -23.66) {
      assert.ok(Math.abs(p.y - 24.91) < 0.002, String(p.y));
      upper++;
    }
  }
  console.log({ main, upper, min, step, samples: samples.length });
  assert.ok(main > 100 && upper > 12 && min > 0.25 && step < 0.158);
});
