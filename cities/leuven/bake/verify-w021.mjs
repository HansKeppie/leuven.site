import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('bond-021', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(462.5, -24),
    pt(471, -23),
    baseline ? undefined : () => window.scene?.getObjectByName('BondGallery_Frame')?.visible,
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
  await look('west', pt(473, -23), 0.284);
  await stop('return', 465.928, -23.312, 469.219, -26.906);
  await walk(pt(471, -18.54));
  await stop('vacant', 477.819, -19.408, 476.969, -23.688);
  await look('bellerose-west', pt(485, -26), 0.324);
  await stop('bellerose', 485.972, -21.78, 485.719, -25.969);
  await approach('bellerose-door', 485.301, -24.375, 484.942, -25.769);
  if (!baseline) {
    // Use normal walking controls through the arch and back to the same pavement.
    await walk(pt(485.301, -24.375));
    await walk(pt(484.447, -27.671));
    const at = await position();
    assert.ok(Math.hypot(at.x - 484.447, at.z + 27.671) < 0.3);
    await look('inside', pt(483.6, -31.19), 0.041);
    await walk(pt(485.301, -24.375));
    await walk(pt(485.972, -21.78));
  }
  await look('hm-west', pt(500, -29), 0.359);
  await walk(pt(491, -23.48));
  await look('bellerose-east', pt(485, -26), 0.373);
  await stop('hm', 497.904, -24.598, 499.125, -29.5);
  await approach('hm-door', 506.319, -29.932, 505.948, -31.323);
  await walk(pt(504, -26.35));
  await look('double', pt(505, -31), 0.274);
  await look('hm-east', pt(498, -29), 0.488);
  await stop('bay', 513.646, -28.871, 512.062, -32.969);
  await walk(pt(518, -29.97));
  await look('bay-east', pt(509, -32), 0.277);
  await arrive(
    pt(478, -7.59),
    pt(486, -10),
    baseline ? undefined : () => window.scene?.getObjectByName('BondGallery_Frame')?.visible,
    process.env.SMALL === '1',
  );
  await look('south', pt(491, -12), 0.419);
  await stop('bevel', 482.043, -10.826, 484.781, -7.625);
  await walk(pt(485, -14));
  await look('nike-west', pt(497, -13), 0.463);
  await stop('nike', 495.866, -17.828, 502.25, -14.531);
  if (!baseline) await look('nike-mark', pt(496.625, -13.019), 0.307);
  await approach('nike-door', 496.251, -14.41, 496.625, -13.019);
  await walk(pt(504, -19.455));
  await look('nike-east', pt(496, -13), 0.355);
  await look('strad', pt(511, -17), 0.351);
  await walk(pt(512, -21.45));
  await look('ton-west', pt(521, -19), 0.215);
  await approach('strad-door', 511.251, -18.441, 511.624, -17.05);
  await stop('ton', 519.815, -24.02, 521.25, -19.625);
  if (!baseline) await walk(pt(520.51, -22.37));
  await approach('ton-door', 520.869, -21.014, 521.238, -19.622);
  if (!baseline) await walk(pt(519.815, -24.02));
  await look('ah-west', pt(534, -23), 0.353);
  await walk(pt(527, -25.15));
  await look('ton-east', pt(521, -19), 0.411);
  await look('basic', pt(529, -21), 0.249);
  await stop('ah', 532.64, -27.994, 534.594, -23.219);
  await approach('ah-door', 534.434, -24.667, 534.81, -23.278);
  await walk(pt(541, -29.12));
  await look('caroll-west', pt(548, -27), 0.33);
  await look('ah-east', pt(535, -23), 0.406);
  await stop('caroll', 546.231, -31.192, 547.625, -26.719);
  await approach('caroll-door', 546.744, -27.976, 547.109, -26.584);
  await look('lione-west', pt(555, -29), 0.284);
  await stop('lione', 554.051, -33.495, 555.062, -28.719);
  await approach('lione-door', 555.535, -30.343, 555.917, -28.954);
  await look('ca-west', pt(569, -32), 0.299);
  await walk(pt(560, -34.64));
  await look('lione-east', pt(555, -29), 0.303);
  await look('caroll-east', pt(547, -27), 0.284);
  await stop('ca', 568.797, -37.827, 569.344, -32.562);
  await approach('ca-door', 568.818, -33.912, 569.189, -32.521);
  await walk(pt(577, -39.51));
  await look('canopy', pt(570, -32), 0.457);
  await walk(pt(584, -40.833));
  await look('ca-east', pt(569, -32), 0.268);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [484.83, 499.61, 501.83, 521.22, 534.91, 547.63, 555.07, 569.67];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Bondgenotenlaan · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'BondGallery_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  if (!baseline) await overhead(pt(525, -23), 127, 0.26);
});
