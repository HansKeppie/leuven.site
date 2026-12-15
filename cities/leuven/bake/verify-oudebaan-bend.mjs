import { boardStreet } from './boardStreet.mjs';
import { streetWalk } from './streetWalk.mjs';

await streetWalk('oudebaan-bend', async ({ page, arrive, walk, look, shot, overhead }) => {
  const ready = () => window.scene.getObjectByName('Oudebaan · 70–78')?.children.length === 7;
  const start = { x: 3981.99, z: 2053.98 },
    end = { x: 3906.5, z: 2094.45 };
  const ride = (a, b, name, small) => boardStreet({ page, arrive, shot }, a, b, name, small, ready);
  await ride(start, end, 'west', false);
  await ride(end, start, 'east', true);
  const pavement = (x) => ({ x: 3950 + x, z: 2075.4 - 0.537 * x });
  await arrive(pavement(-29), pavement(-43), ready);
  await look('corner', pavement(-43), -0.04);
  await walk(pavement(-43));
  await arrive({ x: 3920, z: 2086 }, { x: 3912, z: 2075 }, ready);
  await look('76-78', { x: 3912, z: 2075 }, 0.145);
  await arrive({ x: 3958, z: 2069 }, { x: 3950, z: 2060 }, ready);
  await look('72', { x: 3950, z: 2060 }, 0.185);
  await look('71-73', { x: 3967, z: 2075 }, 0.209);
  await overhead({ x: 3950, z: 2070 }, 106);
});
