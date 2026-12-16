import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('bond-020', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(375.1, 7.197),
    pt(383, 1),
    baseline ? undefined : () => window.scene?.getObjectByName('BondArcades_Frame')?.visible,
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
  await look('west', pt(383, 1), 0.173);
  await walk(pt(375.2, 6.81));
  await walk(pt(378.51, 5.37));
  await stop('royal', 382.502, 4.799, 382.062, 0.812);
  await approach('royal-door', 381.086, 2.565, 380.713, 1.174);
  await walk(pt(384.44, 2.786));
  await stop('swan', 387.327, 3.423, 386.531, -0.375);
  await approach('swan-door', 387.743, 0.796, 387.377, -0.597);
  await stop('we', 391.369, 3.112, 391.031, -1.594);
  await look('east', pt(383, 0), 0.332);
  await walk(pt(400, .774));
  await look('perfume-west', pt(407, -5), 0.286);
  await stop('perfume', 407.26, -1.444, 407.438, -5.969);
  await approach('perfume-door', 406.496, -4.221, 406.119, -5.611);
  await walk(pt(410, -2.849));
  await look('perfume-east', pt(405, -6), 0.366);
  await stop('book', 418.936, -4.488, 416.844, -8.531);
  await approach('book-door', 418.992, -7.627, 418.611, -9.016);
  await stop('arch', 424.136, -6.363, 422.781, -10.125);
  await approach('arch-door', 421.896, -8.407, 421.534, -9.801);
  await stop('douglas', 430.518, -7.879, 429.875, -12.031);
  await approach('douglas-door', 429.527, -10.443, 429.148, -11.832);
  await walk(pt(431.31, -8.077));
  await look('phone-west', pt(438, -14), 0.348);
  await stop('phone', 439.724, -9.814, 438.75, -14.438);
  await approach('phone-door', 439.154, -13.055, 438.78, -14.446);
  await look('eye-west', pt(446, -16), 0.214);
  await stop('eye', 447.39, -12.342, 446.25, -16.438);
  await approach('eye-door', 448.815, -15.626, 448.448, -17.019);
  await look('phone-east', pt(439, -14), 0.28);
  await look('juttu-west', pt(454, -18), 0.335);
  await stop('juttu', 454.489, -13.996, 452.406, -18.094);
  await approach('juttu-door', 453.522, -16.907, 453.141, -18.296);
  await stop('bevel', 460.778, -16.479, 455.969, -19.719);
  await look('eye-east', pt(446, -16), 0.271);
  await walk(pt(461.085, -18.231));
  await stop('side', 462.602, -26.271, 455.656, -24.938);
  await walk(pt(463, -17.35));
  await look('juttu-east', pt(454, -18), 0.341);
  await walk(pt(465, -11.7));
  await look('caroline-east', pt(452, -1), 0.38);
  await stop('entry', 469.543, -4.47, 463.469, -1.594);
  await approach('entry-door', 464.831, -2.088, 463.539, -1.451);
  await walk(pt(464, -9.6));
  await stop('caroline', 449.548, -6.253, 452.062, -0.969);
  await walk(pt(445, -4.29));
  await look('wear-east', pt(433, 4), 0.361);
  await look('caroline-west', pt(456, -1), 0.298);
  await walk(pt(440, -2.162));
  await look('bow', pt(440, 2), 0.388);
  await stop('wear', 430.737, -1.11, 432.0, 4.531);
  await approach('wear-door', 439.865, 0.896, 440.244, 2.285);
  await walk(pt(423, 1.114));
  await look('posters', pt(428, 5), 0.329);
  await walk(pt(416, 3.232));
  await look('wear-west', pt(431, 5), 0.284);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [382.04, 386.55, 408.19, 430.72, 438.73, 446.22, 452.39, 453.83];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Bondgenotenlaan · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'BondArcades_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  if (!baseline) await overhead(pt(420, -3), 91, 0.336);
});
