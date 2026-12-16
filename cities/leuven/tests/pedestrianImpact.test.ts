import { expect, it } from 'vitest';
import * as T from 'three';
import { type Explorer, WalkGrid } from '../../../shared/game.ts';
import { parkedCar } from '../../../web/src/game/parkedCar.ts';
import {
  pedestrianContact,
  pedestrianFrame,
  knockdown,
  reactToTraffic,
  type Passage,
} from '../../../web/src/game/pedestrianImpact.ts';

const flat = () => 0;
const clear = () => true;
const bike: Passage = { kind: 'bike', from: { x: 0, z: 0 }, to: { x: 0, z: -0.28 }, speed: 8, yaw: 0, height: 0 };
const p = { x: 0.1, z: -1.01 };
it.each(['board', 'bike', 'motor', 'cargo', 'car', 'van'] as const)(
  'sweeps the front of a %s even at low frame rates',
  (kind) => {
    const motion = { ...bike, kind, speed: 14, to: { x: 0, z: -2.1 } };
    const contact = pedestrianContact(motion, p, 0)!;
    expect(contact.stumble).toBe(false);
    expect(contact.side).toBe(1);
    expect(pedestrianContact(motion, { ...p, x: -0.15 }, 0)?.side).toBe(-1);
    expect(pedestrianContact(motion, { x: 1.55, z: -0.6 }, 0)).toBeUndefined();
    expect(pedestrianContact(motion, { x: 0, z: 0.6 }, 0)).toBeUndefined();
    expect(pedestrianContact(motion, p, 2.4)).toBeUndefined();
    expect(pedestrianContact({ ...motion, speed: 2.5 }, p, 0)).toBeUndefined();
    expect(
      pedestrianContact({ ...motion, speed: 5, yaw: Math.PI, to: { x: 0, z: 0.7 } }, { x: 0, z: 0.62 }, 0),
    ).toBeDefined();
  },
);

it('distinguishes brushing a shoulder from a direct hit, and a stagger from a fall', () => {
  const slow = { ...bike, speed: 4 };
  const glance = pedestrianContact(slow, p, 0)!;
  expect(glance.stumble).toBe(true);
  const path = knockdown(slow, p, 0, glance, flat, clear);
  expect(pedestrianFrame(path, 0.5).hip).toBeGreaterThan(0.6);
  expect(pedestrianContact(bike, { ...p, x: 0.54 }, 0)!.power).toBeLessThan(pedestrianContact(bike, p, 0)!.power);
  const hard = knockdown(bike, p, 0, pedestrianContact(bike, p, 0)!, flat, clear);
  expect(hard.length).toBeGreaterThan(path.length);
  expect(pedestrianFrame(hard, hard.flight).hip).toBeLessThan(0.35);
  const rest = hard.flight + hard.slide + 0.44 * hard.power;
  expect(pedestrianFrame(hard, rest + 0.79).tilt).toBeGreaterThan(pedestrianFrame(hard, rest + 1.04).tilt);
  expect(pedestrianFrame(hard, hard.duration).pose.weight).toBe(0);
});

it.each([15, 60, 120])('lands once, stays off the ledge, then walks back without a jump at %i Hz', (hz) => {
  const floor = (x: number) => (x > 0.62 ? 3 : 0);
  const motion = { ...bike, kind: 'car' as const, speed: 22 };
  const path = knockdown(motion, p, 2, pedestrianContact(motion, p, 0)!, floor, (q) => q.z > -5);
  expect(path.side).toBe(-1);
  const root = new T.Group();
  root.position.set(p.x, 0, p.z);
  const actor = { root, update() {} };
  let landed = 0,
    done = false,
    walking = 0;
  for (let i = 0; i < 14 * hz && !done; i++) {
    const prev = root.position.clone();
    done = reactToTraffic(actor, path, 1 / hz, floor, clear, () => landed++);
    const frame = pedestrianFrame(path, path.age);
    expect(frame.z).toBeGreaterThan(-5);
    expect(floor(frame.x)).toBe(0);
    if (path.age > path.duration + 1 / hz) walking = Math.max(walking, hz * prev.distanceTo(root.position));
  }
  expect(done).toBe(true);
  expect(landed).toBe(1);
  expect(walking).toBeGreaterThan(0.7);
  expect(walking).toBeLessThan(1.38);
  expect(Math.hypot(root.position.x - p.x, root.position.z - p.z)).toBeLessThan(0.08);
});

it('reports the actual car contact before stopping, without metal damage or an event on every blocked tick', () => {
  const car = parkedCar(new T.Scene(), flat);
  const player: Explorer = { x: 966.463, z: -152.733, yaw: -1.151, pitch: 0, riding: false, velocity: 0 };
  const nav = new WalkGrid({ x0: 944, z0: -178, width: 64, height: 64, step: 1 }, new Uint8Array(512).fill(255), []);
  const root = new T.Group();
  root.position.copy(car.root.localToWorld(new T.Vector3(14, 0, 0.61)));
  const road = { traffic: () => [{ kind: 'walking', root }], service: { covers: () => false } };
  expect(car.prompt(player, nav, road)?.target).toBe(car.root);
  car.action(player);
  const hits = [];
  for (let i = 0; i < 540; i++) {
    car.step(player, { ...player, forward: 1, strafe: 0, sprint: true }, nav, road, 1 / 60);
    const hit = car.takePedestrianHit();
    if (hit) hits.push(hit);
  }
  expect(hits).toHaveLength(1);
  expect(hits[0].root).toBe(root);
  expect(pedestrianContact(hits[0].motion, root.position, 0)?.power).toBeGreaterThan(0.55);
  expect(car.takeImpact()).toBeUndefined();
  expect(player.velocity).toBe(0);
  car.dispose();
});
