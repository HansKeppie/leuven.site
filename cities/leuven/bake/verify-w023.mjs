import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('bond-023', async ({ page, arrive, walk, look, position, overhead }) => {
  await page.setViewportSize({ width: 1152, height: 720 });
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  await page.clock.setFixedTime(new Date('2026-07-14T11:00:00Z'));
  const baseline = process.env.BASELINE === '1';
  const pt = (x, z) => ({ x, z });
  await arrive(
    pt(586.2,-41.43),
    pt(595,-39),
    baseline ? undefined : () => window.scene?.getObjectByName('BondSquare_Frame')?.visible,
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
  await look('west', pt(595,-39), 0.284);
  await stop('base', 593.82, -43.419, 594.906, -39.406);
  await approach('base-door',594.53,-40.796,594.906,-39.406);
  await stop('shutter', 603.115, -45.199, 604.0, -41.844);
  await look('base-east',pt(595,-39),0.339);
  await stop('green', 610.187, -47.141, 611.094, -43.719);
  await walk(pt(618,-49.76));
  await look('jewels-west',pt(625,-47),0.367);
  await stop('jewels', 622.96, -50.99, 624.625, -47.344);
  await approach('jewels-door',623.647,-48.575,624.016,-47.183);
  await look('phones-west',pt(631,-49),0.287);
  await stop('phones', 630.307, -52.914, 630.562, -48.906);
  await approach('phones-door',630.953,-50.496,631.317,-49.103);
  await look('jewels-east',pt(625,-47),0.29);
  await look('mc-west',pt(641,-51),0.284);
  await stop('private', 634.634, -53.918, 635.625, -50.25);
  await look('phones-east',pt(631,-49),0.32);
  await stop('arches', 638.416, -54.927, 639.375, -51.25);
  await stop('corner', 644.817, -54.31, 642.031, -50.688);
  await approach('corner-door',642.909,-51.829,642.031,-50.688);
  await look('terrace',pt(644,-42),0.128);
  await stop('side', 650.164, -43.609, 645.281, -42.281);
  await walk(pt(649,-40));
  await look('mc-east',pt(642,-51),0.358);
  await arrive(pt(635,-72),pt(643,-69), baseline ? undefined : () => window.scene?.getObjectByName('BondSquare_Frame')?.visible, process.env.SMALL==='1');
  await look('bank-west',pt(648,-69),0.326);
  await stop('return', 637.516, -70.571, 640.844, -73.438);
  await stop('beo', 648.237, -64.925, 646.719, -68.625);
  await approach('beo-door',647.715,-67.4,647.344,-68.792);
  await look('atm-west',pt(652,-70),0.333);
  await stop('atm', 653.367, -66.562, 652.438, -70.125);
  await stop('bow', 661.05, -68.383, 660.062, -72.125);
  await look('beo-east',pt(647,-69),0.366);
  await stop('gothic', 670.031, -70.826, 669.062, -74.5);
  await look('db-west',pt(679,-77),0.23);
  await stop('deutsche', 679.765, -73.241, 678.75, -77.062);
  await approach('deutsche-door',678.597,-75.531,678.227,-76.923);
  await walk(pt(684.8,-74.175));
  await look('bank-east',pt(678,-77),0.28);
  await arrive(pt(681.5,-53),pt(686,-61), baseline ? undefined : () => window.scene?.getObjectByName('BondSquare_Frame')?.visible, process.env.SMALL==='1');
  await look('park',pt(686,-62),0.317);
  await stop('square', 682.447, -55.87, 686.625, -56.938);
  await stop('chamfer', 682.807, -65.608, 685.656, -63.094);
  await look('market-west',pt(689,-64),0.27);
  await stop('pharmacy', 686.689, -67.678, 688.781, -64.281);
  await stop('century', 694.879, -69.77, 695.844, -66.094);
  await approach('pharmacy-door',692.197,-66.626,692.562,-65.233);
  await look('market-east',pt(689,-64),0.288);
  await stop('stone', 701.996, -71.619, 702.938, -67.938);
  await look('vapor-west',pt(709,-69),0.296);
  await stop('vapor', 709.012, -73.278, 708.75, -69.438);
  await approach('vapor-door',710.41,-71.358,710.773,-69.964);
  await walk(pt(715,-75));
  await look('vapor-east',pt(709,-69),0.384);
  if (!baseline) {
    const [old, sections] = await page.evaluate(() => {
      const root = window.scene.getObjectByName('Leuven winkelstraten');
      const positions = [595.03,624.63,630.59,637.07,649.62,678.76,688.75,708.72];
      return [
        window.scene.children
          .filter((c) => c.name.startsWith('Bondgenotenlaan · ') && positions.includes(c.position.x))
          .map((c) => c.name),
        ['Brick', 'Frame', 'Counter', 'Glas'].map((part) =>
          root.children.filter((c) => c.name === 'BondSquare_' + part && c.visible).reduce((n, c) => n + c.count, 0),
        ),
      ];
    });
    assert.deepEqual(old, []);
    assert.deepEqual(sections, [1, 1, 1, 1]);
  }
  if (!baseline) await overhead(pt(650,-61), 151, 0.26);
});
