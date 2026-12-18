import { expect, it } from 'vitest';
import * as T from 'three';
import { streetLampUniforms } from '../../../web/src/engine/env.ts';
import { signSheet } from '../../../web/src/game/signSheet.ts';
import { receiveStreetSun } from '../../../web/src/game/streetLighting.ts';

it('keeps the existing street and headlamp uniforms and only adds the return to the sign face', () => {
  const board = new T.MeshStandardMaterial(),
    frame = new T.MeshStandardMaterial();
  const mesh = new T.InstancedMesh(new T.PlaneGeometry(), [frame, board], 1);
  receiveStreetSun(mesh);
  signSheet(board);
  expect(board.customProgramCacheKey()).not.toBe(frame.customProgramCacheKey());
  for (const material of [board, frame]) {
    const shader = { ...T.ShaderLib.standard, uniforms: {} } as Parameters<typeof board.onBeforeCompile>[0];
    material.onBeforeCompile(shader, {} as T.WebGLRenderer);
    expect(shader.fragmentShader).toContain('streetSunVisibility');
    expect(shader.fragmentShader).not.toContain('\\nvoid main');
    expect(shader.fragmentShader).toContain('streetLampAt(vStreetWorld');
    for (const [key, value] of Object.entries(streetLampUniforms)) expect(shader.uniforms[key]).toBe(value);
    expect(shader.fragmentShader.includes('float signSheet(')).toBe(material === board);
    expect(shader.fragmentShader.includes('float beads=signSheet(')).toBe(material === board);
    expect(shader.fragmentShader.match(/uniform float uDipped;/g)).toHaveLength(1);
    material.dispose();
  }
  mesh.geometry.dispose();
  mesh.dispose();
});
