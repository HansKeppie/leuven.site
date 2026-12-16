import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { readPose } from '../../../shared/presence.ts';
import { remoteMotion } from '../../../web/src/game/remoteMotion.ts';
import { WalkGrid, type Explorer, type Point } from '../../../shared/game.ts';
import { cycleMotion, cycleStep, canRemount } from '../../../web/src/game/cycling.ts';
import { planFall, fallFrame, riderFall } from '../../../web/src/game/riderFall.ts';
import { activityPose } from '../../../web/src/game/activityPose.ts';
import { parkedCar } from '../../../web/src/game/parkedCar.ts';
import { estate } from '../../../web/src/game/estate.ts';
import { impactEffects, type Impact } from '../../../web/src/game/impact.ts';

const flat = () => 0;
const origin = (velocity: number): Explorer => ({ x: 0, z: 0, yaw: 0, pitch: 0, riding: false, velocity });
const gas = { forward: 1, strafe: 0, pitch: 0, yaw: 0, sprint: true };
const wall = { positionOpen: (p: Point) => p.z > -0.84 };

it('stops gently on a bump and clears the impact before the next step', () => {
  const bike = cycleMotion(0),
    p = origin(2);
  cycleStep(bike, wall, flat, p, gas, 0.1);
  expect(p.velocity).toBe(0);
  expect(bike.impact).toBeGreaterThan(1.9);
  expect(planFall(p, bike, wall, flat)).toBeUndefined();
  cycleStep(bike, wall, flat, p, gas, 0);
  expect(bike.impact).toBe(0);
});

it.each([15, 60, 120])('throws a fast cyclist along the facade and leaves the same bike rideable at %i Hz', (hz) => {
  const bike = cycleMotion(0),
    p = origin(10);
  cycleStep(bike, wall, flat, p, gas, 1 / hz);
  expect(bike.impact).toBeGreaterThan(9);
  const event: Impact[] = [];
  const fall = riderFall(flat, (e) => event.push(e));
  const parked = { x: p.x, z: p.z, bike };
  expect(fall.start(bike, p, wall)).toBe(true);
  let speed = 0;
  for (let i = 0; i < hz * 4; i++) {
    const { x, z } = p;
    fall.step(p, 1 / hz);
    expect(wall.positionOpen(p)).toBe(true);
    speed = Math.max(speed, hz * Math.hypot(x - p.x, z - p.z));
  }
  expect(speed).toBeLessThan(9);
  expect(event.map((e) => e.kind)).toEqual(['bike', 'slide']);
  expect(Math.abs(p.x)).toBeGreaterThan(2.4);
  expect(fall.active).toBe(false);
  expect(Math.abs(bike.fallen)).toBeGreaterThan(1.28);
  expect(canRemount(wall, flat, { x: 0.7, z: 0 }, parked)).toBe(true);
  expect(p.velocity).toBe(0);
});

it('avoids the closed side and never ejects across a ledge or through a narrow gap', () => {
  const bike = cycleMotion(0);
  bike.impact = 10;
  const p = origin(0);
  const nav = { positionOpen: (q: Point) => wall.positionOpen(q) && q.x > -0.23 };
  const cliff = (x: number) => (x > 2.42 ? 3 : 0);
  const path = planFall(p, bike, nav, cliff)!;
  expect(path.bikeSide).toBe(1);
  for (let t = 0; t < path.duration; t += 0.017) {
    const q = fallFrame(path, t);
    expect(nav.positionOpen(q)).toBe(true);
    expect(cliff(q.x)).toBe(0);
  }
  const corner = planFall(p, bike, { positionOpen: (q) => Math.hypot(q.x, q.z) < 0.25 }, flat)!;
  expect(corner.length).toBe(0);
  expect(corner.tumble).toBe(false);
});

it('poses both a hands-first fall and a shoulder roll on the actual player skeleton', async () => {
  const loader = new GLTFLoader();
  loader.register(() => ({ name: 'GeometryOnly', loadTexture: async () => new T.Texture() }));
  const { scene, animations } = await loader.parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Survivor.glb')).buffer,
    '',
  );
  const root = new T.Group();
  scene.scale.setScalar(0.54 * 1.019);
  root.add(scene);
  const mixer = new T.AnimationMixer(scene);
  mixer.clipAction(animations.find((c) => c.name === 'Idle')!).play();
  mixer.update(0);
  root.updateMatrixWorld(true);
  const rig = activityPose(scene, root);
  for (const speed of [4.6, 10]) {
    const bike = cycleMotion(0);
    bike.impact = speed;
    const path = planFall(origin(0), bike, wall, flat)!;
    expect(path.tumble).toBe(speed > 5);
    let inverted = false;
    for (let t = 0; t < path.duration; t += 1 / 30) {
      const f = fallFrame(path, t);
      rig.restore();
      mixer.update(1 / 30);
      root.rotation.set(f.tilt, Math.PI + f.facing, f.roll, 'YXZ');
      root.position.set(f.x, f.hip, f.z).sub(new T.Vector3(0, 0.789, 0).applyQuaternion(root.quaternion));
      root.updateMatrixWorld(true);
      rig.apply(f.pose);
      root.updateMatrixWorld(true);
      const height = (name: string) => scene.getObjectByName(name)!.matrixWorld.elements[13];
      if (height('head') < height('waist')) inverted = true;
      for (const name of ['ikfootL', 'ikfootR', 'head', 'armloL', 'armloR', 'ikhandL', 'ikhandR'])
        expect(Number.isFinite(height(name))).toBe(true);
    }
    expect(inverted).toBe(speed > 5);
    const final = fallFrame(path, path.duration);
    expect(final.pose.weight).toBe(0);
    expect(Math.cos(final.tilt)).toBeCloseTo(1);
    expect(final.hip).toBeCloseTo(0.789);
  }
});

it('reports one hard contact, absorbs it on the suspension and permits reversing out', () => {
  const car = parkedCar(new T.Scene(), flat);
  const p = { ...origin(0), x: 966.463, z: -152.733, yaw: -1.151 };
  const nav = new WalkGrid({ x0: 944, z0: -178, width: 64, height: 64, step: 1 }, new Uint8Array(512).fill(255), []);
  const start = car.root.position.clone(),
    yaw = car.root.rotation.y;
  const along = (q: Point) => (q.x - start.x) * Math.cos(yaw) - (q.z - start.z) * Math.sin(yaw);
  const events: Impact[] = [];
  const road = { traffic: () => [], service: { covers: (q: Point) => along(q) > 17 } };
  expect(car.prompt(p, nav, road)?.target).toBe(car.root);
  car.action(p);
  const body = car.root.children[0] as T.Mesh;
  const shell = body.geometry;
  let pitch = 0;
  for (let i = 0; i < 60 * 10; i++) {
    car.step(p, gas, nav, road, 1 / 60);
    const event = car.takeImpact();
    if (event) events.push(event);
    if (events.length) pitch = Math.max(pitch, Math.abs(body.rotation.z));
  }
  expect(events).toHaveLength(1);
  expect(events[0].kind).toBe('car');
  expect(events[0].power).toBeGreaterThan(0.4);
  expect(along(events[0])).toBeCloseTo(17, 0);
  expect(body.geometry).not.toBe(shell);
  expect(pitch).toBeGreaterThan(0.027);
  expect(p.velocity).toBe(0);
  const stopped = along(car.root.position);
  for (let i = 0; i < 55; i++) car.step(p, { ...gas, forward: -1 }, nav, road, 1 / 60);
  expect(along(car.root.position)).toBeLessThan(stopped - 1);
  car.dispose();
});

it.each([1, 3])('keeps shell damage local and bounded on vehicle %i', (slot) => {
  const a = estate(flat, slot),
    b = estate(flat, slot);
  const original = b.body.geometry;
  expect(a.body.geometry).toBe(original);
  for (let i = 0; i < 4; i++) a.dent(2.18, 0.52, 0.9);
  expect(b.body.geometry).toBe(original);
  const after = a.body.geometry.getAttribute('position'),
    before = original.getAttribute('position');
  let dent = 0,
    rear = 0;
  for (let i = 0; i < after.count; i++) {
    const dx = before.getX(i) - after.getX(i);
    dent = Math.max(dent, dx);
    if (before.getX(i) < 0) rear = Math.max(rear, Math.abs(dx));
  }
  expect(dent).toBeGreaterThan(0.24);
  expect(dent).toBeLessThan(0.47);
  expect(rear).toBe(0);
  a.dispose();
  b.dispose();
});

it('recycles debris across bursts, fades the dust and releases the effect meshes', () => {
  const scene = new T.Scene(),
    fx = impactEffects(scene, flat);
  for (let i = 0; i < 8; i++) fx.emit({ kind: 'car', power: 1, yaw: 0, x: 3, z: -2 }, false);
  fx.update(0.025);
  const shards = scene.children[0] as T.InstancedMesh;
  expect(shards.count).toBeLessThanOrEqual(shards.instanceMatrix.count);
  expect(shards.visible).toBe(true);
  for (let i = 0; i < 140; i++) fx.update(1 / 60);
  expect(scene.children.every((o) => !o.visible)).toBe(true);
  fx.dispose();
  expect(scene.children).toHaveLength(0);
});

it('interpolates a fall through the stationary recovery and drops it on return to walking', () => {
  const base = { x: 1, y: 0, z: 0, yaw: 0, speed: 0, jacket: 0, mode: 'walk' };
  for (const bad of [[NaN, 0.8, 1], [0, 2, 1], [-0.1, 0.8, 1], [0.5, 0.9, 4], [0.5, 0.7], {}, null]) {
    expect(readPose({ ...base, fall: bad })?.fall).toBeUndefined();
  }
  expect(readPose({ ...base, mode: 'ride', fall: [0.5, 0.8, 1] })?.fall).toBeUndefined();
  const start = readPose({ ...base, fall: [1.4, -0.78, 1], tick: 1400 })!;
  const end = readPose({ ...base, fall: [1.5, -0.78, 1], tick: 1500 })!;
  const draw = remoteMotion(start);
  const samples = Array.from({ length: 24 }, () => draw(end, 1 / 60).pose.fall?.[0]);
  expect(samples.some((t) => t !== undefined && t > 1.4 && t < 1.5)).toBe(true);
  expect(samples.at(-1)).toBe(1.5);
  const walk = readPose({ ...base, tick: 1600 })!;
  for (let i = 0; i < 24; i++) draw(walk, 1 / 60);
  expect(draw(walk, 0).pose.fall).toBeUndefined();
});
