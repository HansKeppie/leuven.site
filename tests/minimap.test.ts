import { expect, it } from 'vitest';
import { marker } from '../web/src/game/minimap.ts';
it('pins a distant landmark to the rim and keeps the bearing and range', () => {
  expect(marker({x:10,z:10},{x:70,z:90})).toEqual({x:33,z:44,distance:100});
  expect(marker({x:-2,z:5},{x:-2,z:5})).toEqual({x:0,z:0,distance:0});
});
