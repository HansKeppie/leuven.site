import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('bond-022', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(514, -29),
    pt(522, -35),
    baseline ? undefined : () => window.scene?.getObjectByName('BondStation_Frame')?.visible,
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
  await look('west', pt(526, -36), 0.284);
  await stop('westbay', 521.678, -30.725, 520.562, -35.188);
  await look('zara-west', pt(526.41, -36.66), 0.342);
  await stop('zara', 526.752, -31.998, 526.406, -36.656);
  await approach('zara-door', 527.943, -35.56, 527.589, -36.956);
  await stop('arches', 532.062, -33.36, 530.906, -37.812);
  await look('zara-east', pt(526.41, -36.66), 0.333);
  await stop('owl', 536.859, -34.613, 535.688, -39.062);
  await stop('timber', 543.925, -36.373, 542.844, -40.844);
  await stop('cajephi', 553.669, -38.832, 552.5, -43.281);
  await stop('belgica', 561.026, -40.773, 559.844, -45.219);
  await look('beximp-west', pt(564.78, -46.53), 0.342);
  await stop('beximp', 565.963, -42.085, 564.781, -46.531);
  await approach('beximp-door', 566.301, -45.445, 565.931, -46.837);
  await look('piccolo-west', pt(570.31, -48.0), 0.342);
  await walk(pt(567.93, -45.016));
  await stop('piccolo', 571.227, -44.549, 570.312, -48.0);
  await approach('piccolo-door', 569.637, -46.331, 569.268, -47.723);
  await look('beximp-east', pt(564.78, -46.53), 0.333);
  await stop('asmin', 577.208, -46.146, 576.281, -49.594);
  await look('marie-west', pt(584.03, -51.66), 0.342);
  await look('piccolo-east', pt(570.31, -48.0), 0.333);
  await stop('marie', 581.86, -47.389, 584.031, -51.656);
  await approach('marie-door', 581.219, -49.423, 580.85, -50.815);
  await look('kruidvat-west', pt(592.38, -53.84), 0.342);
  await stop('kruidvat', 593.831, -50.533, 592.375, -53.844);
  await approach('kruidvat-door', 593.578, -52.668, 593.217, -54.062);
  await look('petits-west', pt(598.91, -55.53), 0.342);
  await look('marie-east', pt(584.03, -51.66), 0.333);
  await stop('petits', 599.797, -52.074, 598.906, -55.531);
  await approach('petits-door', 597.881, -53.78, 597.521, -55.174);
  await look('kruidvat-east', pt(592.38, -53.84), 0.333);
  await stop('house', 607.368, -54.124, 606.406, -57.562);
  await look('phone-west', pt(614.03, -59.62), 0.342);
  await look('petits-east', pt(598.91, -55.53), 0.333);
  await stop('phone', 614.921, -56.168, 614.031, -59.625);
  await approach('phone-door', 613.179, -57.919, 612.82, -59.313);
  await walk(pt(623, -56.7));
  await look('phone-east', pt(614, -60), 0.34);
  await arrive(
    pt(627, -52.7),
    pt(618, -46),
    baseline ? undefined : () => window.scene?.getObjectByName('BondStation_Frame')?.visible,
    process.env.SMALL === '1',
  );
  await look('elly-east', pt(618, -46), 0.292);
  await stop('elly', 617.014, -49.58, 618.094, -45.594);
  await approach('elly-door', 615.652, -46.424, 616.029, -45.034);
  await walk(pt(609, -48.12));
  await look('elly-west', pt(618, -46), 0.299);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [526.4, 564.8, 570.34, 583.52, 592.39, 598.91, 614.02, 618.09];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Bondgenotenlaan · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'BondStation_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  if (!baseline) await overhead(pt(569, -42), 127, 0.26);
});
