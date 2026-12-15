import { carPose, seated } from './carPose.ts';
import { vanPose } from './vanPose.ts';
import { estate } from './estate.ts';
import { pedestrian } from './pedestrian.ts';

// Only the local road population owns these cars. A claim removes the
// traveller from the route without retiring either of its visible models.
export function trafficCar(slot: number, floor: (x: number, z: number) => number, claim: () => boolean) {
  const car = estate(floor, slot);
  const driver = pedestrian([6, 9, 13, 4][slot], 'motorist');
  driver.root.name = 'Motorist';
  car.body.add(driver.root);
  let previous = Infinity;
  function seat(dt: number) {
    if (!driver.root.children.length) return;
    const steer = car.motion().steer * 1.41;
    // The seat and steering column share the suspension transform.
    if (Math.abs(previous - steer) < 0.005) return;
    const { place, turn, pose } =
      slot === 3 ? vanPose(seated, steer, () => 0) : carPose(seated, steer, () => 0, car.drop);
    driver.root.position.copy(place);
    driver.root.quaternion.copy(turn);
    driver.update(dt, 0, false, pose);
    car.controls(0, steer);
    previous = steer;
  }
  return {
    car,
    driver,
    claim,
    seat,
    dispose() {
      driver.dispose();
      car.dispose();
    },
  };
}

export type Occupied = ReturnType<typeof trafficCar>;
