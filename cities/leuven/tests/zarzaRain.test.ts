import { MeshStandardMaterial, ShaderLib, type WebGLRenderer } from 'three';
import { expect, it } from 'vitest';
import { U } from '../../../web/src/engine/env.ts';
import { zarzaLight } from '../../../web/src/game/zarzaLight.ts';
import { roofRain } from '../../../web/src/game/zarzaRain.ts';

it('keeps roof water on the same paused clock and rain strength as the other windows', () => {
  const surface = new MeshStandardMaterial();
  zarzaLight(surface);
  const shader = { ...ShaderLib.standard, uniforms: {} } as Parameters<typeof surface.onBeforeCompile>[0];
  surface.onBeforeCompile(shader, {} as WebGLRenderer);
  expect(shader.uniforms.uPaneTime).toBe(U.uPaneTime);
  expect(shader.uniforms.uPaneRain).toBe(U.uShower);
  expect(shader.fragmentShader).toContain(roofRain);
  expect(shader.fragmentShader).toContain('onGlass(pane,panePixel)');
  expect(shader.fragmentShader).toContain('roofLight(vec2(side,p.z))');
  expect(roofRain).not.toContain('sampler2D');
  surface.dispose();
});
