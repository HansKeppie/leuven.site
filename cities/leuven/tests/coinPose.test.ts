import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { activityPose } from '../../../web/src/game/activityPose.ts';
import { coinInHand, COIN_GESTURE, COIN_RELEASE } from '../../../web/src/game/coinPose.ts';
import { fitWrists } from '../../../web/src/game/survivorRun.ts';
import { coinSleeve } from '../../../web/src/game/coinSleeve.ts';
import { runnerWear } from '../../../web/src/game/runnerWear.ts';

const loader = new GLTFLoader();
loader.register(() => ({ name: 'GeometryOnly', loadTexture: async () => new T.Texture() }));
const asset = await loader.parseAsync(
  Uint8Array.from(readFileSync('cities/leuven/static/game/Survivor.glb')).buffer,
  '',
);
const position = (j: T.Object3D) => j.getWorldPosition(new T.Vector3());
function player() {
  const owner = new T.Group();
  const figure = clone(asset.scene);
  figure.scale.setScalar(0.54 * runnerWear[3].size);
  owner.add(figure);
  const mixer = new T.AnimationMixer(figure);
  mixer.clipAction(asset.animations.find((c) => c.name === 'Idle')!).play();
  mixer.update(0);
  owner.updateMatrixWorld(true);
  const rig = activityPose(figure, owner);
  const bone = (name: string) => figure.getObjectByName(name)!;
  return { owner, bone, rig, mixer };
}

it.each([15, 120])('keeps the coin in a cupped hand, feet planted and both wrists fitted at %i Hz', (hz) => {
  const { owner, bone, rig, mixer } = player();
  const cuffs = ['L', 'R'].map((side) => {
    const arm = bone('armlo' + side);
    const hand = bone('ikhand' + side);
    return { arm, hand, offset: arm.worldToLocal(position(hand)) };
  });
  const hands = bone('Hands') as T.SkinnedMesh;
  const yaw = hz === 15 ? 1.31 : -2.42;
  owner.position.set(-203.4, 28.76, -319.8);
  owner.rotation.y = yaw + Math.PI;
  const held = (t: number) => coinInHand(t, owner.position.x, owner.position.y, owner.position.z, yaw);
  const times = Array.from({ length: Math.floor(hz * COIN_GESTURE) }, (_, i) => i / hz);
  times.push(0.29, COIN_RELEASE, 0.603, COIN_GESTURE);
  let cuffGap = 0,
    contact = 0,
    previous = 0;
  mixer.update(0.73);
  for (const time of times.sort((a, b) => a - b)) {
    rig.restore();
    mixer.update(time - previous);
    previous = time;
    const planted = ['ikfootR', 'ikfootL'].map((side) => position(bone(side)));
    const idle = bone('ikhandR').quaternion.clone();
    const finger = bone('f2R002').quaternion.clone();
    rig.apply({ kind: 'coin', time });
    owner.updateMatrixWorld(true);
    for (const { hand, arm, offset } of cuffs)
      cuffGap = Math.max(cuffGap, arm.localToWorld(offset.clone()).distanceTo(position(hand)));
    for (const [i, side] of ['ikfootR', 'ikfootL'].entries())
      expect(position(bone(side)).distanceTo(planted[i])).toBeLessThan(0.0001);
    const local = owner.worldToLocal(position(bone('ikhandR')));
    if (time === 0.29) expect(local.z).toBeLessThan(-0.1);
    if (time === 0.603) {
      expect(local.y).toBeGreaterThan(1.42);
      expect(local.z).toBeGreaterThan(0.64);
      expect(bone('f2R002').quaternion.angleTo(finger)).toBeGreaterThan(0.58);
    }
    if (time === 0 || time === COIN_GESTURE) expect(bone('ikhandR').quaternion.angleTo(idle)).toBeLessThan(0.001);
    if (time >= 0.1 && time <= COIN_RELEASE) {
      const centre = held(time);
      let gap = Infinity;
      const vertex = new T.Vector3();
      for (let i = 0; i < hands.geometry.attributes.position.count; i++)
        gap = Math.min(gap, hands.localToWorld(hands.getVertexPosition(i, vertex)).distanceTo(centre));
      contact = Math.max(contact, gap);
      expect(gap).toBeGreaterThan(0.008);
    }
    rig.restore();
    expect(bone('f2R002').quaternion.angleTo(finger)).toBeLessThan(0.001);
  }
  expect(cuffGap).toBeLessThan(0.007);
  expect(contact).toBeLessThan(0.023);
  expect(held(COIN_RELEASE)).toEqual(held(COIN_RELEASE + 1 / hz));
});

it('carries forward and upward speed through the release point', () => {
  const at = (time: number) => coinInHand(time, 0, 0, 0, 0);
  const launch = at(COIN_RELEASE);
  const velocity = launch
    .clone()
    .sub(at(COIN_RELEASE - 0.0001))
    .multiplyScalar(1e4);
  expect(launch.x).toBeCloseTo(0.247, 2);
  expect(launch.y).toBeCloseTo(1.36, 2);
  expect(launch.z).toBeCloseTo(-0.608, 2);
  expect(velocity.y).toBeCloseTo(2.45, 0);
  expect(velocity.z).toBeCloseTo(-1.8, 0);
});

it('reuses just the right sleeve and hand with the same skin, pose and jacket in first person', () => {
  const { owner, bone, rig } = player();
  const scene = new T.Scene();
  scene.add(owner);
  owner.visible = false;
  owner.position.set(13.45, 30, -12.1);
  owner.rotation.y = 1.5;
  rig.apply({ kind: 'coin', time: COIN_RELEASE });
  const sleeve = coinSleeve(scene, owner);
  sleeve.show();
  scene.updateMatrixWorld(true);
  for (const name of ['Hands', 'shirt']) {
    const source = bone(name) as T.SkinnedMesh;
    const part = scene.getObjectByName('Toss ' + name) as T.SkinnedMesh;
    const indices = part.geometry.index!;
    expect(part.skeleton).toBe(source.skeleton);
    expect(part.visible).toBe(true);
    expect(indices.count % 3).toBe(0);
    expect(indices.count).toBeGreaterThan(4000);
    expect(indices.count).toBeLessThan(source.geometry.index!.count * 0.55);
    for (let i = 0; i < indices.count; i += 71) {
      const index = indices.getX(i);
      const hand = part.localToWorld(part.getVertexPosition(index, new T.Vector3()));
      const world = source.localToWorld(source.getVertexPosition(index, new T.Vector3()));
      const bindX = source.geometry.attributes.position.getX(index);
      if (name === 'Hands' || bindX <= -0.86) expect(hand.distanceTo(world)).toBeLessThan(0.0001);
      const local = owner.worldToLocal(hand);
      expect(local.x).toBeLessThan(-0.04);
      if (name === 'shirt' && bindX >= -0.48) expect(local.z).toBeLessThan(0);
    }
    sleeve.hide();
    expect(part.visible).toBe(false);
    source.material = new T.MeshStandardMaterial();
    sleeve.show();
    expect(part.material).toBe(source.material);
  }
  sleeve.dispose();
  expect(scene.children).toEqual([owner]);
});

it('opens the palm above the wrist and keeps it fitted while the courier waves', () => {
  const { owner, bone, rig } = player();
  const arm = bone('armloR'), wrist = bone('ikhandR');
  const fit = arm.worldToLocal(position(wrist));
  const idle = wrist.quaternion.clone();
  const settle = fitWrists(owner);
  for (const sweep of [-0.09, 0, 0.09]) {
    const pose = { kind: 'greeting' as const, reply: true, sweep, wave: 1, look: 0, reach: 0 };
    rig.apply(pose);
    settle();
    rig.wave(pose);
    expect(arm.localToWorld(fit.clone()).distanceTo(position(wrist))).toBeLessThan(0.001);
    for (const name of ['f2R002', 'f2R']) {
      const phalanx = bone(name);
      expect(position(phalanx).y).toBeGreaterThan(position(wrist).y + 0.08);
      const direction = new T.Vector3(0, 1, 0).applyQuaternion(phalanx.getWorldQuaternion(new T.Quaternion()));
      expect(direction.y).toBeGreaterThan(0.9);
    }
    rig.restore();
    expect(wrist.quaternion.angleTo(idle)).toBeLessThan(0.001);
  }
});
