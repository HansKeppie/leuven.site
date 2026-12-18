import { MathUtils, Vector3 } from 'three';
import type { WalkGrid } from '../../../shared/game.ts';
import { U } from '../engine/env.ts';
import { axleOffset } from './livingVehicles.ts';
import type { estate } from './estate.ts';

type Car = Pick<ReturnType<typeof estate>, 'body' | 'root' | 'slot'>;
type Traffic = Iterable<{ vehicle?: Car }>;

// Only trace the lamps of the two closest oncoming vehicles. Keep
// the two sight lines separate at a corner or a narrow doorway.
export function wetHeadlights() {
  const lens = new Vector3();
  const point = { x: 0, z: 0 };
  function pair(car: Car, eye: Vector3, nav: Pick<WalkGrid, 'wallClear'>, intensity: number) {
    const { body, slot, root } = car;
    const courier = body.geometry.name === 'Vaart Koerier';
    const nose = courier ? 2.446 : axleOffset(slot === 3 ? 'van' : 'car', slot) + 0.76;
    for (const side of [-1, 1]) {
      lens.set(nose, 0.66, side * (courier ? 0.6 : 0.578));
      body.localToWorld(lens);
      const dx = eye.x - lens.x,
        dz = eye.z - lens.z;
      const length = Math.hypot(dx, dz);
      if (length < 0.7) continue;
      const facing = (dx * Math.cos(root.rotation.y) - dz * Math.sin(root.rotation.y)) / length;
      const gain = intensity * MathUtils.smoothstep(facing, 0.23, 0.87) * (1 - MathUtils.smoothstep(length, 17, 28));
      if (gain < 0.006) continue;
      const steps = Math.ceil(length / 0.24);
      let clear = true;
      for (let j = 1; j < steps; j++) {
        point.x = lens.x + (dx * j) / steps;
        point.z = lens.z + (dz * j) / steps;
        if (!nav.wallClear(point)) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;
      const i = U.uWetLampCount.value++;
      U.uWetLamps.value[i].set(lens.x, lens.y, lens.z, gain);
      U.uWetLines.value[i].set(dx / length, dz / length, length);
    }
  }
  return (actors: Traffic, eye: Vector3, nav: Pick<WalkGrid, 'wallClear'>) => {
    U.uWetLampCount.value = 0;
    const intensity = U.uLamps.value * MathUtils.smoothstep(U.uShower.value, 0.025, 0.78);
    if (intensity < 0.006) return;
    let first: Car | undefined,
      second: Car | undefined,
      near = Infinity,
      next = Infinity;
    for (const { vehicle } of actors) {
      if (!vehicle?.root.visible) continue;
      const { position, rotation } = vehicle.root;
      const x = eye.x - position.x,
        z = eye.z - position.z;
      const distance = x * x + z * z;
      if (distance >= next || distance > 31 * 31 || x * Math.cos(rotation.y) - z * Math.sin(rotation.y) < 2.1) continue;
      if (distance < near) {
        second = first;
        next = near;
        first = vehicle;
        near = distance;
      } else {
        second = vehicle;
        next = distance;
      }
    }
    if (first) pair(first, eye, nav, intensity);
    if (second) pair(second, eye, nav, intensity);
  };
}
