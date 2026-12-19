import { MathUtils, Vector3 } from 'three';
import type { WalkGrid } from '../../../shared/game.ts';
import { U } from '../engine/env.ts';
import { axleOffset } from './livingVehicles.ts';
import type { estate } from './estate.ts';

type Car = Pick<ReturnType<typeof estate>, 'body' | 'root' | 'slot' | 'brakes'>;
type Traffic = Iterable<{ vehicle?: Car }>;

// Only trace two pairs, sharing the budget between both directions. Keep
// the two sight lines separate at a corner or a narrow doorway.
export function wetHeadlights() {
  const lens = new Vector3();
  const point = { x: 0, z: 0 };
  function pair(car: Car, eye: Vector3, nav: Pick<WalkGrid, 'wallClear'>, intensity: number, reverse = false) {
    const { body, slot, root } = car;
    const courier = body.geometry.name === 'Vaart Koerier';
    const nose = courier ? 2.446 : axleOffset(slot === 3 ? 'van' : 'car', slot) + 0.76;
    const c = Math.cos(root.rotation.y),
      s = Math.sin(root.rotation.y);
    const rear = (eye.x - root.position.x) * c - (eye.z - root.position.z) * s < 0;
    // Behind the reversing car, spend the second pair on the white
    // inserts. Each sight line must clear the wall independently.
    const extra = rear && reverse;
    for (let side = 0; side < (extra ? 4 : 2); side++) {
      const white = side >= 2;
      if (white) lens.copy(side === 2 ? U.uReverseLeft.value : U.uReverseRight.value);
      else if (rear) car.brakes.children[side].getWorldPosition(lens);
      else {
        lens.set(nose, 0.66, (side ? 1 : -1) * (courier ? 0.6 : 0.578));
        body.localToWorld(lens);
      }
      const dx = eye.x - lens.x,
        dz = eye.z - lens.z;
      const length = Math.hypot(dx, dz);
      if (length < 0.7) continue;
      const facing = ((rear ? -1 : 1) * (dx * c - dz * s)) / length;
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
      // A negative gain selects red in the paving shader. Use the actual
      // rear lamp centres even while the brighter brake meshes are hidden.
      const strength = white ? gain * 0.86 : rear ? -gain * (car.brakes.visible ? 1.18 : 0.23) : gain;
      U.uWetLamps.value[i].set(lens.x, lens.y, lens.z, strength);
      U.uWetLines.value[i].set(dx / length, dz / length, length, white ? 1 : 0);
    }
    return extra;
  }
  return (actors: Traffic, eye: Vector3, nav: Pick<WalkGrid, 'wallClear'>, driven?: Car) => {
    U.uWetLampCount.value = 0;
    const intensity = U.uLamps.value * MathUtils.smoothstep(U.uShower.value, 0.025, 0.78);
    if (intensity < 0.006) return;
    let first: Car | undefined,
      second: Car | undefined,
      near = Infinity,
      next = Infinity;
    function consider(vehicle?: Car) {
      if (!vehicle?.root.visible) return;
      const { position, rotation } = vehicle.root;
      const x = eye.x - position.x,
        z = eye.z - position.z;
      const distance = x * x + z * z;
      if (
        distance >= next ||
        distance > 31 * 31 ||
        Math.abs(x * Math.cos(rotation.y) - z * Math.sin(rotation.y)) < 2.1
      )
        return;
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
    if (driven) consider(driven);
    for (const { vehicle } of actors) if (vehicle && vehicle !== driven) consider(vehicle);
    if (first && pair(first, eye, nav, intensity, first === driven && U.uReverseLeft.value.w > 0)) return;
    if (second) pair(second, eye, nav, intensity);
  };
}
