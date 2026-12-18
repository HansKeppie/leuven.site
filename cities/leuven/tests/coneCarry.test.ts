import { paperConeGeometry } from '../../../web/src/game/paperCone.ts';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { activityPose } from '../../../web/src/game/activityPose.ts';
import { ConeCarry } from '../../../web/src/game/coneCarry.ts';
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
  return { owner, bone, rig, mixer, settle: fitWrists(figure) };
}

it.each([30, 60, 120])(
  'keeps the cone in the left hand through a turn, right-hand wave and transfer at %i fps',
  (fps) => {
    const { owner, bone, rig, mixer, settle } = player();
    const scene = new T.Scene(),
      mesh = new T.Group();
    scene.add(owner, mesh);
    const carry = new ConeCarry(mesh);
    const dt = 1 / fps;
    let peak = 0,
      error = 0;
    const up = new T.Vector3(0, 1, 0);
    for (let n = 0; n < fps * 2; n++) {
      rig.restore();
      const yaw = 3 + Math.sin(4 * n * dt);
      owner.position.set(44, 29, 270 + n * dt);
      owner.rotation.y = yaw + Math.PI;
      mixer.update(dt);
      owner.updateMatrixWorld(true);
      carry.update(dt, n < fps ? 2.45 : 6.8, yaw, false, true, 0.45);
      rig.apply({ kind: 'greeting', reply: true, wave: n < fps ? 1 : 0, look: 0, sweep: 0, reach: 0, carry });
      settle();
      const left = bone('armloL').localToWorld(new T.Vector3(-0.05271, 0.53703, -0.03821));
      expect(mesh.position.distanceTo(left)).toBeCloseTo(Math.hypot(0.048, 0.022), 6);
      error = Math.max(error, owner.worldToLocal(left).distanceTo(carry.palm));
      peak = Math.max(peak, up.angleTo(up.clone().applyQuaternion(mesh.quaternion)));
      if (n === fps / 2) expect(position(bone('ikhandR')).y - owner.position.y).toBeGreaterThan(1.47);
    }
    expect(peak).toBeGreaterThan(0.088);
    expect(peak).toBeLessThan(0.145);
    expect(error).toBeLessThan(0.002);
    const start = position(mesh),
      angle = mesh.quaternion.clone();
    const { owner: receiver, bone: joint } = player();
    scene.add(receiver);
    receiver.position.set(44.1, 29, 274);
    receiver.rotation.y = 1.27;
    const hand = joint('armloR');
    carry.pass(receiver, hand, 0, 1.2);
    expect(position(mesh).distanceTo(start)).toBeLessThan(0.00001);
    expect(mesh.getWorldQuaternion(new T.Quaternion()).angleTo(angle)).toBeLessThan(0.00001);
    for (let i = 1; i <= fps; i++) carry.pass(receiver, hand, i / fps, 1.2);
    const right = hand.localToWorld(new T.Vector3(0.03943, 0.58793, 0.01044));
    expect(position(mesh).distanceTo(right)).toBeCloseTo(Math.hypot(0.048, 0.026), 6);
    expect(mesh.quaternion.angleTo(new T.Quaternion())).toBeLessThan(0.00001);
  },
);

it('settles after a sudden stop, keeps the paper upright in reduced motion and turns across north', () => {
  const carry = new ConeCarry(new T.Group());
  for (let n = 0; n < 60; n++) carry.update(1 / 60, 6.8, Math.PI - 0.0001, false, false, 1);
  carry.update(0.1, 6.8, -Math.PI + 0.0001, false, false, 1);
  expect(Math.abs(carry.mesh.rotation.z)).toBeLessThan(0.024);
  for (let n = 0; n < 60; n++) carry.update(1 / 60, 0, 0, false, false, 1);
  expect(
    carry.mesh.quaternion.angleTo(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), Math.PI)),
  ).toBeLessThan(0.0001);
  carry.update(0.1, 5, 1.74, true, false, 1);
  const p = carry.palm.clone();
  carry.update(0.1, 6.8, -1.7, true, false, 1);
  expect(carry.palm).toEqual(p);
  expect(carry.mesh.rotation.x).toBeCloseTo(0);
  expect(carry.mesh.rotation.z).toBeCloseTo(0);
});

it('keeps the left sleeve separate from the waving hand and removes it on exit', () => {
  const { owner } = player(),
    scene = new T.Scene();
  scene.add(owner);
  const sleeve = coinSleeve(scene, owner, 'left');
  sleeve.show();
  const hand = scene.getObjectByName('Carry Hands') as T.SkinnedMesh;
  expect(hand.geometry.index!.count).toBeGreaterThan(150);
  expect(hand.geometry.index!.count).toBeLessThan(hand.geometry.attributes.position.count * 4);
  expect(scene.getObjectByName('Toss Hands')).toBeUndefined();
  sleeve.hide();
  expect(hand.visible).toBe(false);
  sleeve.dispose();
  expect(hand.parent).toBe(null);
});

it('starts every chip inside the rolled paper and keeps the model in a single draw', () => {
  const geometry = paperConeGeometry();
  const p = geometry.getAttribute('position');
  let low = 0,
    high = 0;
  // Each rounded box has 108 triangles, stored without shared vertices.
  for (let i = p.count - 42 * 324; i < p.count; i++) {
    const y = p.getY(i);
    if (y < 0.085) low++;
    if (y > 0.12) high++;
    if (y < 0.112) expect(Math.hypot(p.getX(i), p.getZ(i))).toBeLessThan(0.098 - 0.38 * (0.112 - y));
  }
  expect(high).toBeGreaterThan(1000);
  expect(low).toBeGreaterThan(1000);
  expect(geometry.index!.count / 3).toBeLessThan(5400);
  expect(geometry.groups).toHaveLength(0);
  geometry.dispose();
});
