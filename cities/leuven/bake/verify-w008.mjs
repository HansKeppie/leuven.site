import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('diest-008', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(430.43, -83.59),
    pt(438, -90.41),
    baseline
      ? () => window.scene?.getObjectByName('DiestSports_Frame')?.visible
      : () => window.scene?.getObjectByName('DiestGables_Frame')?.visible,
    process.env.SMALL === '1',
  );
  const stop = async (name, x, z, X, Z, p = 0.193, upper = true) => {
    await walk(pt(x, z));
    await look(name, pt(X, Z), p);
    if (upper) await look(name + '-upper', pt(X, Z), 0.815);
  };
  await look('west', pt(438, -90.41), 0.255);
  await stop('denim', 439.81, -84.61, 437.91, -90.41);
  await look('steps', pt(439.67, -90.91), 1.01);
  await stop('office', 446.97, -86.95, 445.09, -92.75);
  await look('east-denim', pt(438, -90.41), 0.36);
  await stop('vacant', 453.37, -89.25, 451.09, -94.91, 0.151, false);
  await stop('wood', 461.91, -92.73, 459.59, -98.38);
  await look('towards', pt(471.34, -102.13), 0.162);
  await stop('arch', 474.21, -96.74, 471.34, -102.13);
  await look('shoes', pt(473.16, -91.31), 0.18);
  await look('clock', pt(473.16, -91.31), 0.872);
  await look('back', pt(465.56, -100.04), 0.221);
  await stop('silver', 476.22, -101.15, 479.28, -95.88);
  await look('blade', pt(473.16, -91.31), 0.26);
  await stop('brax', 483.37, -101.77, 480.34, -107.06);
  await look('flowers', pt(489, -112), 0.337);
  await stop('gifts', 485.47, -104.43, 488.38, -99.06);
  await look('fins', pt(479.28, -95.88), 0.29);
  await stop('chemist', 491.94, -106.68, 488.91, -111.97);
  await look('from-hema', pt(488.38, -99.06), 0.257);
  await look('cross', pt(496.19, -116.16), 0.258);
  await stop('pharmacy', 499.24, -110.87, 496.19, -116.16);
  await stop('station', 504.23, -113.65, 496.19, -116.16, 0.184, false);
  if (!baseline) {
    await walk(pt(496.38, -112.17));
    await walk(pt(495.14, -114.09));
    const p = await position();
    assert.ok(Math.hypot(p.x - 494.61, p.z + 115.24) < 1.56, 'reach the pharmacy entrance from the left');
    await look('threshold', pt(494.61, -115.24), -0.29);
    await walk(pt(496.38, -112.17));
    await walk(pt(489.46, -108.19));
    await look('board', pt(491.39, -111.81), -0.043);
    await walk(pt(488.33, -110.17));
    await look('entrance', pt(487.7, -111.27), 0.195);
    await walk(pt(489.46, -108.19));
  }
  await walk(pt(491.89, -106.72));
  await look('store', pt(481, -107.24), 0.21);
  await walk(pt(478.09, -98.62));
  await look('return', pt(470.07, -93.86), 0.213);
  await walk(pt(452.67, -90.56));
  await look('west-office', pt(445.09, -92.75), 0.157);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [437.9, 446.48, 473.14, 479.28, 489.1, 480.36, 488.95, 496.22];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Diestsestraat · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'DiestGables_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  await overhead(pt(466, -95), 78, 0.412);
});
