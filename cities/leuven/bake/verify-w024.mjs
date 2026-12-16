import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('bond-024', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(719.2, -83.64),
    pt(726, -89),
    baseline ? undefined : () => window.scene?.getObjectByName('BondEast_Frame')?.visible,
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
    // On these three approaches the street trees sit between the two
    // kerbs and the lettering. Look along the glass from the threshold.
    if (name === 'kokoro-door') await look('kokoro-pane', pt(731.98, -90.97), 0.086);
    if (name === 'essenciel-door') await look('essenciel-pane', pt(772.54, -85.84), 0.129);
    if (name === 'salon-door') await look('salon-pane', pt(817.21, -97.33), 0.089);
    await walk(back);
  };
  await look('west', pt(726, -89), 0.284);
  await stop('blanche', 727.011, -85.514, 726.344, -89.469);
  await approach('blanche-door', 724.935, -87.607, 724.567, -88.999);
  await look('kokoro-west', pt(732, -91), 0.278);
  await stop('kokoro', 732.374, -86.625, 731.906, -90.938);
  await approach('kokoro-door', 730.509, -89.08, 730.141, -90.473);
  await look('blanche-east', pt(726, -89), 0.272);
  await walk(pt(740, -88.3));
  await look('kokoro-east', pt(731, -91), 0.295);
  await walk(pt(754, -92.68));
  await look('liris-west', pt(762, -99), 0.36);
  await stop('liris', 762.872, -94.866, 762.531, -98.906);
  await approach('liris-door', 760.941, -96.999, 760.575, -98.391);
  await stop('gate', 771.993, -96.082, 770.719, -101.031);
  await look('liris-east', pt(763, -99), 0.28);
  await look('patio-west', pt(782, -104), 0.31);
  await stop('patio', 784.26, -99.519, 781.969, -103.938);
  await approach('patio-door', 784.506, -103.108, 784.145, -104.502);
  await walk(pt(791, -101.47));
  await look('patio-east', pt(782, -104), 0.287);
  await arrive(
    pt(747, -84.23),
    pt(754, -81),
    baseline ? undefined : () => window.scene?.getObjectByName('BondEast_Frame')?.visible,
    process.env.SMALL === '1',
  );
  await look('bittersweet-west', pt(754, -81), 0.339);
  await stop('bittersweet', 753.241, -84.952, 754.438, -81.188);
  await approach('bittersweet-door', 752.585, -82.209, 752.934, -80.812);
  await stop('fitness', 759.812, -86.679, 760.812, -82.812);
  await look('bittersweet-east', pt(754, -81), 0.326);
  await look('restaurant-west', pt(774, -86), 0.298);
  await stop('office', 766.598, -88.43, 767.594, -84.562);
  await stop('essenciel', 774.342, -90.787, 774.25, -86.281);
  await approach('essenciel-door', 776.135, -88.257, 776.496, -86.863);
  await stop('mansion', 782.442, -93.469, 783.656, -88.688);
  await walk(pt(795, -97.81));
  await look('restaurant-east', pt(774, -86), 0.375);
  await walk(pt(802, -98.45));
  await look('cards-west', pt(810, -95), 0.324);
  await stop('cards', 809.528, -100.563, 809.906, -95.438);
  await approach('cards-door', 813.057, -97.746, 813.42, -96.353);
  await look('salon-west', pt(819, -98), 0.294);
  await stop('salon', 818.706, -101.83, 818.5, -97.656);
  await approach('salon-door', 820.365, -99.617, 820.72, -98.221);
  await look('cards-east', pt(810, -95), 0.345);
  await stop('sport', 823.933, -103.177, 824.938, -99.312);
  await look('salon-east', pt(818, -98), 0.312);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [726.35, 731.94, 754.46, 762.57, 774.23, 782.32, 810.56, 818.51];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Bondgenotenlaan · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'BondEast_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  if (!baseline) await overhead(pt(772, -93), 125, 0.26);
});
