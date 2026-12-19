import { expect, it } from 'vitest';
import { Vector3 } from 'three';
import { cabinUniforms, coverCabin } from '../../../web/src/engine/cabinRain.ts';
import { estate } from '../../../web/src/game/estate.ts';

it.each([-1, 0, 1, 2, 3])('follows the sprung floor as vehicle %d brakes and leans on a hill', (slot) => {
  const car = estate((x, z) => 0.08 * x - 0.05 * z, slot);
  const { cabinBounds, cabinFromWorld } = cabinUniforms;
  try {
    for (const angle of [0, 0.45, 1.8]) {
      car.root.position.set(-1203.294, 49, -367.584);
      car.root.rotation.y = angle;
      car.body.position.y = 0.032;
      car.body.rotation.set(0.11, 0, -0.09);
      coverCabin(car);
      const floor = new Vector3(0.38, slot === 3 ? 0.423 : 0.211, 0.47);
      const local = car.body.localToWorld(floor.clone()).applyMatrix4(cabinFromWorld.value);
      expect(local.distanceTo(floor)).toBeLessThan(1e-8);
      const box = cabinBounds.value;
      expect(box.x).toBeLessThan(local.x);
      expect(box.y).toBeGreaterThan(local.x);
      expect(box.z).toBeGreaterThan(local.z);
      expect(box.z).toBeLessThan(0.95);
      expect(box.w).toBeCloseTo(slot === 3 ? 2.04 : 1.67);
    }
  } finally {
    car.dispose();
    coverCabin();
  }
  expect(cabinBounds.value.w).toBe(0);
});
