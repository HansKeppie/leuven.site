import assert from 'node:assert/strict';
import { streetWalk } from './streetWalk.mjs';
await streetWalk('bierbeekstraat', async ({ page, arrive, walk, shot, look, overhead }) => {
  const ready = () => window.scene.getObjectByName('Bierbeekstraat · crossings')?.children.length === 13;
  async function follow(line) {
    for (let i = 0; i < line.length; i += 2) await walk({ x: 4360 + line[i], z: 1900 + line[i + 1] });
  }
  await arrive({ x: 4350, z: 2006 }, { x: 4366, z: 2004 }, ready);
  await shot('oudebaan');
  await follow([-8, 102.1, -3, 100.45, -0.58, 98.33, 1.95, 94.82, 2.7, 91.1]);
  await look('west-kerb', { x: 4364, z: 1946 }, -0.13);
  await follow([10.25, 90.4, 10.05, 98, 9.7, 107.8]);
  await look('return', { x: 4359.7, z: 2012.7 }, 0.12);
  await follow([1.51, 108.7, 1.45, 113.8, 1.88, 117.44]);
  await look('south', { x: 4363, z: 1990 });
  await arrive({ x: 4366.1, z: 2004.3 }, { x: 4350, z: 2006.5 }, ready, true);
  await follow([1, 108.3, -4.5, 109.7, -14, 110.95]);
  await look('back', { x: 4366, z: 2004 });
  await arrive({ x: 4367.68, z: 1944.04 }, { x: 4366, z: 1925 }, ready);
  await shot('north');
  await follow([4.2, 41, 3, 33.36, 2.88, 31.25, 0.61, 29.47, -9, 25.9, -16.3, 23.58]);
  await look('lights', { x: 4387, z: 1927 }, 0.034);
  const lights = await page.evaluate(() => {
    const group = window.scene.getObjectByName('Bierbeekstraat · crossings');
    return ['main', 'side', 'walk'].map((type) =>
      ['green', 'amber', 'red'].filter((col) => {
        const light = group.getObjectByName(type + ' ' + col);
        return light && Math.max(...light.material.color.toArray()) > 0.8;
      }),
    );
  });
  assert.deepEqual(
    lights.map((l) => l.length),
    [1, 1, 1],
  );
  assert.ok(lights.filter((l) => l[0] !== 'red').length <= 1);
  console.log('Tiensesteenweg, side roads, pedestrians', lights);
  await follow([-10.65, 10.92, -7.42, 11.46, -3, 13.43, 10.84, 18.55, 27.7, 24.33, 22.53, 37.4]);
  await look('east', { x: 4353, z: 1914 });
  // Follow the kerb around the pole at (19.8, 36.4) after leaving the zebra.
  await follow([20.48, 35.72, 18.9, 35.62, 17, 35.65, 14.22, 36.64, 12.36, 38.57, 11.63, 46.6]);
  await look('southbound', { x: 4366, z: 1987 });
  await overhead({ x: 4366, z: 1924 }, 98);
});
