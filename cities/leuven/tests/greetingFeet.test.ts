import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { jumpPose } from '../../../web/src/game/survivorRun.ts';
import { runnerWear } from '../../../web/src/game/runnerWear.ts';

import { deWerf } from '../../../shared/werf.ts';
import { GreetingFeet } from '../../../web/src/game/greetingFeet.ts';
import { GreetingMotion } from '../../../web/src/game/greeting.ts';

const loader = new GLTFLoader();
loader.register(() => ({ name: 'GeometryOnly', loadTexture: async () => new T.Texture() }));
const asset = await loader.parseAsync(
  Uint8Array.from(readFileSync('cities/leuven/static/game/Survivor.glb')).buffer,
  '',
);
function player() {
  const owner = new T.Group();
  const figure = clone(asset.scene);
  figure.scale.setScalar(0.54 * runnerWear[5].size);
  owner.add(figure);
  const mixer = new T.AnimationMixer(figure);
  mixer.clipAction(asset.animations.find((c) => c.name === 'Idle')!).play();
  mixer.update(0);
  owner.updateMatrixWorld(true);
  const rig = jumpPose(figure, owner);
  const shoe = figure.getObjectByName('CanvasCourtShoes') as T.SkinnedMesh;
  function balls() {
    owner.updateMatrixWorld(true);
    return [2995, 1170].map((i) => shoe.localToWorld(shoe.getVertexPosition(i, new T.Vector3())));
  }
  return { owner, rig, balls, mixer };
}

it.each([30, 60, 120])('keeps a supporting shoe on the paving during a turn, wait and retreat at %i fps', (fps) => {
  const motion = new GreetingMotion(),
    feet = new GreetingFeet();
  const { owner, rig, balls, mixer } = player();
  const floor = (x: number, z: number) => 0.008 * x - 0.012 * z;
  const previous = balls(),
    old = balls();
  const grounded = [false, false],
    lifts = [0, 0];
  let before = 0,
    after = 0,
    worst = 0,
    pivot = 0,
    t = 0,
    stalled = false;
  while (t < 9) {
    const stall = !stalled && t >= 4.96;
    if (stall) stalled = true;
    const dt = stall ? 0.1 : 1 / fps;
    t += dt;
    // Cross the square, wait for a passer to leave, approach and retreat.
    const u = t < 4 ? -8 + t * 4 : Math.max(0, 8 - (t - 4) * 12);
    const d = t < 4 ? 7.95 : t < 6 ? 4 : 11;
    motion.update(deWerf.point(2 + u, d), dt, () => t >= 4 && t < 4.8, false, false);
    if (t > 4 && t < 4.8) expect(motion.step).toBe(0);
    if (t > 5.6 && t < 6) expect(motion.step).toBe(1);
    rig.restore();
    mixer.update(dt);
    owner.position.set(motion.x, floor(motion.x, motion.z), motion.z);
    owner.rotation.y = motion.yaw;
    const baseline = balls();
    const stance = feet.update(motion, dt, floor);
    rig.plant(stance);
    const points = balls();
    let support = 0;
    for (const [i, p] of points.entries()) {
      const clearance = p.y - floor(p.x, p.z);
      expect(clearance).toBeGreaterThan(-0.001);
      lifts[i] = Math.max(lifts[i], clearance);
      // Ball vertices sit 2 mm above the tread, which has 2 mm of paving clearance.
      const planted = clearance < 0.00425;
      if (planted) support++;
      if (grounded[i] && planted) {
        const slide = Math.hypot(p.x - previous[i].x, p.z - previous[i].z);
        worst = Math.max(worst, slide);
        if (t < 4) {
          before += Math.hypot(baseline[i].x - old[i].x, baseline[i].z - old[i].z);
          after += slide;
          pivot = Math.max(pivot, Math.abs(stance.feet[i].yaw - motion.yaw));
        }
      }
      previous[i] = p;
      old[i] = baseline[i];
      grounded[i] = planted;
    }
    expect(support).toBeGreaterThan(0);
  }
  console.log({ fps, before, after, worst, pivot, lifts });
  expect(motion.step).toBe(0);
  expect(pivot).toBeGreaterThan(0.05);
  expect(Math.min(...lifts)).toBeGreaterThan(0.05);
  expect(worst).toBeLessThan(0.004);
  expect(before).toBeGreaterThan(0.25);
  expect(after).toBeLessThan(before * 0.05);
});
