import { expect, it } from 'vitest';
import { Scene } from 'three';
import { WalkGrid } from '../../../shared/game.ts';
import { StreetParking, parkedApproach } from '../../../web/src/game/streetParking.ts';
import { parkedCar } from '../../../web/src/game/parkedCar.ts';

const floor = () => 0;
const grid = (parking: StreetParking) =>
  new WalkGrid({ x0: -20, z0: -20, width: 80, height: 80, step: 0.5 }, new Uint8Array(800).fill(255), parking.fixtures);
const person = (z: number) => ({ x: 0, z, yaw: z > 0 ? 0 : Math.PI, pitch: 0, riding: false, velocity: 0 });

it('releases only the selected vehicle in both seasonal grids, retaining nearby furniture', () => {
  const parking = new StreetParking([['bike', 0, 0, 0, 0]]);
  const nav = grid(parking),
    winter = nav.withFixtures([{ x: 0.6, z: 0, radius: 0.1, parts: [] }]);
  const p = person(1),
    b = parking.nearby(p)[0].bay;
  expect(parkedApproach(b, p, nav, floor)).toBeDefined();
  expect(nav.positionOpen(b)).toBe(false);
  expect(nav.open(nav.index(b))).toBe(false);
  expect(parking.claim(b)).toBe(true);
  expect(parking.claim(b)).toBe(false);
  expect(nav.positionOpen(b)).toBe(true);
  expect(nav.open(nav.index(b))).toBe(true);
  expect(winter.positionOpen(b)).toBe(true);
  expect(winter.positionOpen({ x: 0.6, z: 0 })).toBe(false);
});
it('keeps neighbouring frames, rack hoops and local claims when a remote rider leaves', () => {
  const parking = new StreetParking([['rack', 0, 0, 0, 1]]);
  const p = person(1.7);
  const [{ bay: a }, { bay: b }, { bay: c }] = parking.nearby(p);
  parking.addProp(0, 0, 0, 0);
  const prop = parking.nearby(p).find(({ bay }) => bay.prop === 0)!.bay;
  expect(new Set([a.key, b.key, c.key, prop.key]).size).toBe(4);
  parking.claim(a);
  parking.observe([a, b, prop]);
  expect(parking.missingProps.has(0)).toBe(true);
  expect(parking.mask(a.site)).toBe(a.bit | b.bit);
  parking.observe([]);
  expect(parking.mask(a.site)).toBe(a.bit);
  expect(parking.missingProps.has(0)).toBe(false);
  expect(grid(parking).positionOpen(b)).toBe(false);
});
it.each([-1.6, 1.6])('walks around a parked car from z=%s, opens the door, drives and exits', (z) => {
  const parking = new StreetParking([['car', 0, 0, 0, 3]]);
  const nav = grid(parking),
    p = person(z),
    scene = new Scene();
  const car = parkedCar(scene, floor);
  const estate = car.root;
  const doorSpot = { x: estate.position.x - 1, z: estate.position.z - 1 };
  car.finder.remember(doorSpot);
  const b = parking.nearby(p)[0].bay;
  const road = { service: { covers: () => false }, traffic: () => [] };
  expect(car.fromBay(b, parking, p, nav, road)?.label).toBe('Steal car (E)');
  car.action(p);
  expect(nav.positionOpen(b)).toBe(true);
  const door = car.root.getObjectByName('Driver door')!;
  const step = (forward = 0) => car.step(p, { ...p, forward, strafe: 0, sprint: false }, nav, road, 1 / 30);
  let open = false;
  for (let i = 0; i < 240; i++) {
    step();
    if (!car.posed) expect(Math.abs(p.x) > 2 || Math.abs(p.z) > 1).toBe(true);
    open ||= Math.abs(door.rotation.y) > 1;
  }
  expect(open && car.driving).toBe(true);
  for (let i = 0; i < 55; i++) step(1);
  expect(car.root.position.x).toBeGreaterThan(2);
  car.brake();
  for (let i = 0; i < 60; i++) step();
  expect(car.prompt(p, nav, road)?.label).toBe('Park and exit (E)');
  car.action(p);
  for (let i = 0; i < 150; i++) step();
  expect(car.active).toBe(false);
  expect(parking.available(b)).toBe(false);
  expect(car.finder.ready).toBe(true);
  expect(car.finder.marker).toMatchObject(doorSpot);
  car.finder.locate(false, undefined, 0);
  car.finder.update(false, 480);
  expect(estate.getObjectByName('Estate indicators')?.visible).toBe(true);
  expect(car.root.getObjectByName('Estate indicators')).toBeUndefined();
  car.dispose();
});
