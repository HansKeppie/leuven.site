import { Mesh, MeshStandardMaterial, ShaderLib, type WebGLRenderer } from 'three';
import { expect, it } from 'vitest';
import { COMMON_FRAG, U } from '../../../web/src/engine/env.ts';
import { galleryLight } from '../../../web/src/engine/galleryLight.ts';
import { receiveStreetSun } from '../../../web/src/game/streetLighting.ts';

it.each([false, true])('shares the gallery with terrain and standard materials (actor %s)', (actor) => {
  const material = new MeshStandardMaterial();
  const mesh = new Mesh(undefined, material);
  try {
    receiveStreetSun(mesh, actor);
    const shader = { ...ShaderLib.standard, uniforms: {} } as Parameters<typeof material.onBeforeCompile>[0];
    material.onBeforeCompile(shader, {} as WebGLRenderer);
    expect(shader.uniforms.uSunCol).toBe(U.uSunCol);
    expect(shader.uniforms.uStreetActorFill.value).toBe(actor ? 1 : 0);
    for (const text of [COMMON_FRAG, shader.fragmentShader]) expect(text).toContain(galleryLight);
    expect(COMMON_FRAG).toContain('amb*=galleryFill');
    expect(shader.fragmentShader).toContain('irradiance*=galleryFill');
    expect(shader.fragmentShader.indexOf('irradiance*=galleryFill')).toBeLessThan(
      shader.fragmentShader.indexOf('#include <lights_fragment_end>'),
    );
    expect(shader.fragmentShader).toContain('totalEmissiveRadiance');
  } finally {
    mesh.geometry.dispose();
    material.dispose();
  }
});
