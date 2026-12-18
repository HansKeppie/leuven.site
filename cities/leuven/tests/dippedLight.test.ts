import { Mesh, MeshStandardMaterial, Scene, ShaderLib, type WebGLRenderer } from 'three';
import { expect, it, vi } from 'vitest';
import { COMMON_FRAG, DIPPED_BEAM, U } from '../../../web/src/engine/env.ts';
import { streetRain } from '../../../web/src/game/streetRain.ts';
import { receiveStreetSun } from '../../../web/src/game/streetLighting.ts';

it('shares the road bike cutoff with the street, passing riders and raindrops', () => {
  const mesh = new Mesh(undefined, new MeshStandardMaterial());
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  try {
    receiveStreetSun(mesh, true);
    const shader = { ...ShaderLib.standard, uniforms: {} } as Parameters<typeof mesh.material.onBeforeCompile>[0];
    mesh.material.onBeforeCompile(shader, {} as WebGLRenderer);
    const rain = streetRain(new Scene());
    try {
      expect(U.uDipped.value).toBe(0);
      expect(shader.uniforms.uDipped).toBe(U.uDipped);
      expect(rain.mesh.material.uniforms.uDipped).toBe(U.uDipped);
      expect(rain.mesh.material.uniforms.aim).toBe(U.uTorchDir);
      for (const text of [COMMON_FRAG, shader.fragmentShader, rain.mesh.material.vertexShader]) {
        expect(text).toContain(DIPPED_BEAM);
      }
    } finally {
      rain.dispose();
    }
  } finally {
    mesh.material.dispose();
    mesh.geometry.dispose();
    vi.unstubAllGlobals();
  }
});
