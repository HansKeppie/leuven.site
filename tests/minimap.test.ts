import { expect, it } from 'vitest';
import { edgeRange, marker, MINIMAP_RADIUS } from '../web/src/game/minimap.ts';
it('pins a distant landmark to the rim and keeps the bearing and range', () => {
  expect(marker({x:10,z:10},{x:70,z:90})).toEqual({x:33,z:44,distance:100});
  expect(marker({x:-2,z:5},{x:-2,z:5})).toEqual({x:0,z:0,distance:0});
});

it('shows only perimeter segments within the circular map, even at a corner', () => {
  const edges = [[-130.5, -81], [180.25, -81], [180.25, 115], [-130.5, 115], [-130.5, -81]] as const;
  expect(edgeRange({ x: 0, z: 0 }, undefined)).toBeUndefined();
  expect(edgeRange({ x: 0, z: -81 + MINIMAP_RADIUS }, edges)).toBeUndefined();
  expect(edgeRange({ x: 0, z: -81 + MINIMAP_RADIUS - 1 }, edges)).toBe(MINIMAP_RADIUS - 1);
  expect(edgeRange({ x: 180, z: 0 }, edges)).toBe(0);
  expect(edgeRange({ x: -116.5, z: 0 }, edges)).toBe(14);
  expect(edgeRange({ x: -116.5, z: 107 }, edges)).toBe(8);
  expect(edgeRange({ x: 180.25 + 40, z: 115 + 30 }, edges)).toBe(50);
  expect(edgeRange({ x: 180.25 + 50, z: 115 + 50 }, edges)).toBeUndefined();
});
