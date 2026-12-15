import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('diest-007', async ({ page, arrive, walk, look, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(364.71, -66.16),
    pt(375.5, -74.7),
    baseline
      ? () => window.scene?.getObjectByName('DiestTerrace_Frame')?.visible
      : () => window.scene?.getObjectByName('DiestSports_Frame')?.visible,
    process.env.SMALL === '1',
  );
  const stop = async (name, x, z, X, Z, p = 0.193, upper = true) => {
    await walk(pt(x, z));
    await look(name, pt(X, Z), p);
    if (upper) await look(name + '-upper', pt(X, Z), 0.815);
  };
  await look('west', pt(375.5, -74.7), 0.184);
  await stop('rituals', 376.91, -68.58, 375.5, -74.7);
  await stop('rituals-east', 385.46, -71.48, 375.5, -74.7, 0.187, false);
  await look('department', pt(404.24, -69.4), 0.254);
  await stop('pme', 398.45, -73.12, 396.99, -78.96);
  await look('sports-door', pt(397.403, -67.98), 0.178);
  await look('parking', pt(391.676, -66.49), 0.143);
  await look('sports-west', pt(412.52, -71.9), 0.277);
  await stop('gap', 402.43, -74.22, 401.53, -79.82, 0.238, false);
  await stop('mayerline', 409.21, -75.67, 407.64, -81.18);
  await stop('sports', 410.91, -77.99, 412.52, -71.9, 0.254);
  await look('avenue', pt(433.18, -78.15), 0.195);
  await stop('street', 414.36, -80.41, 410.19, -84.28, 0.197, false);
  await stop('square', 422.95, -80.25, 413.66, -72.56, 0.216, false);
  await look('cut', pt(426.9375, -74.6875), 0.179);
  await look('coffee-west', pt(432.406, -77.875), 0.286);
  if (!baseline) {
    await walk(pt(425.32, -75.37));
    await look('threshold', pt(426.9375, -74.6875), 0.124);
    await walk(pt(423.25, -76.25));
    await look('terrace', pt(426.25, -73.06), 0.247);
    await walk(pt(422.95, -80.25));
  }
  await stop('coffee', 430.55, -83.64, 432.406, -77.875);
  await stop('jott', 440.21, -86.31, 442.34, -81);
  await stop('lola', 448.37, -88.88, 450.03, -83.4);
  await stop('join', 453.3, -90.62, 455.18, -85.15, 0.202, false);
  await stop('cards', 458.14, -92.31, 460.22, -86.95);
  await stop('east', 466.83, -95.37, 460.22, -86.95, 0.164, false);
  await look('cards-front', pt(466.28, -89.03), 0.17);
  await look('cards-floors', pt(466.28, -89.03), 0.855);
  await stop('cards-station', 471.42, -95.76, 466.28, -89.03, 0.236, false);
  if (!baseline) {
    await walk(pt(469.0, -93.39));
    await walk(pt(467.517, -91.07));
    await look('shop-door', pt(468.1, -89.64), 0.198);
    await walk(pt(466.83, -95.37));
  }
  await walk(pt(454.11, -91.03));
  await look('row', pt(443.5, -81.28), 0.19);
  await walk(pt(443.31, -87.66));
  await look('return', pt(431.88, -77.72), 0.234);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [374.79, 396.99, 407.64, 412.52, 431.88, 442.06, 450.07, 460.22];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Diestsestraat · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'DiestSports_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  await overhead(pt(416, -78), 97, 0.28);
});
