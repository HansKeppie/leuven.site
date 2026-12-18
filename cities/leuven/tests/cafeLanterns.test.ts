import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { MeshStandardMaterial, Mesh, Group } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { deliverySurface, lanternFinish, lanterns } from '../../../web/src/game/cafeLanterns.ts';
import { receiveStreetSun } from '../../../web/src/game/streetLighting.ts';
import { runnerCoat } from '../../../web/src/game/runnerWear.ts';

it('fits two staggered strings to the 32 coloured lanterns below the Werf canopy', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/DeWerf.glb')).buffer,
    '',
  );
  const mesh = scene.getObjectByName('Werf_Lanterns') as Mesh;
  const pos = mesh.geometry.attributes.position,
    color = mesh.geometry.attributes.color;
  expect(lanterns).toHaveLength(32);
  const tones = new Map<number, string>();
  for (const { x, y, z, w } of lanterns) {
    let count = 0;
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(pos.getX(i) - x, pos.getZ(i) - z);
      if (Math.abs(r - 0.119) > 0.001 || Math.abs(pos.getY(i) - y - 0.134) > 0.001) continue;
      const c = [color.getX(i), color.getY(i), color.getZ(i)].join(',');
      if (!tones.has(w)) tones.set(w, c);
      expect(tones.get(w)).toEqual(c);
      count++;
    }
    expect(count).toBeGreaterThanOrEqual(10);
  }
  expect(new Set(tones.values()).size).toBe(5);
});

it('applies canopy light on the copy and leaves the shared cotton shader as it was', () => {
  const source = runnerCoat(new MeshStandardMaterial(), 5);
  const group = new Group().add(new Mesh(undefined, source));
  receiveStreetSun(group, true);
  const key = source.customProgramCacheKey(),
    hook = source.onBeforeCompile;
  const jacket = deliverySurface(source);
  expect(jacket.customProgramCacheKey()).toBe(key + '/canopy');
  expect(source.onBeforeCompile).toBe(hook);
  expect(source.customProgramCacheKey()).toBe(key);
  const shade = new MeshStandardMaterial();
  lanternFinish(shade, true);
  expect(shade.customProgramCacheKey()).toMatch(/\/lantern$/);
  jacket.dispose();
  expect(source.customProgramCacheKey()).toBe(key);
});
