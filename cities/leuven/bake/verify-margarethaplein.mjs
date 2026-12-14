import { streetWalk } from './streetWalk.mjs';
import { margarethaPoint as p, freedomTree } from '../../../shared/margarethaplein.ts';

await streetWalk('margarethaplein', async ({ arrive, walk, look, overhead }) => {
  const ready = () =>
    window.scene.getObjectByName('Margarethaplein')?.getObjectByName('Windscherm') &&
    window.scene.getObjectsByProperty('name', 'Margarethaplein · bench').length === 10;
  await arrive(p(-23, 2.1), p(0, 2.1), ready);
  await look('tree', freedomTree, 0.19);
  await look('stop', p(-7, 1), 0.064);
  await walk(p(-12, 2.1));
  await look('shelter', p(-4, 1), 0.095);
  await walk(p(0, 2.1));
  await walk(p(0, -3.3));
  await look('through', p(0, 18), 0.29);
  await walk(p(0, 2.1));
  await walk(p(12, 2.1));
  await look('seats', p(-2, 0), 0.04);
  await walk(p(20, 3.2));
  await walk(p(32, 5.3));
  await walk(p(44, 8.35));
  await look('choir', p(45, 28), 0.49);
  await walk(p(54, 11));
  await look('back', p(32, 19), 0.16);
  await arrive(p(45, 16.98), p(37, 16.98), ready, true);
  await look('beside', p(23, 16.98), 0.16);
  await walk(p(37, 16.98));
  await walk(p(32, 15.92));
  await walk(p(26, 15.8));
  await walk(p(0, 15.8));
  await look('church', p(-5.3, 20.56), 0.04);
  await look('platform', p(0, 0), 0.04);
  await walk(p(-18, 15.8));
  await walk(p(-26, 16.8));
  await look('return', p(28, 16.1), 0.17);
  await overhead(p(8, 7.5), 88, 0.623);
});
