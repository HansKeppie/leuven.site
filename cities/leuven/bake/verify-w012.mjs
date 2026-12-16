import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('diest-012', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(652.1, -180.84),
    pt(661.53, -189),
    baseline
      ? () => window.scene?.getObjectByName('DiestCoffee_Frame')?.visible
      : () => window.scene?.getObjectByName('DiestSpar_Frame')?.visible,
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
  await look('west', pt(661.53, -189), 0.173);
  await stop('spar', 663.109, -183.794, 661.531, -189.0);
  await approach('spar-door', 663.109, -188.104, 662.728, -189.363);
  await look('north', pt(678, -194), 0.163);
  await stop('works', 671.463, -186.835, 670.062, -191.562);
  await stop('deals', 680.408, -189.151, 678.688, -194.312);
  await approach('deals-door', 678.28, -192.79, 677.864, -194.038);
  await look('balconies', pt(687, -197), 0.44);
  await stop('food', 688.653, -192.296, 687.281, -197.031);
  await stop('home', 699.435, -194.864, 697.938, -200.094);
  await approach('home-door', 695.948, -198.156, 695.586, -199.42);
  await look('hardware', pt(708, -203), 0.163);
  await stop('win', 710.085, -198.501, 708.656, -203.219);
  await approach('win-door', 710.125, -202.289, 709.744, -203.548);
  await look('canopy', pt(698, -200), 0.163);
  await stop('granda', 718.098, -200.384, 716.531, -205.594);
  await look('gable', pt(708, -203), 0.383);
  await stop('east', 725.327, -203.091, 723.906, -207.812);
  await walk(pt(730, -205.36));
  await look('crossing', pt(716.5, -205.59), 0.163);
  await stop('istanbul', 719.382, -203.66, 720.906, -198.438);
  await approach('istanbul-door', 718.994, -199.249, 719.363, -197.987);
  await look('south', pt(710, -195), 0.163);
  await stop('coffee', 708.712, -199.964, 710.156, -195.25);
  await approach('coffee-door', 711.128, -196.923, 711.513, -195.666);
  await walk(pt(703.54, -197.67));
  await look('lepel', pt(705.5, -193.9), 0.129);
  await walk(pt(705.5, -193.9));
  await walk(pt(721.77, -163.23));
  await look('lane', pt(705.5, -193.9), 0.073);
  await walk(pt(705.5, -193.9));
  await walk(pt(703.54, -197.67));
  await look('corner', pt(710.15, -195.27), 0.163);
  await stop('strick', 700.042, -197.335, 701.5, -192.625);
  await approach('strick-door', 699.346, -193.335, 699.735, -192.079);
  await stop('tailor', 694.859, -195.752, 696.281, -191.031);
  await look('flag', pt(683.7, -187.2), 0.163);
  await stop('chamas', 689.97, -194.288, 691.375, -189.562);
  await stop('vaude', 681.537, -192.265, 683.125, -187.062);
  await approach('vaude-door', 687.45, -189.758, 687.834, -188.5);
  await look('doorway', pt(692, -190), 0.163);
  await stop('arcade', 673.905, -189.403, 675.344, -184.688);
  await look('outdoors', pt(684, -187), 0.163);
  await stop('shoes', 670.118, -188.245, 671.562, -183.531);
  await stop('verbist', 662.914, -186.579, 664.5, -181.375);
  await look('ramp', pt(657, -179), 0.163);
  await stop('dandy', 655.572, -183.813, 657.0, -179.094);
  await approach('dandy-door', 655.432, -179.993, 655.813, -178.735);
  await look('join', pt(652.6, -177.8), 0.163);
  await walk(pt(648.1, -180.8));
  await look('back', pt(657, -179), 0.163);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [657.03, 661.1, 678.16, 683.71, 701.52, 708.64, 710.15, 717.9];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Diestsestraat · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'DiestSpar_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  await overhead(pt(690, -193), 101, 0.294);
});
