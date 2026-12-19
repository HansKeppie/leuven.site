import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { U } from '../../../web/src/engine/env.ts';
import { estate } from '../../../web/src/game/estate.ts';
import { reverseLights } from '../../../web/src/game/reverseLights.ts';

it('keeps the white pair under the red strips as the body turns and pitches, then releases it', () => {
  const lamps = reverseLights();
  const cars = [estate(() => 0), estate(() => 0, 3)];
  const [a, b] = [U.uReverseLeft.value, U.uReverseRight.value];
  try {
    expect(a.w).toBe(0);
    for (const car of cars) {
      car.update(14, -2, 0);
      car.root.rotation.y = 1.3;
      car.body.rotation.z = 0.16;
      lamps.update(car);
      expect(a.w).toBe(1);
      expect(car.brakes.visible).toBe(false);
      car.instruments(-0.2, 0.2, true);
      expect(car.brakes.visible).toBe(true);
      const pair = car.body.getObjectByName('Reversing lights')!;
      for (const [i, lens] of pair.children.entries()) {
        const pos = lens.getWorldPosition(new Vector3());
        const source = i === 0 ? new Vector3(a.x, a.y, a.z) : b;
        expect(pos.distanceTo(source)).toBeLessThan(1e-6);
        expect(lens.position.y).toBeLessThan(car.brakes.children[i].position.y - 0.045);
      }
      const beam = U.uReverseDir.value.clone().transformDirection(car.body.matrixWorld.clone().invert());
      expect(beam.x).toBeLessThan(-0.97);
      expect(beam.y).toBeCloseTo(-0.206, 2);
    }
    expect(cars[0].body.getObjectByName('Reversing lights')).toBeUndefined();
    lamps.update();
    expect(a.w).toBe(0);
    expect(cars[1].body.getObjectByName('Reversing lights')).toBeUndefined();
    lamps.update(cars[0]);
  } finally {
    lamps.dispose();
    for (const car of cars) car.dispose();
  }
  expect(a.w).toBe(0);
});
