import { expect, it } from 'vitest';
import { Vector3 } from 'three';
import { walkCamera } from '../../../web/src/game/walkCamera.ts';

it('keeps the edges of a wide near plane out of the side wall and stops before a thin corner', () => {
  const rig = walkCamera();
  const origin = new Vector3(0, 1.7, 0),
    arm = new Vector3(0, 0.4, 4);
  expect(rig.clearance(origin, arm, 0.14, (p) => p.x > 0.15)).toBe(1);
  const swept = rig.clearance(origin, arm, 0.16, (p) => p.z >= 2 && p.z < 2.17 && p.x > 0.15);
  expect(swept * 4).toBeLessThan(1.86);
  expect(swept * 4).toBeGreaterThan(1.8);
  expect(rig.clearance(origin, arm, 0.12, (p) => p.z > 0.03)).toBe(0);
  expect(origin.toArray()).toEqual([0, 1.7, 0]);
});
it('hides the head before a close-up and keeps it hidden through small camera oscillations', () => {
  const rig = walkCamera();
  expect([2, 1.57, 1.51, 1.58, 1.74, 1.71, 1.81].map((d) => rig.showBody(d))).toEqual([
    true,
    true,
    false,
    false,
    false,
    false,
    true,
  ]);
});
