import { streetWalk } from './streetWalk.mjs';
import { route, northReady } from './philipsRoute.mjs';
import { rideStreet } from './rideStreet.mjs';
import { philipsAsphalt, checkTyres } from './philipsAsphalt.mjs';
import { oudebaanSurface } from '../../../shared/oudebaan.ts';

await streetWalk('philips-ride', async ({ page, arrive, shot }) => {
  await page.addInitScript(() => localStorage.setItem('leuven.multiplayer', 'off'));
  const points = [
    route.length,
    803,
    770,
    728,
    680,
    626,
    604,
    594,
    586,
    573,
    567,
    560,
    550,
    546,
    539,
    534,
    528,
    522,
    516,
    503,
    486,
    471,
    458,
    439,
    423,
    401,
    380,
    373,
    365,
    333,
    319,
    308,
    271,
    211,
    172,
    111,
    72,
    48,
    36,
    19,
    10,
    0,
  ].map((d) => route.at(d, 1.43, -1));
  const samples = await rideStreet({ page, arrive, shot }, points, 'cycling', northReady, oudebaanSurface, true);
  await shot('finish');
  checkTyres(philipsAsphalt(), samples);
});
