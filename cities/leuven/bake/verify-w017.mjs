import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('bond-017', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(195, 49),
    pt(207, 43),
    baseline ? undefined : () => window.scene?.getObjectByName('BondWest_Frame')?.visible,
    process.env.SMALL === '1',
  );
  const stop = async (name, x, z, X, Z, p = 0.193, upper = true) => {
    await walk(pt(x, z));
    await look(name, pt(X, Z), p);
    if (upper) await look(name + '-upper', pt(X, Z), 0.815);
  };
  const approach = async (name, x, z, X, Z) => {
    if (baseline) return;
    const back = await position();
    await walk(pt(x, z));
    const at = await position();
    assert.ok(Math.hypot(at.x - X, at.z - Z) < 1.86, name);
    await look(name, pt(X, Z), 0.146);
    await walk(back);
  };
  await look('west', pt(207, 43), 0.173);
  await stop('darza', 203.446, 48.622, 202.344, 44.156);
  await approach('darza-door', 201.966, 45.753, 201.616, 44.336);
  await look('arches', pt(216, 41), 0.31);
  await stop('cash', 209.351, 47.288, 208.25, 42.719);
  await approach('cash-door', 208.184, 44.237, 207.842, 42.817);
  await walk(pt(209, 44.86));
  await walk(pt(214, 43.93));
  await stop('hair', 217.095, 44.895, 214.656, 41.125);
  await approach('hair-door', 215.166, 42.501, 214.801, 41.088);
  await stop('fashion', 221.703, 44.408, 220.469, 39.625);
  await approach('fashion-door', 222.451, 40.621, 222.086, 39.208);
  await look('back', pt(205, 44), 0.163);
  await walk(pt(230, 40));
  await look('salon', pt(217, 40), 0.34);
  await look('crossing', pt(254, 32), 0.163);
  await walk(pt(239, 38));
  await walk(pt(245, 35));
  await walk(pt(250, 34));
  await look('atlantic', pt(257, 31), 0.337);
  await stop('neuhaus', 253.32, 34.765, 253.656, 31.359);
  await approach('neuhaus-door', 254.644, 32.615, 254.286, 31.2);
  await walk(pt(255, 33.33));
  await stop('fresh', 260.887, 34.453, 259.719, 29.828);
  await approach('fresh-door', 261.599, 30.859, 261.241, 29.444);
  await look('station', pt(273, 27), 0.163);
  await stop('books', 272.948, 31.615, 272.562, 26.656);
  await approach('books-door', 273.879, 27.804, 273.487, 26.398);
  await walk(pt(284, 28));
  await look('east', pt(272, 26), 0.238);
  await walk(pt(267, 32));
  await look('return', pt(254, 31), 0.163);
  await look('junction', pt(243, 54), 0.163);
  await stop('damp', 242.057, 49.758, 243.25, 54.438);
  await approach('damp-door', 242.318, 53.169, 242.678, 54.584);
  await look('even', pt(225, 59), 0.163);
  await stop('betty', 228.158, 53.125, 229.438, 58.062);
  await approach('betty-door', 227.159, 57.145, 227.525, 58.558);
  await stop('tattoo', 221.09, 54.741, 222.406, 59.875);
  await approach('tattoo-door', 222.121, 58.441, 222.483, 59.855);
  await walk(pt(210, 59));
  await look('south', pt(225, 59), 0.233);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [202.35, 214.66, 220.48, 222.39, 229.42, 243.24, 254.94, 272.55];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Bondgenotenlaan · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'BondWest_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  if (!baseline) await overhead(pt(237, 43), 84, 0.247);
});
