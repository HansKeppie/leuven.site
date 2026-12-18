import { readFileSync } from 'node:fs';
import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { carPose, seated } from '../../../web/src/game/carPose.ts';
import { vanPose } from '../../../web/src/game/vanPose.ts';
import { modelFile, pedestrian } from '../../../web/src/game/pedestrian.ts';

beforeAll(async () => {
  const loader = new GLTFLoader();
  loader.register(() => ({ name: 'GeometryOnly', loadTexture: async () => new T.Texture() }));
  const gltf = await loader.parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Survivor.glb')).buffer,
    '',
  );
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockResolvedValue(gltf);
  await modelFile('Survivor');
});
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function checkPose(root: T.Object3D) {
  root.updateMatrixWorld(true);
  const point = new T.Vector3();
  let checked = 0;
  root.traverseVisible((part) => {
    if (!(part instanceof T.SkinnedMesh)) return;
    const sphere = part.boundingSphere;
    expect(sphere, part.name).not.toBeNull();
    expect(sphere!.radius * part.matrixWorld.getMaxScaleOnAxis()).toBeLessThan(1.55);
    for (let i = 0; i < part.geometry.attributes.position.count; i++) {
      if (!sphere!.containsPoint(part.getVertexPosition(i, point)))
        throw new Error(part.name + ' outside pose bounds at ' + point.toArray());
    }
    checked++;
  });
  expect(checked).toBeGreaterThanOrEqual(7);
}

it.each([carPose, vanPose])(
  'includes both hands and shoes through the full door and steering motion',
  async (pose) => {
    const driver = pedestrian(4, 'motorist');
    await Promise.resolve();
    checkPose(driver.root);
    for (const t of [0, 0.6, 1.15, 1.9, 2.45, 3.2, 3.9, seated]) {
      for (const steer of t === seated ? [-1.4, 0, 1.4] : [0]) {
        const { place, turn, pose: action } = pose(t, steer, () => 0);
        driver.root.position.copy(place);
        driver.root.quaternion.copy(turn);
        driver.update(1 / 15, 0, false, action);
        checkPose(driver.root);
      }
    }
    driver.dispose();
  },
);

it('bounds all four faces, both coat cuts, bus drivers and diners without a first-frame vertex scan', async () => {
  for (const [seed, role] of [
    [1, 'bystander'],
    [3, 'bystander'],
    [6, 'driver'],
    [8, 'diner'],
  ] as const) {
    const actor = pedestrian(seed, role);
    await Promise.resolve();
    for (let i = 0; i < 12; i++) {
      const bus = { kind: 'driver' as const, steer: Math.sin(i), lean: 0.15 * Math.cos(i) };
      actor.update(
        1 / 12,
        role === 'bystander' ? 1.5 : 0,
        false,
        role === 'driver' ? bus : role === 'diner' ? 'seated' : undefined,
      );
      checkPose(actor.root);
    }
    actor.dispose();
  }
});
