import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';

await streetWalk('market-entrance', async ({ page, arrive, walk, look, overhead }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-12T10:00:00Z'));
  const pump = { x: -43, z: 126 };
  for (const phase of ['noon', 'evening']) {
    await arrive({ x: -23.4, z: 103 }, { x: -33, z: 122 }, () => window.scene.getObjectByName('Sint-Janspomp'));
    const noon = phase === 'noon';
    await page.getByLabel('Street lighting').selectOption(noon ? 'live' : 'dusk', { force: true });
    await page.waitForFunction(
      (noon) => (noon ? window.lb.U.uHour.value === 12 : window.lb.U.uLamps.value === 0.83),
      noon,
    );
    const snapshot = await page.evaluate(() => {
      const out = [];
      window.scene.getObjectByName('Core Leuven storefronts').traverse((o) => {
        if (o.name.endsWith(' · valance')) out.push([o.name, +o.position.y.toFixed(2), +o.position.z.toFixed(2)]);
      });
      return { hour: window.lb.U.uHour.value, lamps: window.lb.U.uLamps.value, shades: out.sort() };
    });
    console.log(phase, snapshot);
    assert.deepEqual(snapshot.shades, [
      ['Ambiorix · valance', 2.58, 3.02],
      ...Array(3).fill(['De Rector · valance', 2.67, 3.61]),
    ]);
    await look(phase + '-approach', { x: -33, z: 122 }, -0.03);
    await walk({ x: -29.2, z: 116 });
    await look(phase + '-opening', { x: -37, z: 134 }, -0.06);
    await walk({ x: -34, z: 121 });
    if (noon) {
      await walk({ x: -40, z: 127 });
      await look('noon-tables', { x: -29, z: 130 }, 0.12);
      await walk({ x: -41.2, z: 131 });
      await look('noon-pump', pump, -0.11);
      await walk({ x: -43, z: 137 });
      await look('noon-return', { x: -28, z: 116 }, 0.04);
    } else {
      await walk({ x: -29.65, z: 124.5 });
      await walk({ x: -29.38, z: 127.46 });
      await look('evening-canopy', { x: -33.4, z: 135.5 }, 0.17);
      await walk({ x: -32.87, z: 133.88 });
      await look('evening-screen', pump, 0.02);
      await walk({ x: -37.6, z: 142.57 });
      await look('evening-return', { x: -31.26, z: 130.92 }, 0.1);
    }
    if (noon) await overhead({ x: -36, z: 120 }, 79);
  }
});
