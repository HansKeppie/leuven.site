import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { modelFile, pedestrian } from '../../../web/src/game/pedestrian.ts';

it('keeps the original gait, face and clothes through rain and clearing on both builds', async () => {
  const loader = new GLTFLoader();
  loader.register(() => ({ name: 'GeometryOnly', loadTexture: async () => new T.Texture() }));
  const gltf = await loader.parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Survivor.glb')).buffer,
    '',
  );
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  const load = vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockResolvedValue(gltf);
  try {
    await modelFile('Survivor');
    for (const seed of [1, 3, 6, 8]) {
      const wet = pedestrian(seed, 'bystander'),
        dry = pedestrian(seed, 'bystander');
      await Promise.resolve();
      const mesh = wet.root.getObjectByName('shirt') as T.SkinnedMesh<T.BufferGeometry, T.MeshStandardMaterial>;
      const coat = mesh.material;
      const hood = wet.root.getObjectByName('Rain hood')!;
      expect(hood.parent?.name).toBe('head');
      expect(wet.rainwear('hood')).toBe(hood);
      const shell = wet.rainwear('coat')!;
      expect(shell).toBeInstanceOf(T.SkinnedMesh);
      expect(shell.parent).toBeNull();
      expect(mesh.material).toBe(coat);
      expect(hood.visible).toBe(false);
      const paired = mesh.skeleton.bones.map((b) => [b, dry.root.getObjectByName(b.name)!]);
      let maxDrift = 0;
      for (let i = 0; i < 96; i++) {
        const raining = (i >= 18 && i <= 47) || (i >= 62 && i <= 73);
        wet.setRain(Number(raining));
        const speed = i < 24 ? 1.32 : i < 60 ? 0 : 1.55;
        wet.update(1 / 60, speed);
        dry.update(1 / 60, speed);
        wet.root.updateMatrixWorld(true);
        dry.root.updateMatrixWorld(true);
        expect(hood.visible).toEqual(raining);
        if (raining) {
          expect(mesh.material.name).toBe('Raincoat');
          expect(mesh.material).toBe(shell.material);
        } else expect(mesh.material).toBe(coat);
        for (const [a, b] of paired) {
          for (let k = 0; k < 16; k++)
            maxDrift = Math.max(maxDrift, Math.abs(a.matrixWorld.elements[k] - b.matrixWorld.elements[k]));
        }
      }
      expect(maxDrift).toBeLessThan(1e-8);
      wet.dispose();
      dry.dispose();
    }
  } finally {
    load.mockRestore();
    vi.unstubAllGlobals();
  }
});
