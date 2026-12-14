import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { completeWalkSwing, survivorRunClip } from '../../../web/src/game/survivorRun.ts';

const loader = new GLTFLoader();
// The node test needs the exported bones, weights and clips, without an image decoder.
loader.register(() => ({ name: 'GeometryOnly', loadTexture: async () => new T.Texture() }));
const { scene, animations } = await loader.parseAsync(
  Uint8Array.from(readFileSync('cities/leuven/static/game/Survivor.glb')).buffer,
  '',
);
const idle = animations.find((clip) => clip.name === 'Idle')!;
const walk = animations.find((clip) => clip.name === 'Walk')!;
completeWalkSwing(walk);
const run = survivorRunClip(scene, idle)!;
const joint = (name: string) => scene.getObjectByName(name)!;
const pos = (name: string) => joint(name).getWorldPosition(new T.Vector3());

it('keeps both wrists in their cuffs through walking, sprinting and the transition between them', () => {
  scene.scale.setScalar(0.54 * 1.019);
  const mixer = new T.AnimationMixer(scene);
  const rest = mixer.clipAction(idle).play();
  mixer.update(0);
  const wrists = ['L', 'R'].map((side) => {
    const sleeve = joint('armlo' + side),
      hand = 'ikhand' + side;
    return { sleeve, hand, cuff: sleeve.worldToLocal(pos(hand)) };
  });
  rest.stop();
  const walking = mixer.clipAction(walk).play();
  const running = mixer.clipAction(run).play();
  for (const weight of [0, 0.25, 0.5, 0.75, 1]) {
    walking.setEffectiveWeight(1 - weight);
    running.setEffectiveWeight(weight);
    const start: T.Vector3[] = [];
    for (let i = 0; i <= 96; i++) {
      walking.time = (i / 96) * walk.duration;
      running.time = (i / 96) * run.duration;
      mixer.update(0);
      for (const [j, { sleeve, cuff, hand }] of wrists.entries()) {
        const wrist = pos(hand);
        const error = wrist.distanceTo(sleeve.localToWorld(cuff.clone()));
        expect(error, hand + ' phase ' + i + ', sprint ' + weight).toBeLessThan(0.009);
        if (!i) start.push(wrist);
        if (i === 95) expect(wrist.distanceTo(start[j])).toBeLessThan(0.02);
      }
    }
  }
  mixer.stopAllAction();
});
