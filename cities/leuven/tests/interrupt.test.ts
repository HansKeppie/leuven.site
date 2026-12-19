import { expect, it, vi } from 'vitest';
import * as T from 'three';
import { WalkGrid, type Explorer } from '../../../shared/game.ts';
import { cyclist, cyclistShape } from '../../../web/src/game/cyclist.ts';
import { bikeApproach, bikeSpace, takeBike } from '../../../web/src/game/takeBike.ts';
import { trafficCar } from '../../../web/src/game/trafficCar.ts';
import { parkedCar } from '../../../web/src/game/parkedCar.ts';

// Only the controller and scene membership are under test here. The
// four-angle walkthrough exercises the skinned characters in the game.
vi.mock('../../../web/src/game/pedestrian.ts', () => ({
  pedestrian() {
    const root = new T.Group();
    root.add(new T.Group());
    return {
      root,
      update() {},
      dispose() {
        root.removeFromParent();
      },
    };
  },
}));
const nav = new WalkGrid({ x0: -20, z0: -20, width: 40, height: 40, step: 1 }, new Uint8Array(200).fill(255));
const floor = () => 0;
const person = (x: number, z: number): Explorer => ({ x, z, velocity: 0, pitch: 0, yaw: -Math.PI / 2, riding: false });
const input = { forward: 0, strafe: 0, yaw: 0, pitch: 0, sprint: false };

it.each([0, 1, 2, 3])('keeps a blocked or released traffic vehicle %i on its route', (slot) => {
  const scene = new T.Scene();
  const drive = parkedCar(scene, floor);
  const parked = drive.root;
  const p = person(-0.33, -1.5);
  const claim = vi.fn(() => traffic.delete(actor));
  const resume = vi.fn(() => traffic.add(actor));
  const occupied = trafficCar(slot, floor, claim, resume);
  const { root, body, door } = occupied.car;
  const npc = occupied.driver.root;
  const actor = { kind: 'driving', root, occupied };
  const traffic = new Set<{ kind: string; root: T.Object3D; occupied?: typeof occupied }>([actor]);
  const road = { traffic: () => traffic, service: { covers: () => false } };
  scene.add(root);
  occupied.car.update(0, 0, 0);
  occupied.seat(0);
  const wall = nav.withFixtures([{ x: 0, z: -2.1, radius: 0.1, parts: [] }]);
  expect(drive.prompt(p, wall, road)).toBeUndefined();
  for (const kind of ['walking', 'cycling', 'driving']) {
    const other = { kind, root: new T.Group() };
    other.root.position.set(0.32, 0, -1.77);
    expect(drive.prompt(p, nav, road)?.target).toBe(root);
    traffic.add(other);
    drive.action(p);
    expect(drive.active).toBe(false);
    expect(drive.prompt(p, nav, road)).toBeUndefined();
    traffic.delete(other);
  }
  // The vehicle moved beyond reach between offer and activation.
  expect(drive.prompt(p, nav, road)?.target).toBe(root);
  occupied.car.update(2.4, 0, 1.4);
  drive.action(p);
  expect(claim).not.toHaveBeenCalled();
  occupied.car.update(0, 0, 2);
  occupied.car.update(0, 0, 0.1);
  const step = (frames: number) => {
    for (let i = 0; i < frames; i++) drive.step(p, input, nav, road, 1 / 60);
  };
  for (const reason of ['cancel', 'crowd', 'travel']) {
    expect(drive.prompt(p, nav, road)?.target).toBe(root);
    drive.action(p);
    drive.action(p);
    expect(drive.active).toBe(true);
    expect(npc.parent).toBe(scene);
    expect(traffic.size).toBe(0);
    step(57);
    expect(drive.prompt(p, nav, road)?.label).toBe('Cancel (E)');
    expect(drive.cabinClosure).toBe(0);
    expect(door.rotation.y).toBeLessThan(-0.001);
    if (reason === 'travel') {
      step(137);
      drive.park();
      drive.park();
      Object.assign(p, person(-0.33, -1.5));
    } else {
      const walker = { kind: 'walking', root: new T.Group() };
      walker.root.position.set(0.3, 0, -1.87);
      if (reason === 'crowd') traffic.add(walker);
      else drive.action(p);
      step(1);
      expect(drive.status).toBe('Stepping back');
      expect(drive.cabinClosure).toBe(0);
      expect(drive.prompt(p, nav, road)).toBeUndefined();
      const angle = door.rotation.y;
      step(1);
      expect(door.rotation.y).toBeGreaterThan(angle);
      step(85);
      traffic.delete(walker);
    }
    expect(drive.active).toBe(false);
    expect(drive.root).toBe(parked);
    expect(drive.parked.has(occupied.car)).toBe(false);
    expect(drive.drivers.size).toBe(0);
    expect(npc.parent).toBe(body);
    expect(door.rotation.y).toBeCloseTo(0);
    expect(root.name).toBe('driving');
    expect(traffic.has(actor)).toBe(true);
  }
  expect(resume).toHaveBeenCalledTimes(3);
  expect(claim).toHaveBeenCalledTimes(3);
  drive.dispose();
  occupied.dispose();
  expect(scene.children.length).toBe(0);
});

it.each([-1, 1])('keeps the bicycle and rider together on an interrupted reach from side %i', (side) => {
  const shape = cyclistShape(2),
    material = new T.MeshStandardMaterial();
  const bike = cyclist(shape, material, 0.45);
  const { root, rider, torso } = bike;
  root.rotation.order = 'YZX';
  const p = person(0.48, 0.79 * side);
  const wall = nav.withFixtures([{ x: -0.48, z: 1.31 * side, radius: 0.12, parts: [] }]);
  expect(bikeApproach(bike, p, wall, floor)).toBeUndefined();
  const reach = bikeApproach(bike, p, nav, floor)!;
  expect(bikeSpace(reach, { x: -0.48, z: 1.31 * side }, 'walking')).toBe(true);
  expect(bikeSpace(reach, { x: -0.48, z: -1.31 * side }, 'walking')).toBe(false);
  expect(bikeSpace(reach, { x: 1.44, z: 0.65 * side }, 'cycling')).toBe(true);
  expect(bikeSpace(reach, { x: -2.91, z: 1.19 * side }, 'driving')).toBe(true);
  root.position.x = 2.2;
  expect(bikeApproach(bike, p, nav, floor)).toBeUndefined();
  root.position.x = 0;
  const start = torso.position.clone();
  for (const reason of ['cancel', 'crowd', 'travel']) {
    let clear = true;
    const resume = vi.fn();
    const path = bikeApproach(bike, p, nav, floor)!;
    const take = takeBike(bike, path, p, p.yaw, floor, { clear: () => clear, resume }).taken!;
    const step = (frames: number) => {
      for (let i = 0; i < frames; i++) take.step(nav, p, input, 1 / 60);
    };
    take.cancel();
    expect(take.canCancel).toBe(false);
    step(39);
    expect(take.canCancel).toBe(true);
    if (reason === 'travel') {
      step(58);
      take.interrupt();
    } else {
      if (reason === 'crowd') clear = false;
      else take.cancel();
      step(11);
      const weight = take.pose!.weight;
      expect(weight).toBeGreaterThan(0.1);
      expect(weight).toBeLessThan(0.95);
      step(3);
      expect(take.pose!.weight).toBeLessThan(weight);
      step(22);
    }
    take.interrupt();
    expect(resume).toHaveBeenCalledTimes(1);
    expect(take.parked).toBe(true);
    expect(root.name).toBe('cycling');
    expect(torso.position.distanceTo(start)).toBeLessThan(0.001);
    expect(torso.parent).toBe(rider);
    expect(rider.parent).toBe(root);
    Object.assign(p, person(0.48, 0.79 * side));
  }
  root.skeleton.dispose();
  shape.geometry.dispose();
  material.dispose();
});
