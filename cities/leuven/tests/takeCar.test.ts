import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { type Explorer } from '../../../shared/game.ts';
import { activityPose } from '../../../web/src/game/activityPose.ts';
import { fitWrists } from '../../../web/src/game/survivorRun.ts';
import { outfit } from '../../../web/src/game/outfits.ts';
import { parkedCar } from '../../../web/src/game/parkedCar.ts';
import { actionPress } from '../../../web/src/game/actionPress.ts';
import { trafficCar } from '../../../web/src/game/trafficCar.ts';
import { takeCarPose } from '../../../web/src/game/takeCar.ts';
import { van } from '../../../web/src/game/van.ts';
import { takeVanPose } from '../../../web/src/game/vanPose.ts';
import { hinge, column } from '../../../web/src/game/estate.ts';
import { tyreRadius } from '../../../web/src/game/livingVehicles.ts';
import { playableGrid } from './playableGrid.ts';

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const nav = playableGrid();

// No web loader in the controller tests. Exercise both real skinned
// models, their clothing and the inverse kinematics separately below.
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

it('cancels a held touch when another car reaches the same position with the same prompt', () => {
  const scene = new T.Scene();
  const floor = () => 29;
  const drive = parkedCar(scene, floor);
  const p: Explorer = { x: 832.25, z: -109.5, yaw: -1.571, pitch: 0, riding: false, velocity: 0 };
  const button = Object.assign(new EventTarget(), { textContent: '', hidden: false, disabled: false });
  const update = actionPress(button as unknown as HTMLButtonElement);
  const event = (type: string) =>
    button.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pointerType: 'touch', pointerId: 7 }));
  for (const slot of [0, 1]) {
    const occupied = trafficCar(slot, floor, vi.fn());
    const { car } = occupied;
    car.update(832, -108, 0);
    occupied.seat(0.1);
    const actors = new Set([{ kind: 'driving', root: car.root, occupied }]);
    const offer = drive.prompt(p, nav, { traffic: () => actors, service: { covers: () => false } });
    expect(offer?.target).toBe(car.root);
    expect(offer?.label).toBe('Take car (E)');
    button.textContent = offer!.label;
    update(offer!.target);
    if (slot === 0) event('pointerdown');
  }
  expect(event('click')).toBe(false);
  drive.dispose();
});

it.each([15, 120])(
  'hands over the actual traffic chassis at %i Hz, stopped and rolling',
  (hz) => {
    const dt = 1 / hz;
    for (const slot of [0, 1, 2, 3])
      for (const speed of [0, 1.9]) {
        const high = slot === 3;
        const scene = new T.Scene();
        const floor = (x: number, z: number) => 29 + (x - 832) * 0.088 + (z + 108) * 0.016;
        const drive = parkedCar(scene, floor);
        const station = drive.root;
        const p: Explorer = { x: 832.25, z: -109.5, yaw: -1.571, pitch: 0, riding: false, velocity: 0 };
        const claim = vi.fn(() => actors.delete(a));
        const occupied = trafficCar(slot, floor, claim);
        const { driver, car } = occupied;
        const { root, body, door } = car;
        const a = { kind: 'driving', root, occupied };
        const actors = new Set([a]);
        const road = { traffic: () => actors, service: { covers: () => false } };
        const tyre = root.getObjectByName('Front right')!;
        scene.add(root);
        car.update(831, -108, 0);
        car.update(832 - dt * speed, -108, 0.14);
        occupied.seat(dt);
        expect(drive.prompt(p, nav, road)).toBeUndefined();
        car.update(832, -108, dt);
        occupied.seat(dt);
        const position = root.position.clone();
        const wheel = tyre.rotation.z;
        const head = driver.root.getWorldPosition(new T.Vector3());
        expect(wheel).toBeLessThan(-2);
        expect(drive.prompt({ ...p, z: -106.55 }, nav, road)).toBeUndefined();
        const offer = drive.prompt(p, nav, road);
        expect(offer?.label).toBe(high ? 'Take van (E)' : 'Take car (E)');
        expect(offer?.marker?.body).toBe(occupied.car.body);
        expect(offer?.marker?.slot).toBe(slot);
        drive.action(p);
        expect(claim).toHaveBeenCalledTimes(1);
        expect(actors.size).toBe(0);
        expect(drive.root).toBe(root);
        expect(tyre.rotation.z).toBe(wheel);
        expect(position.distanceTo(root.position)).toBeLessThan(1e-8);
        expect(head.distanceTo(driver.root.position)).toBeLessThan(1e-8);
        const go = (seconds: number, forward = 0) => {
          for (let i = 0; i < Math.round(hz * seconds); i++)
            drive.step(p, { ...p, forward, sprint: false, strafe: 0 }, nav, road, dt);
        };
        go(1);
        const travel = root.position.distanceTo(position);
        expect(root.position.x - 832).toBeCloseTo((speed * speed) / 12, 4);
        expect((wheel - tyre.rotation.z) * tyreRadius).toBeCloseTo(travel, 3);
        const latched = tyre.rotation.z;
        go(high ? 2.2 : 1.63, 1);
        expect(door.rotation.y).toBeCloseTo(high ? -1.075 : -1.02, 4);
        expect(body.worldToLocal(driver.root.position.clone()).z).toBeLessThan(-0.535);
        go(3.1, 1);
        const recovered = driver.root.position.clone();
        expect(body.worldToLocal(recovered.clone()).z).toBeCloseTo(high ? -2.973 : -2.834, 1);
        expect(tyre.rotation.z).toBe(latched);
        go(high ? 3.63 : 2.84);
        expect(drive.kind).toBe(high ? 'van' : 'car');
        expect(drive.driving).toBe(true);
        expect(door.rotation.y).toBeCloseTo(0, 5);
        expect(drive.blocks({ x: 832, z: -110.86 }, 'driving', Math.PI)).toBe(true); // motorist
        expect(drive.blocks({ x: 835.7, z: -110.86 }, 'driving', Math.PI)).toBe(false); // adjacent lane
        go(1.55, 1);
        expect(root.position.x).toBeGreaterThan(836.8);
        expect(tyre.rotation.z).toBeLessThan(latched - 14);
        expect(root.getObjectByName('Front right')).toBe(tyre);
        expect(driver.root.position.distanceTo(recovered)).toBeLessThan(1e-8);
        expect(driver.root.parent).toBe(scene);
        expect(station.parent).toBe(scene);
        drive.brake();
        go(0.94);
        expect(drive.prompt(p, nav, road)?.label).toBe('Park and exit (E)');
        expect(drive.blocks({ x: root.position.x + 2.67, z: -108 }, 'walking')).toBe(high);
        expect(drive.blocks({ x: root.position.x, z: -109.34 }, 'walking')).toBe(high);
        const obstacle = { traffic: road.traffic, service: { covers: ({ z }: { z: number }) => z < -110.26 } };
        expect(!!drive.prompt(p, nav, obstacle)?.blocked).toBe(high);
        drive.action(p);
        go(high ? 5.55 : 4.62);
        expect(drive.active).toBe(false);
        expect(drive.prompt(p, nav, road)?.label).toBe(high ? 'Drive van (E)' : 'Drive car (E)');
        drive.dispose();
        expect(scene.children.length).toBe(0);
      }
  },
  20000,
);

async function actor(seed: number, high = false) {
  const loader = new GLTFLoader();
  loader.register(() => ({ name: 'GeometryOnly', loadTexture: async () => new T.Texture() }));
  const { scene, animations } = await loader.parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Survivor.glb')).buffer,
    '',
  );
  const owner = new T.Group();
  scene.scale.setScalar(0.54 * 1.019);
  owner.add(scene);
  const mixer = new T.AnimationMixer(scene);
  mixer.clipAction(animations.find((c) => c.name === 'Idle')!).play();
  mixer.update(0);
  owner.updateMatrixWorld(true);
  const rig = activityPose(scene, owner),
    settle = fitWrists(scene);
  outfit(scene, seed, 1.019);
  const node = (name: string) => scene.getObjectByName(name)!;
  const mesh = (name: string) => node(name) as T.Mesh;
  const portrait = 'RunnerPortrait' + (seed % 4);
  const parts = ['manpants', 'shirt', 'Hands', 'CanvasCourtShoes', portrait, portrait + '_Hair', 'bag', 'hair', 'cap']
    .map(mesh)
    .filter(Boolean);
  const grip = ['L', 'R'].map((side, i) => {
    const hands = mesh('Hands');
    const palm = new T.Vector3(),
      arm = node('armlo' + side);
    let count = 0;
    for (let j = 0; j < hands.geometry.attributes.position.count; j++) {
      const point = hands.localToWorld(hands.getVertexPosition(j, new T.Vector3()));
      if (point.x < 0 === !!i) {
        palm.add(point);
        count++;
      }
    }
    arm.worldToLocal(palm.divideScalar(count));
    return () => arm.localToWorld(palm.clone());
  });
  const point = new T.Vector3(),
    panel = new T.Vector3(),
    up = v(0, 1, 0);
  return (pose: ReturnType<typeof takeCarPose>['player'], angle: number, t: number, drop: number) => {
    owner.position.copy(pose.place);
    owner.quaternion.copy(pose.turn);
    rig.restore();
    rig.apply(pose.pose);
    settle();
    owner.updateMatrixWorld(true);
    for (const part of parts)
      for (let i = 0; i < part.geometry.attributes.position.count; i += 9) {
        part.getVertexPosition(i, point).applyMatrix4(part.matrixWorld);
        const { x, y, z } = point;
        const fail = (body: string) => {
          throw Error(seed + ' ' + part.name + ' crossed ' + body + ' at ' + t + ' ' + point.toArray());
        };
        if (high) {
          if (z > -0.877 && y > 2.005) fail('headlining');
          if (z > -0.941 && x < -0.352 && y > 0.274) fail('bulkhead');
          if (z > -0.71 && z < -0.18 && x > -0.124 && x < 0.33 && y > 0.544 && y < van.seat - 0.005) fail('cushion');
          if (z > -0.71 && z < -0.18 && y > van.seat && y < 1.53 && x < -0.147 - 0.126 * (y - 1.026)) fail('backrest');
          if (z > -0.884 && y < van.deck - 0.004) fail('raised floor');
          if (z > -1.11 && z < -0.816 && y < van.step - 0.003 && x > -0.2 && x < 0.99) fail('running board');
          if (x > 0.948 && y > 0.804 && y < 1.142 && z > -0.83) fail('dashboard');
          panel.copy(point).sub(van.hinge).applyAxisAngle(up, -angle).add(van.hinge);
          if (panel.x < -0.349 || panel.x > 1.246) continue;
          if (panel.z < -0.819 && panel.z > -0.952 && y > 0.403 && y < 1.11) fail('door');
          if (
            y > 1.11 &&
            y < 2.011 &&
            panel.x < 1.21 - 0.25 * (y - 1.102) &&
            Math.abs(panel.z + 0.916 - (y - 1.102) * 0.0767) < 0.015
          )
            fail('glass');
          continue;
        }
        if (z > -0.767 && y > 1.63 - drop) fail('roof');
        if (z > -0.89 && z < -0.82 && y < 0.279) fail('sill');
        if (z > -0.68 && z < -0.18 && x > -0.45 && x < -0.008 && y > 0.3 && y < 0.446 - drop) fail('seat');
        if (z > -0.68 && z < -0.18 && y > 0.44 && y < 1.135 && x < -0.478 - 0.13 * (y - 0.776)) fail('seat back');
        panel.copy(point).sub(hinge).applyAxisAngle(up, -angle).add(hinge);
        if (panel.x < -0.568 || panel.x > 0.831) continue;
        if (panel.z < -0.79 && panel.z > -0.89 && y > 0.289 && y < 0.89) fail('door');
        if (y > 0.894 && y < 1.628 - drop && Math.abs(panel.z + 0.855 - 0.15 * (y - 0.895)) < 0.012) fail('glass');
      }
    return {
      hands: grip.map((p) => p()),
      elbows: ['L', 'R'].map((s) => node('armlo' + s).getWorldPosition(new T.Vector3())),
      feet: ['L', 'R'].map((s) => node('ikfoot' + s).getWorldPosition(new T.Vector3())),
      head: node('head').getWorldPosition(new T.Vector3()),
    };
  };
}

it('keeps both figures clear of the cabin while they pull, brace and exchange places', async () => {
  const player = await actor(3);
  for (const [slot, seed] of [6, 9, 13].entries()) {
    const driver = await actor(seed);
    const drop = [0.012, 0, 0.025][slot];
    const ground = (x: number, z: number) => (z < -2.35 ? 0.026 : 0);
    let error = 0,
      gap = Infinity,
      plant = 0,
      heads = Infinity;
    let previous: T.Vector3[] = [];
    for (let i = 6; i <= 155; i++) {
      const t = i / 20;
      const pair = takeCarPose(t, 0, ground, drop);
      const a = player(pair.player, pair.player.angle, t, drop);
      if (t > 4.67) continue;
      const b = driver(pair.driver, pair.player.angle, t, drop);
      heads = Math.min(heads, a.head.distanceTo(b.head));
      const elbows = [...a.elbows, ...b.elbows];
      if (t >= 1.5 && t <= 4.36)
        for (const [j, point] of elbows.entries()) expect(point.distanceTo(previous[j])).toBeLessThan(0.235);
      previous = elbows;
      if (t >= 1.85 && t <= 2.9) {
        const distance = a.hands[1].distanceTo(b.hands[0]);
        gap = Math.min(gap, distance);
        error = Math.max(error, distance);
      }
      if (t >= 2.08 && t <= 3.94) plant = Math.max(plant, a.feet[1].distanceTo(v(-0.718, 0.038, -1.566)));
      if (t >= 2.94 && t <= 3.41) plant = Math.max(plant, b.feet[1].distanceTo(v(-0.235, 0.038, -1.164)));
      if (t >= 3.45 && t <= 3.94) plant = Math.max(plant, b.feet[0].distanceTo(v(-0.513, 0.038, -2.041)));
      if (t >= 4 && t <= 4.42) plant = Math.max(plant, b.feet[1].distanceTo(v(-0.286, 0.064, -2.794)));
    }
    expect(plant).toBeLessThan(0.003);
    expect(gap).toBeGreaterThan(0.067);
    expect(error).toBeLessThan(0.085);
    expect(heads).toBeGreaterThan(0.39);
  }
}, 20000);

it('plants each shoe on the van tread, uses the grab rail and clears the high sill on the way in and out', async () => {
  const player = await actor(3, true),
    driver = await actor(4, true);
  const ground = (x: number, z: number) => (z < -2.3 ? 0.045 : 0);
  const tread = v(0.348, van.step + 0.043, -1.039);
  const road = v(0.234, 0.038, -1.386);
  for (let i = 12; i <= 317; i++) {
    const t = i / 40;
    const turn = t > 7.645 ? 0.785 * Math.sin((t - 7.645) * 21) : 0;
    const pair = takeVanPose(t, turn, ground);
    const a = player(pair.player, pair.player.angle, t, 0);
    if (t >= 1.8 && t <= 3.35) {
      const b = driver(pair.driver, pair.player.angle, t, 0);
      expect(a.head.distanceTo(b.head)).toBeGreaterThan(0.39);
      if (t <= 2.87) expect(a.hands[1].distanceTo(b.hands[0])).toBeCloseTo(0.076, 2);
      if (t >= 2.46 && t <= 2.65) {
        expect(b.feet[1].distanceTo(tread)).toBeLessThan(0.003);
        expect(b.hands[1].distanceTo(van.rail)).toBeLessThan(0.004);
      }
      if (t >= 2.73 && t <= 2.96) expect(b.feet[0].distanceTo(road)).toBeLessThan(0.003);
    } else if (t < 4.64) driver(pair.driver, pair.player.angle, t, 0);
    if (t >= 5.12 && t <= 5.51) expect(a.feet[0].distanceTo(road)).toBeLessThan(0.003);
    if (t >= 5.46 && t <= 5.75) {
      expect(a.feet[1].distanceTo(tread)).toBeLessThan(0.003);
      expect(a.hands[1].distanceTo(van.rail)).toBeLessThan(0.004);
    }
    const handle = t >= 0.54 && t <= 0.71 ? van.latch : t >= 6.5 && t <= 7.2 ? van.pull : undefined;
    if (handle) {
      const moving = handle
        .clone()
        .sub(van.hinge)
        .applyAxisAngle(v(0, 1, 0), pair.player.angle)
        .add(van.hinge);
      expect(a.hands[Number(handle === van.latch)].distanceTo(moving)).toBeLessThan(0.004);
    }
    if (t >= 7.61)
      for (const [i, s] of [1, -1].entries()) {
        const grip = v(0, 0, -s * van.rim)
          .applyAxisAngle(column, turn)
          .add(van.hub);
        expect(a.hands[i].distanceTo(grip)).toBeLessThan(0.004);
        expect(a.feet[i].y).toBeCloseTo(van.deck + 0.046, 3);
      }
  }
}, 20000);

it.each([15, 120])('holds the outer corner clear through a tight van turn at %i Hz', (hz) => {
  const scene = new T.Scene();
  const floor = () => 0;
  const drive = parkedCar(scene, floor);
  const p: Explorer = { x: 832, z: -109.5, yaw: -Math.PI / 2, pitch: 0, riding: false, velocity: 0 };
  const occupied = trafficCar(3, floor, () => traffic.delete(actor));
  const { root } = occupied.car;
  scene.add(root);
  occupied.car.update(832, -108, 0);
  const actor = { kind: 'driving', root, occupied };
  const traffic = new Set([actor]);
  // The obstacle lies on the outer bumper's swept arc. The centre
  // line and a compact car's front corner both leave it clear.
  const obstacle = v(837.25, 0, -109.59);
  const road = {
    traffic: () => traffic,
    service: { covers: ({ x, z }: { x: number; z: number }) => Math.hypot(x - obstacle.x, z - obstacle.z) < 0.155 },
  };
  expect(drive.prompt(p, nav, road)?.label).toBe('Take van (E)');
  drive.action(p);
  const move = (seconds: number, forward: number) => {
    for (let i = 0; i < Math.round(seconds * hz); i++)
      drive.step(p, { ...p, forward, strafe: -1, sprint: false }, nav, road, 1 / hz);
  };
  move(10.2, 0);
  move(1.9, 1);
  expect(p.velocity).toBe(0);
  expect(root.rotation.y).toBeGreaterThan(0.44);
  expect(root.rotation.y).toBeLessThan(0.51);
  const corner = root.localToWorld(v(van.halfLength, 0, van.halfWidth));
  expect(corner.distanceTo(obstacle)).toBeGreaterThanOrEqual(0.155);
  expect(corner.distanceTo(obstacle)).toBeLessThan(0.172);
  expect(root.position.distanceTo(obstacle)).toBeGreaterThan(2.7);
  move(0.9, -1);
  expect(root.rotation.y).toBeLessThan(0.2);
  expect(p.velocity).toBeLessThan(-2);
  drive.dispose();
});

it.each([15, 60])('discards the van press when a blocked door leaves a bicycle available at %i Hz', (hz) => {
  const floor = () => 29;
  const drive = parkedCar(new T.Scene(), floor);
  const p: Explorer = { x: 832, z: -109.5, yaw: -1.571, pitch: 0, riding: false, velocity: 0 };
  const button = Object.assign(new EventTarget(), { textContent: '', hidden: false, disabled: false });
  const update = actionPress(button as unknown as HTMLButtonElement);
  const event = (type: string) =>
    button.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), { pointerType: 'touch', pointerId: 7 }));
  const occupied = trafficCar(3, floor, vi.fn());
  occupied.car.update(832, -108, 0);
  occupied.seat(1 / hz);
  const bike = new T.Group();
  const traffic = [{ kind: 'driving', root: occupied.car.root, occupied }];
  const select = (blocked: boolean) => {
    const offer = drive.prompt(p, nav, { traffic: () => traffic, service: { covers: () => blocked } });
    button.textContent = offer?.label ?? 'Take bicycle (E)';
    update(offer?.target ?? bike);
  };
  select(false);
  expect(button.textContent).toBe('Take van (E)');
  event('pointerdown');
  select(true);
  expect(button.textContent).toBe('Take bicycle (E)');
  expect(event('click')).toBe(false);
  event('pointerdown');
  select(true);
  expect(event('click')).toBe(true);
  event('pointerdown');
  select(false);
  expect(event('click')).toBe(false);
  expect(occupied.claim).not.toHaveBeenCalled();
  drive.dispose();
  occupied.dispose();
});
