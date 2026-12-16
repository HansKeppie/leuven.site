import { streetWalk } from './streetWalk.mjs';

await streetWalk('hertogensite', async ({ page, arrive, walk, look, overhead }) => {
  const small = process.env.SMALL === '1',
    baseline = process.env.BASELINE === '1';
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const w = { x: -420, z: -87 },
    e = { x: -402, z: -84 };
  await arrive(w, e, undefined, small);
  await look('west', e, -0.079);
  await overhead({ x: -411, z: -85.9 }, 52, -0.16);
  await arrive(e, w, undefined, small);
  await look('east', w, -0.087);
  if (baseline) return;
  await walk(w);
  await walk({ x: -419, z: -89.74 });
  await walk({ x: -411.65, z: -89.08 });
  await look('pavement', { x: -406, z: -89.25 }, -0.35);
  await walk({ x: -410, z: -91.8 });
  await look('forecourt', { x: -414, z: -86 }, -0.19);
  await walk({ x: -405.3, z: -89.725 });
  await walk({ x: -403, z: -81.02 });
  await walk({ x: -410.62, z: -79.65 });
  await look('parapet', { x: -416.8, z: -81.48 }, -0.174);
  await walk({ x: -417.99, z: -83.14 });
  await walk({ x: -420.11, z: -83.63 });
});
