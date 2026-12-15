import assert from 'node:assert/strict';
import { venues, doorstep, localPos } from '../../../web/src/game/venues.ts';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('diest-006', async ({ page, arrive, walk, look, overhead, shot, position, syncAim }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const pt = (x, z) => ({ x, z });
  const baseline = process.env.BASELINE === '1';
  await arrive(
    pt(335, -66),
    pt(346.18, -57.8),
    baseline
      ? () => window.scene?.getObjectByName('Diest56')?.visible
      : () => window.scene?.getObjectByName('DiestTerrace_Frame')?.visible,
    process.env.SMALL === '1',
  );
  const stop = async (name, x, z, X, Z, p = 0.193, upper = true) => {
    await walk(pt(x, z));
    await look(name, pt(X, Z), p);
    if (upper) await look(name + '-upper', pt(X, Z), 0.815);
  };
  await look('cross', pt(346.18, -57.8), 0.264);
  await stop('side', 339.01, -48.47, 346.34, -50.81, 0.265);
  await stop('bevel', 338.87, -58.954, 343.32, -57.11, 0.152, false);
  await walk(pt(340.4, -61.36));
  await stop('marengo', 345.95, -64.25, 346.31, -57.72);
  await stop('panos', 350.8, -65.36, 351.82, -58.9);
  await stop('versato', 355.73, -66.42, 356.8, -59.98);
  await stop('alley', 363.84, -66.39, 360.53, -60.78, 0.254);
  await look('west', pt(375.6, -62.87), 0.155);
  await stop('plenty', 371.77, -68.3, 372.99, -61.6);
  await stop('expo', 379.15, -70.114, 380.79, -63.63);
  await look('north', pt(389.54, -77.51), 0.235);
  await stop('betty', 384.9, -71.49, 386.2, -65.04);
  await look('south', pt(373.64, -61.81), 0.215);
  await stop('solow', 387.83, -70.89, 386.39, -76.81);
  await stop('sacha', 393.65, -71.84, 392.74, -78.1);
  await stop('east', 400.66, -73.29, 389.89, -77.68, 0.189, false);
  await look('return', pt(386.2, -65.04), 0.204);
  await walk(pt(378.98, -68.02));
  await walk(pt(364.71, -66.16));
  await look('back', pt(351.82, -58.9), 0.24);
  if (!baseline) {
    const [old, sections, rooms] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const names = [
        'Diest56',
        'Diest58',
        'Diest60',
        'Diest62',
        'Vital24',
        'Steeg62',
        'DiestTerrace_Brick',
        'DiestTerrace_Frame',
        'DiestTerrace_Counter',
        'DiestTerrace_Glas',
      ];
      return [
        window.scene.children
          .filter(
            (c) =>
              c.name.startsWith('Diestsestraat · ') &&
              [346.31, 351.82, 356.8, 372.99, 380.79, 386.2, 386.39, 392.74].includes(c.position.x),
          )
          .map((c) => c.name),
        names.map((name) => root.children.filter((c) => c.name === name && c.visible).reduce((n, c) => n + c.count, 0)),
        window.scene.children.filter((c) => c.name === 'Walk-in · Panos City').length,
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, Array(10).fill(1));
    assert.equal(rooms, 1);
  }
  const v = venues.find((v) => v.name === 'Panos City');
  await walk(pt(357.79, -64.613));
  await walk(doorstep(v, 3.126));
  await look('panos-door', v, 0.13);
  // Walk through the actual opening, then return to the street with the stamp.
  await walk(doorstep(v, -1.31));
  await look('panos-room', doorstep(v, -6), -0.079);
  await walk(doorstep(v, -3.021));
  assert.ok(localPos(v, await position()).d < -2.26);
  await page.keyboard.press('e');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('leuven.stamps') || '[]').includes('Panos City'));
  await shot('croissant');
  await page.keyboard.press('e');
  await page.waitForFunction(
    ({ x, z }) => Math.hypot(window.lb.U.uTorch.value.x - x, window.lb.U.uTorch.value.z - z) < 0.55,
    doorstep(v, 2.52),
  );
  await syncAim();
  await overhead(pt(368, -62), 89, 0.225);
});
