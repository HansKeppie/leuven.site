import { expect, it } from 'vitest';
import { directWalk } from '../../../web/src/game/directWalk.ts';

it('recognises walk links with coordinates and an optional heading', () => {
  expect(directWalk('?roam=95,73')).toEqual({ x: 95, z: 73, yaw: 0 });
  expect(directWalk('?roam=-16.135%2C53.757%2C1.2308&light=dusk')).toEqual({ x: -16.135, z: 53.757, yaw: 1.2308 });
  for (const invalid of ['', '?roam=95', '?roam=95,,1', '?roam=95,NaN', '?roam=Infinity,73', '?roam=95,73,2,4'])
    expect(directWalk(invalid)).toBeUndefined();
});
