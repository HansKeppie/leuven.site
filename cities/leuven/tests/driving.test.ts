import { readFileSync } from 'node:fs';
import { it, expect, beforeAll } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { readStreetLayouts } from '../../../server/src/game/streetFixtures.ts';
import { clearPath } from '../../../shared/game.ts';
import { landmarks } from '../../../web/src/game/guide.ts';
import { Powertrain, type Engine, type RoadInput } from '../../../web/src/game/powertrain.ts';
import { driveTone, type RideSound } from '../../../web/src/game/driveSound.ts';
import { garages, garageVisit, installMotors, motorFromKey, motorPart } from '../../../web/src/game/motorcycles.ts';
import { cyclist, frameShape } from '../../../web/src/game/cyclist.ts';
import { along, parkedApproach, StreetParking } from '../../../web/src/game/streetParking.ts';
import { squareWalks } from '../../../web/src/game/squareWalks.ts';
import { riderFall } from '../../../web/src/game/riderFall.ts';
import { takeBike } from '../../../web/src/game/takeBike.ts';
import { playableGrid } from './playableGrid.ts';

const gas: RoadInput = { forward: 1, strafe: 0, pitch: 0, yaw: 0, sprint: false };
function launch(kind: Engine, options: Partial<RoadInput> = {}, seconds = 3) {
  const engine = new Powertrain(kind);
  let speed = 0;
  for (let i = 0; i < 120 * seconds; i++) speed = engine.step(speed, { ...gas, ...options }, 1 / 120);
  return { engine, speed };
}

it('keeps MX traction on grass and differentiates the road, wet, and loaded van profiles', () => {
  const dirt = { surface: 'grass' } as const;
  expect(launch('mx', dirt).speed).toBeGreaterThan(launch('street', dirt).speed);
  expect(launch('street').speed).toBeGreaterThan(launch('mx').speed);
  expect(launch('car').speed).toBeGreaterThan(launch('van').speed);
  expect(launch('car', { rain: 1 }).speed).toBeLessThan(launch('car').speed);
});

it.each(['street', 'mx', 'car', 'van'] as const)('shifts, expends boost once, then recharges on %s', (kind) => {
  const { engine, speed } = launch(kind, { sprint: true }, 4);
  expect(engine.gear).toBeGreaterThan(1);
  expect(engine.boost).toBe(0);
  expect(engine.boosting).toBe(false);
  let v = speed;
  for (let i = 0; i < 720; i++) v = engine.step(v, { ...gas, brake: true }, 1 / 120);
  expect(engine.boost).toBe(1);
  expect(v).toBe(0);
  expect(engine.gear).toBe(1);
  const reverse = engine.step(v, { ...gas, forward: -1 }, 1 / 120);
  if (kind === 'street' || kind === 'mx') expect(reverse).toBe(0);
  else expect(reverse).toBeLessThan(0);
});

it('matches pitch to engine speed, muffles cabin sound and adds spray, freewheel and scrub only on cue', () => {
  const { engine, speed } = launch('street', { sprint: true }, 2);
  const ride: RideSound = { kind: 'street', speed, engine, surface: 'street', inside: false, rain: 0, throttle: 1 };
  const rev = driveTone(ride);
  expect(rev.freq).toBeGreaterThan(driveTone({ ...ride, engine: new Powertrain('street') }).freq);
  expect(driveTone({ ...ride, inside: true }).power).toBeLessThan(rev.power);
  expect(driveTone({ ...ride, rain: 1 }).hiss).toBeGreaterThan(rev.hiss);
  expect(rev.tick).toBe(0);
  expect(driveTone({ ...ride, kind: 'bike', engine: undefined, throttle: 0 }).tick).toBeGreaterThan(0);
  const drift = launch('car', { strafe: 1 }, 2);
  for (let i = 0; i < 30; i++)
    drift.speed = drift.engine.step(drift.speed, { ...gas, strafe: 1, brake: true }, 1 / 120);
  expect(Math.abs(drift.engine.slip)).toBeGreaterThan(0.1);
  expect(driveTone({ ...ride, ...drift, kind: 'car' }).scrub).toBeGreaterThan(0);
});

const parking = new StreetParking(readStreetLayouts('cities/leuven/static').living ?? []);
parking.addMotors();
// playableGrid already includes the ordinary racks and parked cars.
const grid = playableGrid().withFixtures(parking.motors.flatMap((bay) => bay.fixtures));
const flat = () => 0;
beforeAll(async () => {
  const bytes = readFileSync('cities/leuven/static/game/Motorcycles.glb');
  installMotors((await new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer, '')).scene);
});

it('gives each motorcycle a distinct shared key and a clear approach from the guide', () => {
  const keys = parking.motors.map((b) => b.key);
  expect(new Set(keys).size).toBe(garages.length);
  expect(keys.slice(0, 6)).toEqual([
    'cycling:-70000005:0',
    'cycling:-70000006:3',
    'cycling:-70000005:6',
    'cycling:-70000006:9',
    'cycling:-70000005:12',
    'cycling:-70000006:15',
  ]);
  parking.motors.forEach((bay, i) => {
    expect(motorFromKey(bay.key)).toBe(bay.motor);
    const p = { ...garageVisit(i), pitch: 0, velocity: 0, riding: false };
    expect(parkedApproach(bay, p, grid, flat), bay.key).toBeDefined();
  });
});

it.each([
  ['Grote Markt', 'street'],
  ['Oude Markt', 'street'],
  ['Vismarkt', 'mx'],
  ['Hogeschoolplein', 'mx'],
])('keeps the %s motorcycle accessible from the square with a clear ride out', (square, kind) => {
  const i = garages.findIndex((g) => g.square === square);
  const bay = parking.motors[i];
  const [, x, z] = landmarks.find(([name]) => name === square)!;
  const p = { ...garageVisit(i), pitch: 0, velocity: 0, riding: false };
  expect(bay.motor).toBe(kind);
  expect(Math.hypot(x - bay.x, z - bay.z)).toBeLessThan(12);
  expect(clearPath(grid, { x, z }, p)).toBe(true);
  expect(squareWalks.every((path) => path.nearest(bay).distance > 2)).toBe(true);
  expect(parking.nearby(p).map(({ bay }) => bay.key)).toEqual([bay.key]);
  expect(parkedApproach(bay, p, grid, flat)?.stop).toEqual({ x: bay.x, z: bay.z });
  expect(grid.positionOpen(bay)).toBe(false);
  try {
    parking.observe([{ key: bay.key }]);
    expect(parking.nearby(p)).toHaveLength(0);
    for (const side of [-0.6, 0, 0.6]) {
      expect(clearPath(grid, along(bay, -1, side), along(bay, 16, side))).toBe(true);
    }
  } finally {
    parking.observe([]);
  }
  expect(grid.positionOpen(bay)).toBe(false);
});

it.each([0, 1])('grounds both tyres and rides the same articulated model at 15 and 120 fps from site %i', (i) => {
  const bay = parking.motors[i],
    motor = bay.motor!;
  for (const piece of ['Front', 'Rear']) {
    const g = motorPart(motor, piece);
    g.computeBoundingBox();
    expect(Math.abs(g.boundingBox!.min.y)).toBeLessThan(0.003);
    g.dispose();
  }
  function run(hz: number) {
    const p = { ...garageVisit(i), pitch: 0, velocity: 0, riding: false };
    const shape = frameShape(0, true, false, motor);
    const material = new T.MeshStandardMaterial();
    const bike = cyclist(shape, material, 0);
    bike.root.rotation.set(0, bay.yaw, 0, 'YZX');
    bike.root.position.set(bay.x, 0, bay.z);
    const path = parkedApproach(bay, p, grid, flat)!;
    const ride = takeBike(bike, path, p, p.yaw, flat, undefined, true);
    const taken = ride.taken!;
    const open = { positionOpen: () => true };
    function advance(seconds: number, forward: number, brake = false) {
      for (let j = 0; j < hz * seconds; j++)
        taken.step(open, p, { ...gas, yaw: p.yaw, forward, brake, sprint: true }, 1 / hz);
    }
    advance(4, 0);
    expect(taken.busy).toBe(false);
    advance(2, 1);
    expect(p.velocity).toBeGreaterThan(18);
    const result = { x: p.x, z: p.z, v: p.velocity };
    expect(bike.rear.rotation.z).not.toBe(0);
    advance(3, 0, true);
    expect(p.velocity).toBe(0);
    taken.dismount();
    advance(3, 0);
    expect(taken.parked).toBe(true);
    taken.remount(p, p.yaw);
    advance(4, 0);
    expect(taken.parked).toBe(false);
    expect(taken.busy).toBe(false);
    // At full speed one frame is longer than the entire bike at 15 fps.
    // The front tyre must still stop before crossing a half-metre obstacle.
    const start = { ...p };
    const distance = (q: { x: number; z: number }) => Math.hypot(q.x - start.x, q.z - start.z);
    const barrier = { positionOpen: (q: { x: number; z: number }) => Math.abs(distance(q) - 11) >= 0.25 };
    p.velocity = 36;
    for (let n = 0; n < hz && p.velocity; n++) taken.step(barrier, p, { ...gas, yaw: p.yaw }, 1 / hz);
    expect(p.velocity).toBe(0);
    expect(distance(p)).toBeGreaterThan(9);
    expect(distance(p)).toBeLessThan(10);
    expect(ride.engine!.impact).toBeGreaterThan(0.5);
    expect(ride.impact).toBeGreaterThan(30);
    const events: string[] = [];
    const crash = riderFall(flat, e => events.push(e.kind));
    expect(crash.start(ride, p, barrier)).toBe(true);
    expect(taken.parked).toBe(true);
    for (let j = 0; j < hz * 4; j++) {
      crash.step(p, 1 / hz);
      expect(distance(p)).toBeLessThan(10.75);
    }
    expect(events).toEqual(['motor', 'slide']);
    expect(Math.abs(bike.root.rotation.x)).toBeGreaterThan(1.2);
    p.x = bike.root.position.x + 0.6;
    p.z = bike.root.position.z;
    taken.remount(p, p.yaw);
    advance(3, 0);
    expect(ride.impact).toBe(0);
    expect(bike.root.rotation.x).toBeCloseTo(0);
    expect(bike.root.position.y).toBeCloseTo(0.003);
    advance(1, 1);
    expect(p.velocity).toBeGreaterThan(2);
    bike.root.skeleton.dispose();
    shape.geometry.dispose();
    material.dispose();
    return result;
  }
  const slow = run(15),
    fast = run(120);
  expect(slow.v).toBeCloseTo(fast.v, 5);
  expect(Math.hypot(slow.x - fast.x, slow.z - fast.z)).toBeLessThan(0.01);
});

it.each([0, 1])('keeps tyre and grip contacts through a kerb, braking and rebound at site %i', (i) => {
  const bay = parking.motors[i],
    motor = bay.motor!;
  const shape = frameShape(0, true, false, motor);
  const material = new T.MeshStandardMaterial();
  const open = { positionOpen: () => true };
  function run(hz: number, reduced = false) {
    const p = { ...garageVisit(i), pitch: 0, velocity: 0, riding: false };
    const bike = cyclist(shape, material, 0),
      root = bike.root;
    root.rotation.set(0, bay.yaw, 0, 'YZX');
    root.position.set(bay.x, 0, bay.z);
    const path = parkedApproach(bay, p, grid, flat)!;
    let kerb = Infinity;
    const floor = (x: number, z: number) => (Math.hypot(x - bay.x, z - bay.z) > kerb ? 0.06 : 0);
    const ride = takeBike(bike, path, p, p.yaw, floor, undefined, true);
    const taken = ride.taken!;
    const frontRadius = bike.front.position.y;
    let compression = 0,
      step = 0;
    const advance = (seconds: number, forward: number, brake = false) => {
      for (let j = 0; j < Math.round(hz * seconds); j++) {
        taken.step(open, p, { ...gas, yaw: p.yaw, forward, brake }, 1 / hz, reduced);
        if (taken.busy) continue;
        const sample = taken.snapshot();
        compression = Math.max(compression, sample.dive ?? 0);
        step = Math.max(step, Math.abs(sample.bump ?? 0));
        const tyre = bike.front.position.clone();
        tyre.y -= frontRadius;
        const d = root.localToWorld(tyre).y - root.position.y;
        expect(Math.abs(d + 0.68 * Math.sin(ride.grade) - ride.rise)).toBeLessThan(0.002);
        expect(root.getObjectByName('Fork slider')!.position.equals(bike.front.position)).toBe(true);
        for (const sign of [-1, 1]) {
          const hand = taken.pose!.goal(-sign).hand.applyQuaternion(taken.rotation).add(taken.position);
          const grip = bike.fork.localToWorld(new T.Vector3(-0.14, motor === 'mx' ? 1.14 : 1.035, sign * 0.314));
          expect(hand.distanceTo(grip)).toBeLessThan(0.0001);
        }
      }
    };
    try {
      advance(4, 0);
      kerb = 2;
      p.velocity = 1.5;
      advance(0.2, 0);
      expect(compression).toBeLessThan(0.0005);
      advance(1.6, 1);
      expect(step).toBeGreaterThan(0.006);
      const pitch = taken.pose!.pitch;
      advance(0.4, 0, true);
      expect(taken.pose!.pitch - pitch).toBeCloseTo(reduced ? 0 : 1.6 * Math.atan2(ride.dive, 1.38), 5);
      advance(2, 0, true);
      expect(p.velocity).toBe(0);
      expect(Math.abs(bike.frame.rotation.z)).toBeLessThan(0.001);
      return compression;
    } finally {
      root.skeleton.dispose();
    }
  }
  try {
    const peak = run(60);
    expect(peak).toBeGreaterThan(0.07);
    expect(peak).toBeLessThan(0.11);
    for (const hz of [15, 30]) expect(run(hz)).toBeCloseTo(peak, 3);
    expect(run(30, true)).toBe(0);
  } finally {
    shape.geometry.dispose();
    material.dispose();
  }
});
