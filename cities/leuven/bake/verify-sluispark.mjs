import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { sluiceSeats, westSluice, eastSluice, sluisSection } from '../../../shared/sluispark.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { tilesDir } from '../../../server/src/core/load.ts';

const floor = readStreetGround(tilesDir());
await streetWalk('sluispark', async ({ page, arrive, walk, aim, look, position, shot, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const ready = () =>
    window.scene.getObjectByName('Sluisbank')?.count === 3 &&
    window.scene.getObjectByName('Sluispark · paden')?.visible &&
    window.scene.getObjectByName('Sluispark · Dijle')?.getObjectByName('Leuning')?.count > 16;
  const centre = (span, z) => {
    const [a, b] = sluisSection(span, z);
    return { x: (a + b) * 0.5, z };
  };
  const at = (x, z) => ({ x, z });
  for (const [label, span, dir] of [
    ['west', westSluice, 1],
    ['east', eastSluice, -1],
  ]) {
    const from = centre(span, dir === 1 ? -731 : -702),
      to = centre(span, dir === 1 ? -702 : -731);
    await arrive(from, to, ready, dir < 0);
    await look(label + '-entrance', to, -0.131);
    await page.evaluate(() => {
      const { e, U } = window.lb;
      window.samples = [];
      const render = e.post.render;
      e.post.render = function (scene, cam, ...args) {
        const { x, y, z } = U.uTorch.value;
        window.samples.push({ x, y: y - 1.43, z });
        return render.call(this, scene, cam, ...args);
      };
    });
    const mid = centre(span, span[2][2]);
    await walk(mid);
    await look(label + '-water', at(mid.x + dir * 6, mid.z), -0.33);
    // Keep walking towards the river until the player reaches the rail.
    await aim(at(mid.x + dir * 5, mid.z), -0.5);
    await page.keyboard.down('w');
    await page.waitForTimeout(1450);
    await page.keyboard.up('w');
    const p = await position(),
      edge = sluisSection(span, p.z)[dir === 1 ? 1 : 0];
    const distance = (edge - p.x) * dir;
    assert.ok(distance > 0.24 && distance < 0.39, JSON.stringify({ p, edge, distance }));
    await shot(label + '-rail');
    await walk(mid);
    await walk(to);
    const samples = await page.evaluate(() => window.samples);
    let error = 0,
      low = Infinity,
      high = -Infinity,
      count = 0;
    for (const { x, y, z } of samples) {
      error = Math.max(error, Math.abs(y - floor(x, z)));
      if (z < span[1][2] || z > span[3][2]) continue;
      low = Math.min(low, y);
      high = Math.max(high, y);
      count++;
    }
    console.log(label, { count, error, low, high, distance });
    assert.ok(error < 0.002 && low >= 19.62 && high > 19.742 && count > 30);
    if (dir === 1) await look('south', from, -0.094);
  }
  await arrive(at(-102.77, -727.6), at(-106, -745), ready);
  await look('fork', at(-104, -757), -0.073);
  for (const p of [at(-106, -745), at(-105, -755), at(-111, -759.6), at(-105, -755), at(-92, -750)]) await walk(p);
  await look('lawn', at(-74, -743), -0.074);
  await walk(at(-80, -764));
  await walk(at(-92, -750));
  await walk(at(-73, -743));
  await overhead(at(-96, -730), 81, 0);
  for (const [i, seat] of sluiceSeats.filter((s) => s.reserved).entries()) {
    const stand = at(seat.x + 1.52 * Math.sin(seat.yaw), seat.z + 1.52 * Math.cos(seat.yaw));
    await arrive(stand, seat, ready);
    await look('bench-' + i, seat, -0.46);
    for (const p of [seat, stand]) {
      await page.keyboard.press('e');
      await page.waitForFunction(
        ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) < 0.15,
        p,
        { timeout: 5000 },
      );
      if (p === seat) await shot('seated-' + i);
    }
  }
});
