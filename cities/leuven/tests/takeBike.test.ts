import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { type Explorer, WalkGrid } from '../../../shared/game.ts';
import { activityPose } from '../../../web/src/game/activityPose.ts';
import { cyclist, cyclistShape } from '../../../web/src/game/cyclist.ts';
import { fitWrists } from '../../../web/src/game/survivorRun.ts';
import { bikeApproach, takeBike, yieldToPlayer } from '../../../web/src/game/takeBike.ts';

const v = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const world = (node: T.Object3D) => node.getWorldPosition(new T.Vector3());
const nav = new WalkGrid({ x0: -16, z0: -16, width: 32, height: 32, step: 1 }, new Uint8Array(128).fill(255));
const player = (side: number): Explorer => ({
  x: 1.21,
  z: 0.79 * side,
  yaw: -Math.PI / 2,
  velocity: 0,
  pitch: 0,
  riding: false,
});
const shape = [0, 1, 2, 3].map(cyclistShape);
const material = new T.MeshStandardMaterial();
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
const pose = activityPose(scene, owner),
  settle = fitWrists(scene);
const bone = (name: string) => scene.getObjectByName(name)!;
const hands = bone('Hands') as T.SkinnedMesh;
const cuffs = ['L', 'R'].map((suffix, index) => {
  const sleeve = bone('armlo' + suffix);
  const average = new T.Vector3();
  let count = 0;
  for (let i = 0; i < hands.geometry.attributes.position.count; i++) {
    const point = hands.localToWorld(hands.getVertexPosition(i, new T.Vector3()));
    if (point.x < 0 === !!index) {
      count++;
      average.add(point);
    }
  }
  const grip = sleeve.worldToLocal(average.divideScalar(count));
  return { suffix, sign: index ? 1 : -1, palm: () => sleeve.localToWorld(grip.clone()) };
});

it.each([0, 1, 2, 3])('takes local bicycle %i from both sides with linked hands, feet and wheels', (style) => {
  for (const side of [-1, 1])
    for (const hz of [15, 120]) {
      const floor = (x: number, z: number) => x * 0.105 + (side * z > 0.85 ? 0.067 : 0);
      const bike = cyclist(shape[style], material, 0.26 * style);
      const { root, rear, torso, rider, cranks, limbs } = bike;
      root.rotation.set(0, 0, Math.atan(0.105), 'YZX');
      root.position.y = 0.003;
      const p = player(side);
      bike.update(0.1, 0.42, 0);
      if (hz === 15) bike.update(1, 0, 0);
      const path = bikeApproach(bike, p, nav, floor)!;
      const cycle = takeBike(bike, path, p, p.yaw, floor);
      const action = cycle.taken!;
      const dt = 1 / hz;
      const origin = root.position.clone();
      const before = rear.rotation.z;
      let palm = 0,
        separation = Infinity,
        foot = 0,
        roll = 0,
        contact = 0,
        count = 0,
        walked = 0;
      let last = root.position.clone(),
        planted: T.Vector3 | undefined;
      let anchor: T.Vector3 | undefined;
      const steps: T.Vector3[] = [];
      const shoes = bone('CanvasCourtShoes') as T.SkinnedMesh;
      for (let i = 1; i < hz * 8 && !action.parked; i++) {
        const t = i * dt;
        const strafe = t > 3.75 && t < 4.12 ? side : 0;
        const input = { forward: 1, strafe, sprint: false, yaw: p.yaw, pitch: 0 };
        if (i === 5 * hz) action.dismount();
        action.step(nav, p, input, dt);
        walked += Math.hypot(root.position.x - last.x, root.position.z - last.z);
        last.copy(root.position);
        roll = Math.max(roll, Math.abs(Math.sin(rear.rotation.z - before + walked / 0.343)));
        if (t > 3.5) {
          anchor ??= world(torso);
          expect(world(torso).distanceTo(anchor)).toBeLessThan(1e-6);
        }
        if (hz > 15 && i % 4) continue;
        pose.restore();
        owner.position.copy(action.position);
        owner.quaternion.copy(action.rotation);
        pose.apply(action.pose!);
        settle();
        owner.updateMatrixWorld(true);
        separation = Math.min(separation, world(bone('head')).distanceTo(world(bike.head)));
        const elapsed = t - Math.max(0.5, Math.hypot(1.21 - path.reach.x, 0.79 * side - path.reach.z) * 0.51);
        // First stumble, catch with the far foot, then steady the
        // outside foot on the higher kerb. Each plant is a world lock.
        for (const { sign, shoe } of limbs) {
          const index = sign === side ? (elapsed > 1.65 ? 2 : 0) : 1;
          if (index === 0 ? elapsed < 0.89 || elapsed > 1.17 : elapsed < 1.27) continue;
          const ankle = world(shoe);
          steps[index] ??= ankle;
          expect(ankle.distanceTo(steps[index])).toBeLessThan(0.001);
        }
        // Sample actual shoe vertices across the high tube and the low
        // step-through frame. Clear the saddle nose and the child seat.
        if (elapsed > 1.82 && elapsed < 2.35) {
          const bikeSpace = root.matrixWorld.clone().invert().multiply(shoes.matrixWorld);
          const point = new T.Vector3();
          for (let j = 0; j < shoes.geometry.attributes.position.count; j += 9) {
            shoes.getVertexPosition(j, point).applyMatrix4(bikeSpace);
            if (Math.abs(point.z) > 0.06 || point.y < 0.6) continue;
            expect(point.x).toBeGreaterThan(0.01);
            expect(point.y).toBeGreaterThan(style === 1 ? 0.745 : 0.795);
          }
        }
        for (const { sign, suffix, palm: centre } of cuffs) {
          if (sign !== side && elapsed >= 0.25 && elapsed <= 0.67) {
            contact = Math.max(contact, centre().distanceTo(torso.localToWorld(v(0.161, 0.405, 0.235 * side))));
            count++;
          }
          if (sign === side && elapsed >= 0.1 && elapsed < 0.94) {
            const foot = world(bone('ikfoot' + suffix));
            planted ??= foot;
            expect(foot.distanceTo(planted)).toBeLessThan(0.001);
          }
          if (elapsed > (sign === side ? 0.6 : 1.99) && t <= 5) {
            const bar = bike.fork.localToWorld(v(-0.11, 1.067, sign * 0.204));
            palm = Math.max(palm, centre().distanceTo(bar));
          }
          if (!action.busy) {
            const target = limbs.find((l) => l.sign === sign)!.pedal;
            const ankle = world(bone('ikfoot' + suffix));
            const shoe = root.worldToLocal(ankle).sub(target.position);
            const pitch = action.pose!.goal(-sign).tilt;
            foot = Math.max(
              foot,
              Math.abs(shoe.z),
              Math.abs(shoe.y - 0.01 - 0.037 * Math.cos(pitch) - 0.108 * Math.sin(pitch) - 0.044 * Math.tan(pitch)),
              Math.abs(shoe.x + 0.108 * Math.cos(pitch) - 0.037 * Math.sin(pitch)),
            );
          }
        }
      }
      expect(steps.filter(Boolean)).toHaveLength(3);
      expect(count).toBeGreaterThan(3);
      expect(contact).toBeLessThan(0.006);
      expect(separation).toBeGreaterThan(0.31);
      expect(palm).toBeLessThan(0.006);
      expect(foot).toBeLessThan(0.002);
      expect(roll).toBeLessThan(0.00001);
      expect(action.parked).toBe(true);
      expect(root.position.distanceTo(origin)).toBeGreaterThan(3);
      expect(Math.hypot(p.x - root.position.x, p.z - root.position.z)).toBeGreaterThan(0.43);
      expect(root.geometry).toBe(shape[style].geometry);
      expect(root.getObjectByName('Rear wheel')).toBe(rear);
      expect(root.getObjectByName('Cranks')).toBe(cranks);
      expect(rider.parent).toBe(root);
      root.skeleton.dispose();
    }
});

it('offers only a visible, reachable local rider on the same level', () => {
  const bike = cyclist(shape[0], material, 1);
  const p = player(-1);
  expect(bikeApproach(bike, p, nav, () => 0)).toBeDefined();
  expect(bikeApproach(bike, p, nav, () => 4)).toBeUndefined();
  expect(bikeApproach(bike, { ...p, x: -3 }, nav, () => 0)).toBeUndefined();
  const barrier = nav.withFixtures([{ x: 0.33, z: -0.75, radius: 0.3, parts: [] }]);
  expect(bikeApproach(bike, p, barrier, () => 0)).toBeUndefined();
  bike.root.visible = false;
  expect(bikeApproach(bike, p, nav, () => 0)).toBeUndefined();
  bike.root.skeleton.dispose();
});

it.each([-1, 0, 1])('offers an approaching rider early, including from the front on side %i', (side) => {
  const bike = cyclist(shape[2], material, 1);
  const p = { ...player(side), x: 3.8, z: 2.2 * side, yaw: Math.PI / 2 };
  bike.update(0.1, 0.41, 0);
  const floor = (x: number) => 0.14 * x;
  const path = bikeApproach(bike, p, nav, floor)!;
  expect(path.distance).toBeGreaterThan(3.7);
  expect(Math.abs(path.side)).toBe(1);
  expect(path.roll).toBeCloseTo(0.779);
  expect(bikeApproach(bike, { ...p, yaw: -p.yaw }, nav, floor)).toBeUndefined();
  expect(bikeApproach(bike, { ...p, x: 5.2 }, nav, floor, true)).toBeUndefined();
  expect(bikeApproach(bike, { ...p, x: -0.5 }, nav, floor, true)).toBeUndefined();
  const wall = nav.withFixtures([{ x: (p.x + path.reach.x) / 2, z: (p.z + path.reach.z) / 2, radius: 0.23, parts: [] }]);
  expect(bikeApproach(bike, p, wall, floor, true)).toBeUndefined();
  bike.root.skeleton.dispose();
});

it('keeps the selected rider through a short side step without extending the wait forever', () => {
  const bike = cyclist(shape[1], material, 1);
  const p = { ...player(1), x: 1.6, z: 2.8 };
  expect(bikeApproach(bike, p, nav, () => 0)).toBeUndefined();
  expect(bikeApproach(bike, p, nav, () => 0, true)).toBeDefined();
  expect(yieldToPlayer(1, 1, 0.1)).toBeLessThan(0.1);
  expect(yieldToPlayer(1.7, 0, 2.5)).toBe(0);
  expect(yieldToPlayer(1, 1, 2.81)).toBe(1);
  bike.root.skeleton.dispose();
});

it.each([-1, 1])('steps off on side %i when the other side is in the path of a bus', (side) => {
  const bike = cyclist(shape[2], material, 1);
  const p = player(side);
  const floor = () => 0;
  const path = bikeApproach(bike, p, nav, floor)!;
  const ride = takeBike(bike, path, p, p.yaw, floor, {
    clear: () => true,
    resume() {},
    stepClearance: (step) => side * step.z < 0 ? 0.5 : 1.9,
  }).taken!;
  const input = { forward: 0, strafe: 0, sprint: false, yaw: p.yaw, pitch: 0 };
  for (let i = 0; i < 240; i++) ride.step(nav, p, input, 1 / 60);
  ride.dismount();
  for (let i = 0; i < 120; i++) ride.step(nav, p, input, 1 / 60);
  expect(ride.parked).toBe(true);
  expect(side * (p.z - bike.root.position.z)).toBeGreaterThan(0.45);
  bike.root.skeleton.dispose();
});
