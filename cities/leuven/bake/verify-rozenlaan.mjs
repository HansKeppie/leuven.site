import { streetWalk } from './streetWalk.mjs';
await streetWalk('rozenlaan', async ({ arrive, walk, look, overhead }) => {
  const ready = () => window.scene.getObjectByName('Rozenlaan · Oudebaan')?.children.length === 3;
  const p = (x, z) => ({ x: 4090 + x, z: 2025 + z });
  async function follow(line) {
    for (let i = 0; i < line.length; i += 2) await walk(p(line[i], line[i + 1]));
  }
  await arrive(p(0.99, 1.89), p(-1, -30), ready);
  await look('mouth', p(-1, -30), 0.038);
  await walk(p(-10, 6));
  await look('west-house', p(-14, -8), 0.19);
  await walk(p(-7, 6.17));
  await look('plate', p(-3.69, 6.55), 0.26);
  await walk(p(11, 5.2));
  await look('east-house', p(18.9, -11.4), 0.15);
  await walk(p(11.25, -3));
  await look('west', p(-20, 2.1), 0.01);
  await follow([8.48, -3.18, 7.37, -3.66, 6.04, -4.73, 5.51, -5.91, 5.08, -8.86, 4.04, -23]);
  await look('south', p(0.3, 5), 0.05);
  await walk(p(-4.03, -23));
  await look('side', p(-9.2, -14), 0.12);
  await follow([-2.92, -6.76, -3.13, -4.96, -3.93, -3.55, -5.27, -2.36, -7.37, -1.81, -15, -1.37]);
  await look('east', p(18, 1), 0.046);
  await arrive(p(-17, 3.01), p(4, 1.9), ready, true);
  await follow([-8, 2.52, -2, 2.28, 0.97, 1.92, 0.17, -11, -0.04, -21]);
  await look('back', p(3, 3), 0.028);
  await overhead(p(0, -3), 91);
});
