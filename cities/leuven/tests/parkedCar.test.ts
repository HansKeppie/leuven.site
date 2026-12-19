import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { WalkGrid, type Explorer } from '../../../shared/game.ts';
import { activityPose } from '../../../web/src/game/activityPose.ts';
import { fitWrists } from '../../../web/src/game/survivorRun.ts';
import { outfit } from '../../../web/src/game/outfits.ts';
import { carPose, seated, stance } from '../../../web/src/game/carPose.ts';
import { parkedCar } from '../../../web/src/game/parkedCar.ts';
import { hinge, hub, radius, column, outside, pull } from '../../../web/src/game/estate.ts';
import { playableGrid } from './playableGrid.ts';

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const up = v(0, 1, 0);
const nav = playableGrid();
const road = { traffic: () => [], service: { covers: () => false } };
const player = (): Explorer => ({ x: 966.463, z: -152.733, yaw: -1.151, pitch: 0, riding: false, velocity: 0 });

it.each([15, 120])('gets in, takes a turn, reverses and parks on clear ground at %i Hz', (hz) => {
  const scene = new T.Scene(),
    p = player();
  const floor = (x: number, z: number) => 29 + (x - 967.821) * 0.084 + (z + 151.85) * 0.027;
  const car = parkedCar(scene, floor);
  const { root } = car;
  const start = root.position.clone(),
    heading = root.rotation.y;
  const door = root.getObjectByName('Driver door')!,
    front = root.getObjectByName('Front left')!,
    rear = root.getObjectByName('Rear right')!;
  const record = () => root.worldToLocal(v(p.x, floor(p.x, p.z), p.z));
  const move = (seconds: number, forward = 0, strafe = 0) => {
    for (let i = 0; i < Math.round(seconds * hz); i++)
      car.step(p, { ...p, forward, strafe, sprint: false }, nav, road, 1 / hz);
  };
  expect(car.prompt(p, nav, road)?.label).toBe('Drive car (E)');
  expect(car.prompt({ ...p, z: p.z + 3 }, nav, road)).toBeUndefined();
  car.action(p);
  expect(car.active).toBe(false);
  expect(car.prompt(p, nav, road)?.target).toBe(root);
  car.action(p);
  move(2.1, 1, -1);
  expect(door.rotation.y).toBeLessThan(-1);
  expect(root.position.distanceTo(start)).toBeLessThan(1e-9);
  move(2.9);
  expect(car.driving).toBe(true);
  expect(door.rotation.y).toBeCloseTo(0, 5);
  expect(record().z).toBeCloseTo(hub.z, 2);
  move(1.33, 1, -1);
  expect(root.rotation.y - heading).toBeGreaterThan(0.57);
  expect(front.rotation.y).toBeGreaterThan(root.getObjectByName('Front right')!.rotation.y);
  expect(car.prompt(p, nav, road)).toBeUndefined();
  car.brake();
  move(1);
  const spin = rear.rotation.z;
  expect(spin).toBeLessThan(-10);
  expect(p.velocity).toBe(0);
  move(0.72, -1);
  car.brake();
  move(0.75);
  expect(rear.rotation.z).toBeGreaterThan(spin + 2);
  expect(p.velocity).toBe(0);
  const blocked = { ...road, service: { covers: () => true } };
  expect(car.prompt(p, nav, blocked)?.blocked).toBe(true);
  expect(car.prompt(p, nav, road)?.label).toBe('Park and exit (E)');
  car.action(p);
  move(2.5);
  expect(door.rotation.y).toBeLessThan(-1);
  move(2.1);
  expect(car.active).toBe(false);
  expect(nav.positionOpen(p)).toBe(true);
  expect(car.blocks(p, 'walking')).toBe(false);
  expect(record().z).toBeCloseTo(stance.z, 3);
  expect(car.finder.ready).toBe(true);
  expect(car.finder.marker).toMatchObject({ x: p.x, z: p.z });
  expect(root.getObjectByName('Rear right')).toBe(rear);
  expect(car.prompt(p, nav, road)?.label).toBe('Drive car (E)');
  car.action(p);
  move(5);
  expect(car.driving).toBe(true);
  expect(car.finder.ready).toBe(false);
  car.dispose();
  expect(scene.children).toHaveLength(0);
});

it('stops a front corner at a fixture even when the centre line is open', () => {
  const car = parkedCar(new T.Scene(), () => 0);
  const p = player();
  const fixture = car.root.localToWorld(v(5, 0, 0.87));
  const nav = new WalkGrid({ x0: 944, z0: -178, width: 64, height: 64, step: 1 }, new Uint8Array(512).fill(255), [
    { ...fixture, radius: 0.1, parts: [] },
  ]);
  const start = car.root.position.clone();
  expect(car.prompt(p, nav, road)?.target).toBe(car.root);
  car.action(p);
  for (let i = 0; i < 135; i++) car.step(p, { ...p, forward: 1, strafe: 0, sprint: false }, nav, road, 1 / 15);
  expect(car.root.position.distanceTo(start)).toBeGreaterThan(2.25);
  expect(car.root.position.distanceTo(start)).toBeLessThan(2.49);
  expect(p.velocity).toBe(0);
  car.dispose();
});

it('tracks the moving door and rim with the actual runner, shoes and backpack', async () => {
  const loader = new GLTFLoader();
  loader.register(() => ({ name: 'GeometryOnly', loadTexture: async () => new T.Texture() }));
  const { scene, animations } = await loader.parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Survivor.glb')).buffer,
    '',
  );
  const owner = new T.Group();
  owner.add(scene);
  scene.scale.setScalar(0.54 * 1.019);
  const mixer = new T.AnimationMixer(scene);
  mixer.clipAction(animations.find((c) => c.name === 'Idle')!).play();
  mixer.update(0);
  owner.updateMatrixWorld(true);
  const rig = activityPose(scene, owner),
    settle = fitWrists(scene);
  outfit(scene, 3, 1.019);
  const bone = (name: string) => scene.getObjectByName(name)!;
  const mesh = (name: string) => bone(name) as T.Mesh;
  const hands = mesh('Hands');
  const grips = ['L', 'R'].map((side, i) => {
    const arm = bone('armlo' + side);
    const palm = new T.Vector3();
    let count = 0;
    for (let j = 0; j < hands.geometry.attributes.position.count; j++) {
      const point = hands.localToWorld(hands.getVertexPosition(j, new T.Vector3()));
      if (point.x < 0 === !!i) {
        palm.add(point);
        count++;
      }
    }
    arm.worldToLocal(palm.divideScalar(count));
    return {
      hand: () => arm.localToWorld(palm.clone()),
      ankle: () => bone('ikfoot' + side).getWorldPosition(new T.Vector3()),
    };
  });
  const point = new T.Vector3(),
    panel = new T.Vector3();
  let handError = 0,
    plantError = 0,
    headroom = Infinity,
    seatGap = Infinity;
  for (let i = 6; i < 111; i++) {
    const t = i / 20,
      steer = t < seated ? 0 : 0.78 * Math.sin(6 * (t - seated));
    const { pose, turn, place, angle } = carPose(t, steer, (x, z) => (z < -1.11 ? 0.065 : 0));
    owner.position.copy(place);
    owner.quaternion.copy(turn);
    rig.restore();
    rig.apply(pose);
    settle();
    owner.updateMatrixWorld(true);
    for (const [index, { hand, ankle }] of grips.entries()) {
      const left = !index;
      const grip = v(0, 0, left ? -radius : radius)
        .applyAxisAngle(column, steer)
        .add(hub);
      const touch = (p: T.Vector3) => p.clone().sub(hinge).applyAxisAngle(up, angle).add(hinge);
      if (t >= (left ? 4.37 : 2.67)) handError = Math.max(handError, hand().distanceTo(grip));
      if (left ? t >= 3.16 && t <= 4 : t >= 0.55 && t <= 0.765)
        handError = Math.max(handError, hand().distanceTo(touch(left ? pull : outside)));
      if (left ? t >= 1.89 && t <= 2.6 : t >= 1.46 && t <= 1.87)
        plantError = Math.max(
          plantError,
          ankle().distanceTo(left ? v(-0.112, 0.103, -1.25) : v(-0.235, 0.103, -1.164)),
        );
    }
    // Sample the deformed outfit, including both moving arms and shoes,
    // in the actual swept panel frame and in the fixed cabin frame.
    for (const name of [
      'CanvasCourtShoes',
      'manpants',
      'shirt',
      'Hands',
      'RunnerPortrait3',
      'RunnerPortrait3_Hair',
      'bag',
    ]) {
      const part = mesh(name);
      for (let j = 0; j < part.geometry.attributes.position.count; j += 11) {
        part.getVertexPosition(j, point).applyMatrix4(part.matrixWorld);
        const { x, y, z } = point;
        if (z > -0.767) headroom = Math.min(headroom, 1.63 - y);
        if (z > -0.68 && z < -0.18 && x > -0.45 && x < -0.008 && y > 0.3) seatGap = Math.min(seatGap, y - 0.451);
        if (z > -0.89 && z < -0.82 && y < 0.279) throw Error(name + ' crossed the sill at ' + t);
        if (z > -0.68 && z < -0.18 && y > 0.44 && y < 1.135 && x < -0.478 - 0.13 * (y - 0.776))
          throw Error(name + ' crossed the seat back at ' + t);
        panel.copy(point).sub(hinge).applyAxisAngle(up, -angle).add(hinge);
        if (panel.x < -0.568 || panel.x > 0.831) continue;
        if (panel.z < -0.79 && panel.z > -0.89 && y > 0.289 && y < 0.89)
          throw Error(name + ' crossed the door at ' + t);
        if (y > 0.894 && y < 1.628 && Math.abs(panel.z + 0.855 - 0.15 * (y - 0.895)) < 0.012)
          throw Error(name + ' crossed the glass at ' + t);
      }
    }
  }
  expect(handError).toBeLessThan(0.006);
  expect(plantError).toBeLessThan(0.002);
  expect(headroom).toBeGreaterThan(0.025);
  expect(seatGap).toBeGreaterThan(-0.004);
  expect(seatGap).toBeLessThan(0.03);
}, 20000);

it.each([15, 30, 60])('can back out with one foot over the sill at %i Hz', (hz) => {
  const car = parkedCar(new T.Scene(), (x, z) => 29 + (x - 967.821) * 0.084 + (z + 151.85) * 0.027);
  const p = player();
  const door = car.root.getObjectByName('Driver door')!;
  const tick = () => car.step(p, { ...p, forward: 0, strafe: 0, sprint: false }, nav, road, 1 / hz);
  try {
    expect(car.prompt(p, nav, road)?.label).toBe('Drive car (E)');
    car.action(p);
    for (let i = 0; i < 2.6 * hz; i++) tick();
    expect(car.prompt(p, nav, road)?.label).toBe('Cancel (E)');
    expect(door.rotation.y).toBeLessThan(-1);
    car.action(p);
    expect(car.status).toBe('Stepping back');
    expect(car.prompt(p, nav, road)).toBeUndefined();
    for (let i = 0; i < 3 * hz; i++) tick();
    expect(car.active).toBe(false);
    expect(door.rotation.y).toBe(0);
    expect(car.finder.ready).toBe(false);
    expect(car.prompt(p, nav, road)?.label).toBe('Drive car (E)');
    expect(nav.positionOpen(p)).toBe(true);
    expect(car.blocks(p, 'walking')).toBe(false);
  } finally {
    car.dispose();
  }
});
