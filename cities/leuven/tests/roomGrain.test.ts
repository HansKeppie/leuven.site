import { MeshStandardMaterial, RedFormat, ShaderLib, Texture, TextureLoader, type WebGLRenderer } from 'three';
import { expect, it, vi } from 'vitest';
import { makeNoise, U } from '../../../web/src/engine/env.ts';
import { noshLight } from '../../../web/src/game/noshLight.ts';
import { otomatLight } from '../../../web/src/game/otomatLight.ts';
import { tasteLight } from '../../../web/src/game/tasteLight.ts';
import { trenteLight } from '../../../web/src/game/trenteLight.ts';
import { zarzaLight } from '../../../web/src/game/zarzaLight.ts';

it('stores one varying channel in the shared street grain', () => {
  const noise = makeNoise();
  expect(noise.format).toBe(RedFormat);
  expect(noise.image.data?.length).toBe(noise.image.width * noise.image.height);
  expect(new Set(noise.image.data as Uint8Array).size).toBeGreaterThan(128);
  noise.dispose();
});

for (const light of [noshLight, otomatLight, tasteLight, trenteLight, zarzaLight]) {
  it(light.name + ' samples the populated channel of the room texture', () => {
    const surface = new MeshStandardMaterial();
    const load = vi.spyOn(TextureLoader.prototype, 'load').mockReturnValue(new Texture());
    try {
      light(surface);
      const shader = { ...ShaderLib.standard, uniforms: {} } as Parameters<typeof surface.onBeforeCompile>[0];
      surface.onBeforeCompile(shader, {} as WebGLRenderer);
      expect(shader.uniforms.uGrain).toBe(U.uNoise);
      const samples = shader.fragmentShader.match(/texture(?:2D)?\(\s*uGrain\b/g) ?? [];
      const reds = shader.fragmentShader.match(/texture(?:2D)?\(\s*uGrain\s*,(?:[^()\n;]|\([^()]*\))*\)\.r\b/g) ?? [];
      expect(samples.length).toBeGreaterThan(0);
      expect(reds.length).toBe(samples.length);
    } finally {
      load.mockRestore();
      surface.dispose();
    }
  });
}
