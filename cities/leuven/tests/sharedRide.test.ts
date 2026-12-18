import { halfTrack, tyreRadius } from '../../../web/src/game/livingVehicles.ts';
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

it.each([30, 60, 120])('rolls in the direction of travel across a missing update at %i fps', (fps) => {
  const path = [
    0, 0.16, 0.66, 1.52, 2.77, 4.29, 5.89, 7.49, 8.85, 9.42, 9.42, 9.42, 9.22, 8.62, 7.73, 6.53, 5.28, 4.58, 4.58, 4.58,
  ];
  const yaw = 2.39;
  function packet(i: number) {
    const x = start.x + path[i] * Math.cos(yaw),
      z = start.z - path[i] * Math.sin(yaw);
    const v = { ...car, x, z, yaw, phase: 'ride', wheel: 1.13 - path[i] / tyreRadius };
    return readPose({ ...start, x, z, yaw, speed: i ? 10 * (path[i] - path[i - 1]) : 0, tick: i * 100, vehicle: v })!;
  }
  let p = packet(0),
    last = p.vehicle!;
  const advance = remoteMotion(p);
  let forward = 0,
    reverse = 0;
  for (let f = 1; f <= fps * 2.7; f++) {
    const k = f / (fps / 10);
    if (Number.isInteger(k) && k < path.length && k !== 6 && k !== 15) p = packet(k);
    const frame = advance(p, 1 / fps);
    expect(frame.warped).toBe(false);
    const v = frame.pose.vehicle!;
    const travel = (v.x - last.x) * Math.cos(yaw) - (v.z - last.z) * Math.sin(yaw);
    const angle = v.wheel - last.wheel;
    const roll = -tyreRadius * Math.atan2(Math.sin(angle), Math.cos(angle));
    expect(Math.abs(travel - roll)).toBeLessThan(0.0005);
    if (travel > 0) forward += travel;
    else reverse -= travel;
    last = v;
  }
  expect(forward).toBeCloseTo(9.42, 2);
  expect(reverse).toBeCloseTo(4.84, 2);
  expect(last.wheel).toBe(p.vehicle!.wheel);
});

it('counts whole revolutions on a bend across the yaw wrap, without carrying motion into a parked or different vehicle', () => {
  const yaw = Math.PI - 0.18,
    turn = 0.44,
    r = 8;
  const a = { ...car, phase: 'ride' as const, yaw, wheel: 0 };
  const x = car.x + r * (Math.sin(yaw + turn) - Math.sin(yaw)),
    z = car.z + r * (Math.cos(yaw + turn) - Math.cos(yaw));
  const twist = (-(r - halfTrack) * turn) / tyreRadius;
  const b = { ...a, x, z, yaw: yaw + turn - 2 * Math.PI, wheel: twist % (2 * Math.PI) };
  const advance = remoteMotion({ ...start, vehicle: a, speed: 17.6 });
  const to = { ...start, x, z, vehicle: b, tick: 200, speed: 17.6 };
  const mid = advance(to, 0.22).pose.vehicle!;
  expect(mid.wheel).toBeCloseTo((twist * (mid.x - a.x)) / (b.x - a.x), 4);
  advance(to, 0.5);
  const parked = { ...to, mode: 'walk' as const, tick: 300, speed: 0, vehicle: { ...b, phase: 'park' as const } };
  const other = { ...parked, tick: 400, vehicle: { ...parked.vehicle, key: 'driving:100:2', wheel: 1.15, x: x + 3 } };
  for (let i = 0; i < 60; i++) expect(advance(parked, 1 / 60).pose.vehicle!.wheel).toBe(b.wheel);
  for (let i = 0; i < 60; i++) expect([b.wheel, 1.15]).toContain(advance(other, 1 / 60).pose.vehicle!.wheel);
});

it('bounds fork motion over the wire and blends from an older motorcycle client', () => {
  const vehicle: SharedVehicle = { ...bike, key: 'cycling:-70000005:18', phase: 'ride' };
  const p: Pose = { ...start, mode: 'cycle', vehicle };
  const next = readPose({ ...p, tick: 100, vehicle: { ...vehicle, dive: 0.078, bump: -0.012 } })!;
  const advance = remoteMotion(p);
  expect(readPose({ ...p, vehicle: { ...vehicle, dive: 2, bump: NaN } })).toEqual(p);
  let sample = 0;
  for (let i = 0; i < 32; i++) {
    const v = advance(next, 0.01).pose.vehicle!;
    if (v.dive && v.dive < 0.078) sample++;
    expect(v.bump ?? 0).toBeCloseTo((-0.012 * (v.dive ?? 0)) / 0.078, 4);
  }
  expect(sample).toBeGreaterThan(2);
  expect(advance(next, 0.01).pose.vehicle!.dive).toBe(0.078);
});
