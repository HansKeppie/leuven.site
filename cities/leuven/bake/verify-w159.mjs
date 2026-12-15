import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
import { marketSpot as at } from '../../../shared/vismarkt.ts';
import { craquele, frontPoint } from '../../../shared/fittedFronts.ts';
const small = process.env.SMALL === '1';
await streetWalk('vismarkt-east', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  await arrive(at(10.7, 5.63), at(2.83, 0), () => window.scene?.getObjectByName('Vismarkt · Bakfiets')?.visible, small);
  if (process.env.BASELINE !== '1') {
    const [names, holes] = await page.evaluate(() => [
      window.scene.children
        .map((x) => x.name)
        .filter(
          (s) =>
            s.startsWith('Vismarkt · ') && !s.includes('Bakfiets') && !s.includes('Customer') && !s.includes('Parking'),
        ),
      window.lb.U.uRooms.value.slice(0, window.lb.U.uRoomCount.value).map((r) => [r.x, r.y]),
    ]);
    assert.deepEqual(names, []);
    for (const { x, z } of [at(-56.025, 1.895), at(5.44, -0.607), at(-35.42, 0.96)])
      assert.ok(holes.some(([a, b]) => Math.hypot(x - a, z - b) < 0.01));
  }
  await look('south', at(2.83, 0), 0.267);
  async function stop(u, d, view, target, pitch = 0.178) {
    await walk(at(u, d));
    await look(view, at(target, 0), pitch);
  }
  await stop(5.71, 5.7, 'tiffany', 5.71);
  await stop(0.15, 7.36, 'bakery', 0.15, 0.297);
  await look('roofs', at(2.73, 0), 0.885);
  await stop(-6.19, 7.47, 'mirte', -5.931, 0.231);
  await stop(-11.56, 5.36, 'passage', -5.76, 0.233);
  await stop(-21.33, 6.27, 'shops', -30.5, 0.335);
  await stop(-28.36, 6.16, 'jeweller', -28.68, 0.176);
  await look('gable', at(-28.68, 0), 0.979);
  await stop(-36.84, 8.542, 'cafe', -37.286, 0.219);
  await look('upper', at(-37.133, 0), 0.754);
  await stop(-41.12, 5.315, 'arch', -41.13, 0.185);
  await stop(-46.12, 6.29, 'ivy', -38.4, 0.175);
  await look('northward', at(-53.926, 0), 0.321);
  await stop(-56.73, 7.642, 'atelier', -56.171, 0.211);
  await look('loft', at(-56.171, 0), 0.856);
  await stop(-62.456, 7.751, 'north', -54.13, 0.352);
  await walk(at(-55.93, 4.111));
  await look('entry', at(-56.55, 0), 0.019);
  if (process.env.BASELINE !== '1') {
    // At this corner both rows of shops share the city's opening budget.
    await page.waitForFunction(() => window.scene.getObjectByName('Craquele_Signs'));
    const holes = await page.evaluate(() =>
      window.lb.U.uRooms.value.slice(0, window.lb.U.uRoomCount.value).map((r) => [r.x, r.y]),
    );
    for (const { x, z } of [craquele.end, frontPoint(craquele, -0.93, 0), at(-56.025, 1.895), at(-35.42, 0.96)])
      assert.ok(
        holes.some(([a, b]) => Math.hypot(x - a, z - b) < 0.01),
        JSON.stringify({ x, z, holes }),
      );
  }
  await walk(at(-54.68, 6.412));
  for (let u of [-42.04, -29.4, -12, 7.8]) await walk(at(u, 6.38));
  await overhead(at(-27.46, -1.7), 74, 2.426);
});
