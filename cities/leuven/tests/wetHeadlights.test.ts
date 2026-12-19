import { afterEach, it, expect } from 'vitest';
import { Vector3 } from 'three';
import { U } from '../../../web/src/engine/env.ts';
import { reverseLights } from '../../../web/src/game/reverseLights.ts';
import { wetHeadlights } from '../../../web/src/game/wetHeadlights.ts';
import { estate } from '../../../web/src/game/estate.ts';
import { axleOffset } from '../../../web/src/game/livingVehicles.ts';

const eye = new Vector3(12, 1.64, 0);
const nav = { wallClear: () => true };
const reflect = wetHeadlights();
const fleet: { vehicle: ReturnType<typeof estate> }[] = [];
const start = { light: U.uLamps.value, shower: U.uShower.value };
function place(x = 0, z = 0, slot = 1) {
  const vehicle = estate(() => 0, slot);
  vehicle.update(x, z, 0);
  fleet.push({ vehicle });
  U.uLamps.value = U.uShower.value = 1;
  return vehicle;
}
afterEach(() => {
  U.uLamps.value = start.light;
  U.uShower.value = start.shower;
  U.uWetLampCount.value = 0;
  for (const { vehicle } of fleet.splice(0)) vehicle.dispose();
});

it('tracks both real lens positions through braking and steering, even at a stop', () => {
  const car = place();
  reflect(fleet, eye, nav);
  const a = U.uWetLamps.value[0].clone();
  expect(U.uWetLampCount.value).toBe(2);
  expect(a.x).toBeCloseTo(axleOffset('car', 1) + 0.76);
  expect(a.z).toBeCloseTo(-0.578);
  expect(U.uWetLamps.value[1].z).toBeCloseTo(0.578);
  car.update(0.14, 0.02, 0.02, { yaw: 0.27, steer: 0.13, reverse: false });
  reflect(fleet, eye, nav);
  const b = U.uWetLamps.value[0];
  const lens = car.body.localToWorld(new Vector3(a.x, a.y, a.z));
  expect(lens.distanceTo(new Vector3(b.x, b.y, b.z))).toBeLessThan(1e-6);
  expect(Math.abs(a.z - b.z)).toBeGreaterThan(0.4);
  const line = U.uWetLines.value[0];
  expect(b.x + line.x * line.z).toBeCloseTo(eye.x, 5);
  expect(b.z + line.y * line.z).toBeCloseTo(eye.z, 5);
  car.update(0.14, 0.02, 0.02, { yaw: 0.27, steer: 0, reverse: false });
  reflect(fleet, eye, nav);
  expect(U.uWetLampCount.value).toBe(2);
});

it('cuts each reflection off at a wall and leaves dry pavement and daylight alone', () => {
  place();
  reflect(fleet, eye, { wallClear: (p) => p.x < 6 || p.x > 6.5 || p.z < 0 });
  expect(U.uWetLampCount.value).toBe(1);
  expect(U.uWetLamps.value[0].z).toBeLessThan(0);
  reflect(fleet, eye, { wallClear: (p) => p.x < 6 || p.x > 6.5 });
  expect(U.uWetLampCount.value).toBe(0);
  U.uLamps.value = 0;
  reflect(fleet, eye, nav);
  expect(U.uWetLampCount.value).toBe(0);
  U.uLamps.value = 1;
  U.uShower.value = 0;
  reflect(fleet, eye, nav);
  expect(U.uWetLampCount.value).toBe(0);
});

it('bounds the work to two nearby pairs and drops hidden vehicles and views beside a door', () => {
  place(-8);
  place(-4);
  const nearest = place(4, 0, 3);
  place().root.visible = false;
  place(10).root.rotation.y = Math.PI;
  reflect(fleet, eye, nav);
  expect(U.uWetLampCount.value).toBe(4);
  expect(U.uWetLamps.value[0].x).toBeGreaterThan(6);
  expect(U.uWetLamps.value[2].x).toBeCloseTo(-4 + axleOffset('car', 1) + 0.76);
  nearest.root.rotation.y = Math.PI;
  reflect(fleet, new Vector3(-12, 1.6, 0), nav);
  expect(U.uWetLampCount.value).toBe(4);
});

it('brightens both rear reflections when traffic slows and holds them through a stop', () => {
  const car = place();
  const behind = new Vector3(-12, 1.64, 0);
  car.follow(0.6, 0, 0.1);
  reflect(fleet, behind, nav);
  expect(U.uWetLampCount.value).toBe(2);
  const tail = U.uWetLamps.value[0].w;
  expect(tail).toBeLessThan(0);
  car.follow(0.96, 0, 0.1);
  reflect(fleet, behind, nav);
  const brake = U.uWetLamps.value[0].w;
  expect(brake).toBeLessThan(4 * tail);
  for (const [i, lamp] of car.brakes.children.entries()) {
    const source = lamp.getWorldPosition(new Vector3());
    const reflected = U.uWetLamps.value[i];
    expect(source.distanceTo(new Vector3(reflected.x, reflected.y, reflected.z))).toBeLessThan(1e-6);
    expect(U.uWetLines.value[i].x).toBeLessThan(0);
  }
  car.follow(0.96, 0, 0.1);
  car.follow(0.96, 0, 1);
  car.follow(0.96, 0, 0);
  reflect(fleet, behind, nav);
  expect(U.uWetLamps.value[0].w).toBeCloseTo(brake);
  car.follow(1.46, 0, 0.1);
  reflect(fleet, behind, nav);
  expect(U.uWetLamps.value[0].w).toBeCloseTo(tail);
  reflect(fleet, eye, nav);
  expect(U.uWetLamps.value[0].w).toBeGreaterThan(0);
});

it('uses the player van once in the same four slots and blocks red light at a wall', () => {
  const van = place(0, 0, 3);
  const chase = new Vector3(-8, 2.5, 0);
  van.instruments(3, 0.3, true);
  reflect(fleet, chase, nav, van);
  expect(U.uWetLampCount.value).toBe(2);
  const left = U.uWetLamps.value[0];
  expect(left.x).toBeCloseTo(-2.457);
  expect(left.w).toBeLessThan(-1);
  reflect([], chase, { wallClear: (p) => p.x > -5 || p.z < 0 }, van);
  expect(U.uWetLampCount.value).toBe(1);
  expect(U.uWetLamps.value[0].z).toBeLessThan(0);
  reflect([], chase, { wallClear: (p) => p.x > -5 }, van);
  expect(U.uWetLampCount.value).toBe(0);
  U.uShower.value = 0;
  reflect([], chase, nav, van);
  expect(U.uWetLampCount.value).toBe(0);
});

it('fits two red and two white reflections in the same four traces and tests each side of the wall', () => {
  const lamps = reverseLights();
  const car = place();
  place(2);
  const behind = new Vector3(-7, 2.3, 0);
  car.body.rotation.z = 0.09;
  try {
    lamps.update(car);
    reflect(fleet, behind, nav, car);
    const lines = U.uWetLines.value;
    const lights = U.uWetLamps.value;
    expect(U.uWetLampCount.value).toBe(4);
    expect(lines.map((l) => l.w)).toEqual([0, 0, 1, 1]);
    expect(lights.map((l) => Math.sign(l.w))).toEqual([-1, -1, 1, 1]);
    const pair = car.body.getObjectByName('Reversing lights')!;
    for (const [side, source] of pair.children.entries()) {
      const pos = source.getWorldPosition(new Vector3());
      const lamp = lights[side + 2],
        line = lines[side + 2];
      expect(pos.distanceTo(new Vector3(lamp.x, lamp.y, lamp.z))).toBeLessThan(1e-6);
      expect(lamp.x + line.z * line.x).toBeCloseTo(behind.x, 5);
      expect(lamp.z + line.z * line.y).toBeCloseTo(behind.z, 5);
    }
    const white = lights[2].w,
      red = lights[0].w;
    car.instruments(-0.2, 0.2, true);
    reflect(fleet, behind, nav, car);
    expect(lights[2].w).toBe(white);
    expect(lights[0].w).toBeLessThan(4 * red);
    reflect(fleet, behind, { wallClear: (p) => p.z < 0 }, car);
    expect(U.uWetLampCount.value).toBe(2);
    expect(lines.slice(0, 2).map((l) => l.w)).toEqual([0, 1]);
    expect(lights.slice(0, 2).every((l) => l.z < 0)).toBe(true);
    reflect(fleet, eye, nav, car);
    expect(lines.every((l) => l.w === 0)).toBe(true);
    reflect(fleet, behind, nav, car);
    lamps.update();
    reflect(fleet, behind, nav, car);
    expect(lines.every((l) => l.w === 0)).toBe(true);
    U.uShower.value = 0;
    reflect(fleet, behind, nav, car);
    expect(U.uWetLampCount.value).toBe(0);
  } finally {
    lamps.dispose();
  }
});
