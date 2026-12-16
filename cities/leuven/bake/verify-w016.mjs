import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('diest-016', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(890.1, -251.4),
    pt(898, -261),
    baseline
      ? () => window.scene?.getObjectByName('DiestPiano_Frame')?.visible
      : () => window.scene?.getObjectByName('DiestVintage_Frame')?.visible,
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
  await look('west', pt(898, -261), 0.173);
  await walk(pt(895.8, -254.07));
  await look('curve', pt(901, -263), 0.27);
  await stop('vintage', 900.187, -255.96, 897.969, -261.211);
  await approach('vintage-door', 900.163, -260.687, 899.643, -261.918);
  await look('stripe', pt(904, -264), 0.163);
  await stop('office', 906.295, -260.09, 903.281, -264.242);
  await approach('office-door', 902.167, -261.783, 901.382, -262.864);
  await look('westward', pt(898, -261), 0.163);
  await look('food', pt(907.52, -267.3), 0.163);
  await stop('snack', 910.417, -263.422, 907.531, -267.344);
  await approach('snack-door', 907.394, -265.585, 906.602, -266.661);
  await look('balconies', pt(903, -264), 0.582);
  await walk(pt(915.31, -264.4));
  await look('east', pt(905.77, -266.11), 0.217);
  await walk(pt(920.13, -268.33));
  await look('line', pt(904, -265), 0.163);
  await walk(pt(907, -259.57));
  await look('flowers', pt(900.37, -262.34), 0.31);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [897.9, 907.44];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Diestsestraat · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'DiestVintage_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  if (!baseline) await overhead(pt(902, -263), 57, 0.556);
});
