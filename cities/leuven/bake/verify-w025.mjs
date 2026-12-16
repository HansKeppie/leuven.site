import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('bond-025', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(837.2, -113.67),
    pt(846, -120),
    baseline ? undefined : () => window.scene?.getObjectByName('BondEnd_Frame')?.visible,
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
  await look('west', pt(846, -120), 0.284);
  await stop('peeters', 847.117, -116.407, 846.469, -120.469);
  await approach('peeters-door', 845.544, -118.721, 845.162, -120.11);
  await stop('stone', 859.319, -119.717, 858.281, -123.594);
  await look('peeters-east', pt(846, -121), 0.302);
  // Return to the pavement before passing the bus stop at 157.
  await walk(pt(860.803, -120.233));
  await walk(pt(865.108, -121.603));
  await stop('flats', 869.269, -122.251, 868.219, -126.188);
  await look('salon-west', pt(875, -128), 0.341);
  await stop('salon', 876.632, -123.921, 874.969, -128.0);
  await approach('salon-door', 877.336, -127.139, 876.967, -128.53);
  await stop('fintro', 882.422, -125.718, 881.375, -129.656);
  await look('salon-east', pt(875, -128), 0.283);
  await look('pharmacy-west', pt(887, -131), 0.254);
  await stop('pharmacy', 888.589, -127.316, 887.375, -131.25);
  await approach('pharmacy-door', 887.855, -129.888, 887.486, -131.279);
  await stop('hobo', 894.218, -128.838, 893.188, -132.781);
  await look('pharmacy-east', pt(887, -131), 0.265);
  await look('arch-west', pt(899, -134), 0.337);
  await stop('arch', 900.071, -130.388, 898.625, -134.219);
  await approach('arch-door', 899.559, -132.978, 899.187, -134.369);
  await look('info-west', pt(908, -137), 0.287);
  await stop('info', 909.996, -132.994, 908.188, -136.75);
  await approach('info-door', 911.084, -136.024, 910.717, -137.417);
  if (!baseline) {
    await walk(pt(904.095, -133.774));
    await walk(pt(902.695, -139.087));
    await look('info-inside', pt(901.079, -145.217), 0.086);
    await look('info-return', pt(904.648, -131.68), 0.15);
    await walk(pt(904.252, -133.182));
    await walk(pt(909.996, -132.994));
  }
  await look('arch-east', pt(899, -134), 0.328);
  await stop('depot', 918.559, -135.284, 917.5, -139.219);
  await look('info-east', pt(908, -137), 0.308);
  await look('repair-west', pt(928, -142), 0.254);
  await stop('corfou', 923.362, -136.501, 922.312, -140.438);
  assert.equal(await page.evaluate(() => window.scene.getObjectByName('Bondgenotenlaan 173 · Corfou')?.visible), true);
  await stop('repair', 928.874, -138.084, 927.531, -141.812);
  if (!baseline) await look('repair-sign', pt(927.531, -141.812), 0.396);
  await approach('repair-door', 929.13, -140.723, 928.784, -142.121);
  await walk(pt(936, -139.39));
  await look('repair-east', pt(928, -142), 0.267);
  await arrive(
    pt(844, -108.691),
    pt(854, -107),
    baseline ? undefined : () => window.scene?.getObjectByName('BondEnd_Frame')?.visible,
    process.env.SMALL === '1',
  );
  await look('merit-west', pt(854, -107), 0.303);
  await stop('merit', 852.244, -110.691, 853.625, -106.781);
  await approach('merit-door', 853.282, -108.18, 853.625, -106.781);
  await walk(pt(863, -113.085));
  await look('merit-east', pt(854, -107), 0.387);
  await walk(pt(880, -117.233));
  await look('delen-west', pt(893, -117), 0.298);
  await stop('delen', 891.088, -120.592, 893.062, -116.875);
  if (!baseline) await look('delen-sign', pt(889.017, -115.896), 0.449);
  await approach('delen-door', 888.678, -117.295, 889.017, -115.896);
  if (!baseline) {
    await walk(pt(888.585, -117.678));
    await walk(pt(890.494, -109.796));
    await look('delen-inside', pt(891.37, -106.176), 0.086);
    await look('delen-return', pt(888.076, -119.783), 0.15);
    await walk(pt(888.441, -118.274));
    await walk(pt(891.088, -120.592));
  }
  await walk(pt(905, -123.988));
  await look('delen-east', pt(893, -117), 0.296);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [846.48, 851.26, 874.99, 887.41, 898.62, 909.2, 927.58, 893.27];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Bondgenotenlaan · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'BondEnd_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  if (!baseline) await overhead(pt(885, -123), 130, 0.26);
});
