import { expect, it, vi } from 'vitest';
import * as T from 'three';
import { type Pose, type SharedVehicle, readPose } from '../../../shared/presence.ts';
import { remoteMotion } from '../../../web/src/game/remoteMotion.ts';
import { sharedRide } from '../../../web/src/game/sharedRide.ts';
import { pedestrian } from '../../../web/src/game/pedestrian.ts';
import { takeCarPose } from '../../../web/src/game/takeCar.ts';
import { takeVanPose } from '../../../web/src/game/vanPose.ts';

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
const start: Pose = { x: 83.15, y: 12, z: 54.21, yaw: 0.92, speed: 2.4, jacket: 4, mode: 'ride', tick: 0 };
const car: SharedVehicle = {
  key: 'driving:3700:1',
  slot: 3,
  time: 2.12,
  phase: 'exchange',
  side: -1,
  x: 83.15,
  y: 12,
  z: 54.21,
  yaw: 0.234,
  grade: 0,
  bank: 0,
  steer: 0,
  wheel: -1.5,
  crank: 0,
  weight: 1,
  backwards: false,
};
const bike: SharedVehicle = { ...car, key: 'cycling:-2100:2', time: 0.6, side: 1 };

it('accepts a legacy peer and ignores a malformed extension without moving that player', () => {
  expect(readPose(start)).toEqual(start);
  expect(readPose({ ...start, vehicle: car })).toEqual({ ...start, vehicle: car });
  expect(readPose({ ...start, vehicle: bike })).toEqual(start);
  for (const invalid of [
    { slot: 4 },
    { key: 'walk:3:0' },
    { time: NaN },
    { wheel: null },
    { x: 500 },
    { grade: 1 },
    { phase: 'park' },
    { side: 0 },
  ]) {
    expect(readPose({ ...start, vehicle: { ...car, ...invalid } })).toEqual(start);
  }
  expect(readPose({ ...start, vehicle: { ...car, walker: [1, 3, 7, -1, 2] } })?.vehicle).toEqual(car);
  const ride = {
    ...start,
    vehicle: { ...bike, walker: [92, 54, 1.1, 7, 0.28] },
    bike: [4, 0, 0.23, 0.2],
    mode: 'cycle',
    tick: 4321122,
  };
  expect(JSON.stringify(readPose(ride)).length).toBeLessThan(790);
});
it('moves the animation clock while stationary and clears the extension on an older packet', () => {
  const motion = remoteMotion({ ...start, vehicle: car });
  const next = { ...start, vehicle: { ...car, time: 2.22 }, tick: 100 };
  expect(motion(next, 0.17).pose.vehicle?.time).toBeCloseTo(2.17);
  motion(next, 0.3);
  expect(motion({ ...start, tick: 200 }, 0.5).pose.vehicle).toBeUndefined();
});
it.each([0, 1, 2, 3])(
  'enters mid-handover on the original shape %i, keeps its parts and releases both rigs',
  (slot) => {
    const scene = new T.Scene(),
      floor = () => 12,
      player = pedestrian(3, 'diner', true);
    for (const [model, mode] of [
      [car, 'ride'],
      [bike, 'cycle'],
    ] as const) {
      const sample = { ...model, slot };
      const motion = sharedRide(scene, floor, 5);
      const draw = (v?: SharedVehicle) => motion.draw({ ...start, mode, vehicle: v }, player, 1 / 60, 0, []);
      expect(draw(sample)).toBe(true);
      const root = scene.getObjectByName('Vehicle 5')!;
      const wheel = root.getObjectByName(mode === 'ride' ? 'Rear left' : 'Rear wheel')!;
      expect(root.children[0].name).toBe(
        mode === 'ride' ? (slot === 3 ? 'Van' : 'Car ' + (slot + 1)) : 'Cyclist ' + slot,
      );
      expect(wheel.rotation.z).toBeCloseTo(sample.wheel);
      if (mode === 'ride') {
        const frame =
          slot === 3
            ? takeVanPose(sample.time, 0, () => 0)
            : takeCarPose(sample.time, 0, () => 0, [0.012, 0, 0.025][slot]);
        expect(root.getObjectByName('Driver door')!.rotation.y).toBeCloseTo(frame.player.angle);
        expect(root.worldToLocal(player.root.position.clone()).x).toBeCloseTo(frame.player.place.x);
        expect(root.worldToLocal(scene.getObjectByName('Motorist')!.position.clone()).x).toBeCloseTo(
          frame.driver.place.x,
        );
      }
      const ride: SharedVehicle = {
        ...sample,
        time: mode === 'cycle' ? 2.64 : 4.42,
        phase: 'ride',
        x: 84.22,
        walker: [81, 55, 1.4, 2.4, 1.1],
        wheel: -4,
      };
      draw(ride);
      expect(scene.getObjectByName('Vehicle 5')).toBe(root);
      expect(wheel.rotation.z).toBe(-4);
      expect(draw({ ...ride, phase: 'park' })).toBe(false);
      expect(root.parent).toBe(scene);
      draw();
      expect(scene.children).toHaveLength(0);
      motion.dispose();
    }
  },
);

it('retains the reach and the supporting shoe through a burst of delayed poses', () => {
  const move = remoteMotion({ ...start, mode: 'cycle', vehicle: { ...bike, time: 0, support: 0 } });
  let last = 0;
  for (let n = 1; n <= 6; n++) {
    const pose: Pose = { ...start, mode: 'cycle', tick: n * 100, vehicle: { ...bike, time: n * 0.1, support: n / 6 } };
    const state = move(pose, 1 / 60);
    expect(state.warped).toBe(false);
    expect(state.pose.vehicle!.time - last).toBeLessThan(0.04);
    last = state.pose.vehicle!.time;
  }
  const end: Pose = { ...start, mode: 'cycle', tick: 600, vehicle: { ...bike, time: 0.6, support: 1 } };
  for (let i = 0; i < 60; i++) {
    const v = move(end, 1 / 60).pose.vehicle!;
    expect(v.time - last).toBeLessThan(0.04);
    expect(v.support).toBeCloseTo(v.time / 0.6);
    last = v.time;
  }
  expect(last).toBeCloseTo(0.6, 9);
});

it.each([30, 60, 120])('eases through a late steering packet at %i fps and holds the last reported angle', (fps) => {
  const values = [0, 0.032, 0.141, 0.246, 0.279, 0.221, 0.116, -0.02, -0.158, -0.26, -0.226, -0.156, -0.044, 0, 0, 0];
  const snapshot = (i: number): Pose => ({
    ...start,
    tick: i * 100,
    speed: i < 13 ? 4 : 0,
    vehicle: { ...car, phase: 'ride', steer: values[i] },
  });
  let current = snapshot(0),
    packet = 0,
    angle = 0,
    velocity = 0,
    peak = 0,
    excursion = 0;
  const advance = remoteMotion(current);
  for (let i = 0; i < fps * 2.4; i++) {
    const ms = (i * 1000) / fps;
    if (packet + 1 < values.length && ms >= (packet + 1) * 100 + (packet === 5 ? 80 : 0)) current = snapshot(++packet);
    const wheel = advance(current, 1 / fps).pose.vehicle!.steer * 1.41;
    const rate = (wheel - angle) * fps;
    peak = Math.max(peak, Math.abs(rate - velocity) * fps);
    excursion = Math.max(excursion, Math.abs(wheel));
    if (ms > 1700) expect(wheel).toBe(0);
    velocity = rate;
    angle = wheel;
  }
  expect(peak).toBeLessThan(fps === 30 ? 39 : 55);
  expect(excursion).toBeGreaterThan(0.35);
  expect(excursion).toBeLessThanOrEqual(0.279 * 1.41);
});

it('stays between reported steering angles through a stop, a gap and a vehicle switch', () => {
  const moving: Pose = { ...start, vehicle: { ...car, phase: 'ride' } };
  const held: Pose = { ...moving, tick: 100, speed: 0, vehicle: { ...car, phase: 'ride', steer: 0.25 } };
  const advance = remoteMotion(moving);
  for (let i = 0; i < 70; i++) {
    const angle = advance(held, 0.01).pose.vehicle!.steer;
    expect(angle).toBeGreaterThanOrEqual(0);
    expect(angle).toBeLessThanOrEqual(0.25);
    if (i > 22) expect(angle).toBe(0.25);
  }
  const newer: Pose = { ...moving, tick: 800, vehicle: { ...car, phase: 'ride', key: 'driving:122:2', steer: -0.18 } };
  for (let i = 0; i < 50; i++) expect([0.25, -0.18]).toContain(advance(newer, 0.01).pose.vehicle!.steer);
});
