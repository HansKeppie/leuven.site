import { it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { activityPose } from '../../../web/src/game/activityPose.ts';
import { fitWrists } from '../../../web/src/game/survivorRun.ts';
import { outfit } from '../../../web/src/game/outfits.ts';

import { carPose, seated } from '../../../web/src/game/carPose.ts';

it('takes the seated pose without querying the pavement in passing cars', () => {
  let samples = 0;
  carPose(seated, 0, () => ++samples);
  expect(samples).toBe(0);
});

it.each([15, 30, 60])('plants the actual sole on a kerb and on a slope at %i fps', async (fps) => {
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

  const shoes = mesh('CanvasCourtShoes');
  const v3 = new T.Vector3();

  const first = new T.Vector3(),
    planted = new T.Vector3();
  for (const ground of [
    (x: number, z: number) => 0,
    (x: number, z: number) => 0.075 * x - 0.11 * z,
    (x: number, z: number) => (z < -1.32 ? 0.14 : 0),
    (x: number, z: number) => -0.12 * x + 0.1 * z,
  ]) {
    let low = Infinity,
      high = -Infinity,
      drift = 0;
    for (let i = Math.ceil(0.31 * fps); i < Math.ceil(3.35 * fps); i++) {
      const time = i / fps;
      const { pose, turn, place } = carPose(time, 0, ground);
      owner.position.copy(place);
      owner.quaternion.copy(turn);
      rig.restore();
      rig.apply(pose);
      settle();
      owner.updateMatrixWorld(true);
      const left = bone('ikfootL').getWorldPosition(planted);
      if (time >= 1.88 && time < 2.61) {
        if (i === Math.ceil(fps * 1.88)) first.copy(left);
        drift = Math.max(drift, left.distanceTo(first));
      }
      let clearance = Infinity;
      for (let j = 0; j < shoes.geometry.attributes.position.count; j += 7) {
        shoes.getVertexPosition(j, v3).applyMatrix4(shoes.matrixWorld);
        if (v3.z > -0.89 && v3.z < -0.82 && v3.y < 0.279) throw Error('Sill intersection at ' + time);
        if (v3.z > -1.04) continue;
        clearance = Math.min(clearance, v3.y - ground(v3.x, v3.z));
      }
      if (time <= 2.6) {
        low = Math.min(low, clearance);
        high = Math.max(high, clearance);
      }
    }
    expect(low).toBeGreaterThan(-0.006);
    expect(high).toBeLessThan(0.009);
    expect(drift).toBeLessThan(0.001);
  }
});
it('reverses the step at any point without losing a contact or snapping a knee straight', () => {
  const floor = (x: number, z: number) => 0.09 * x + 0.08 * z;
  const frames = Array.from({ length: 182 }, (_, i) => carPose(i / 60, 0, floor));
  for (const [i, frame] of frames.entries()) {
    const t = (frames.length - 1 - i) / 60;
    const rollback = carPose(t, 0, floor);
    const prior = frames[frames.length - 1 - i];
    for (const sign of [-1, 1]) {
      const ankle = frame.pose.goal(sign).foot;
      const hip = frame.pose.hip.clone().add(new T.Vector3(0.118 * sign, 0.789, -0.014));
      expect(ankle.distanceTo(hip)).toBeLessThan(0.754);
      expect(rollback.pose.goal(sign)).toEqual(prior.pose.goal(sign));
    }
  }
});
