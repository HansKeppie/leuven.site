import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('diest-014', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(782.95, -220.695),
    pt(791.6875, -228.125),
    baseline
      ? () => window.scene?.getObjectByName('DiestCinema_Frame')?.visible
      : () => window.scene?.getObjectByName('DiestPiano_Frame')?.visible,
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
  await look('west', pt(791.6875, -228.125), 0.173);
  await stop('nails', 793.335, -222.668, 791.688, -228.125);
  await approach('nails-door', 792.115, -226.858, 791.729, -228.137);
  await look('eastward', pt(803.8, -231), 0.163);
  await stop('salon', 799.547, -226.101, 798.344, -230.125);
  await approach('salon-door', 796.79, -228.266, 796.407, -229.546);
  await look('westward', pt(791.7, -228), 0.163);
  await stop('cross', 803.268, -226.883, 803.102, -231.18);
  await stop('davidts', 808.986, -228.166, 805.164, -231.898);
  await approach('davidts-door', 806.12, -230.965, 805.164, -231.898);
  await look('tymple', pt(804, -236), 0.163);
  await walk(pt(811, -233.6));
  await look('corner', pt(804.6, -231.5), 0.163);
  await stop('staff', 807.903, -240.445, 802.844, -237.219);
  await look('tables', pt(824, -238), 0.163);
  await stop('side', 812.273, -239.243, 817.5, -242.188);
  await walk(pt(816.8, -233.38));
  await look('return', pt(803.5, -232.75), 0.163);
  await stop('nina', 826.297, -233.456, 824.906, -238.984);
  await approach('nina-door', 824.62, -237.534, 824.294, -238.83);
  await look('rust', pt(839, -242.3), 0.163);
  await stop('fashion', 833.487, -235.88, 832.25, -240.828);
  await approach('fashion-door', 831.322, -239.219, 830.998, -240.515);
  await look('yellow', pt(824, -238.8), 0.163);
  await stop('vigor', 841.024, -237.162, 839.625, -242.688);
  await approach('vigor-door', 838.583, -241.046, 838.255, -242.341);
  await look('canopy', pt(848, -244.7), 0.163);
  await stop('piano', 847.792, -239.84, 846.562, -244.469);
  await approach('piano-door', 845.772, -242.877, 845.429, -244.168);
  await stop('gym', 855.211, -240.74, 853.875, -246.281);
  await approach('gym-door', 854.269, -245.002, 853.956, -246.3);
  await look('basket', pt(846.57, -244.46), 0.163);
  await stop('vites', 868.886, -243.575, 867.281, -249.688);
  await approach('vites-door', 862.071, -246.939, 861.732, -248.231);
  await look('balconies', pt(849, -245), 0.362);
  await walk(pt(879.3, -246.72));
  await look('garage', pt(874.2, -251.5), 0.163);
  await look('fromwest', pt(886.9, -243), 0.163);
  await walk(pt(893.31, -252.1));
  await look('east', pt(874.7, -239.27), 0.163);
  await stop('patisserie', 883.498, -249.761, 886.812, -243.0);
  await approach('patisserie-door', 886.429, -239.944, 887.017, -238.744);
  await stop('lawyer', 878.154, -247.431, 880.031, -240.469);
  await approach('lawyer-door', 879.543, -241.721, 879.891, -240.431);
  await look('arches', pt(886.7, -243), 0.53);
  await stop('market', 870.801, -244.555, 872.094, -238.562);
  await approach('market-door', 872.06, -239.922, 872.342, -238.616);
  await look('grey', pt(865, -236.8), 0.163);
  await stop('betting', 863.17, -242.56, 865.062, -236.75);
  await approach('betting-door', 865.044, -238.149, 865.458, -236.879);
  await look('ring', pt(872, -238.3), 0.163);
  await walk(pt(855, -242));
  await look('line', pt(871, -238.5), 0.163);
  await look('orange', pt(869, -250), 0.163);
  await walk(pt(842.1, -238.71));
  await look('back', pt(831, -240), 0.163);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [791.7, 803.84, 830.31, 838.99, 846.57, 865.03, 865.88, 886.85];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Diestsestraat · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'DiestPiano_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  await overhead(pt(841, -238), 143, 0.294);
});
