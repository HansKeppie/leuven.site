import { streetWalk } from './streetWalk.mjs';
import { rideStreet, checkTyres } from './rideStreet.mjs';
import { korbeekRoads } from './roadMesh.ts';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';

await streetWalk('vengerstraat-ride', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const asphalt = korbeekRoads(true);
  for (const [label, pts, mini] of [
    [
      'culvert',
      [
        [4340, 2296],
        [4336, 2309],
        [4332.6, 2320],
        [4329, 2332],
        [4325.7, 2342],
        [4322.94, 2351],
        [4318.7, 2366],
        [4315.8, 2375],
      ],
      true,
    ],
    [
      'boundary',
      [
        [3960, 2133.2],
        [3973, 2138],
        [3985, 2142.4],
        [3997, 2146.8],
        [4009, 2151.2],
        [4021, 2155.6],
        [4033, 2160],
      ],
      false,
    ],
    [
      'descent',
      [
        [4242, 2182.35],
        [4255, 2182.09],
        [4270, 2181.8],
        [4288, 2181.4],
        [4303, 2181.13],
        [4316, 2180.89],
        [4328, 2180.5],
        [4338, 2179.4],
        [4349, 2179.1],
      ],
      true,
    ],
  ]) {
    const points = pts.map(([x, z]) => ({ x, z }));
    const samples = await rideStreet({ page, arrive, shot }, points, label, undefined, oudebaanSurface, mini);
    checkTyres(asphalt, samples);
  }
});
