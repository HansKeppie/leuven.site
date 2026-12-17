import { expect, it } from 'vitest';
import { MeshStandardMaterial, ShaderLib } from 'three';
import { bookshopLights, displayLight } from '../../../web/src/game/bookshopLights.ts';
import { marketWindows } from '../../../web/src/game/marketWindows.ts';
import { U } from '../../../web/src/engine/env.ts';

it('follows twilight across the seasons and leaves a low light after closing', () => {
  expect(displayLight(14.25, 0)).toBe(0);
  for (const hour of [16.12, 21.6]) expect(displayLight(hour, 0.83)).toBeCloseTo(0.83);
  expect(displayLight(22.5, 1)).toBeCloseTo(0.5275);
  expect(displayLight(23, 1)).toBeCloseTo(0.055);
  expect(displayLight(0, 1)).toBe(displayLight(23, 1));
  expect(displayLight(7.5, 1)).toBe(displayLight(22.5, 1));
});

it('preserves glass reflections and restricts the display materials to the shop', () => {
  const glass = marketWindows();
  const standard = new MeshStandardMaterial();
  const original = standard.onBeforeCompile;
  for (const kind of ['Sign', 'Street', 'Brick', 'Apartments']) bookshopLights(standard, kind);
  expect(standard.onBeforeCompile).toBe(original);
  bookshopLights(glass, 'Glass');
  const shader = { ...ShaderLib.standard, uniforms: {} } as Parameters<typeof glass.onBeforeCompile>[0];
  glass.onBeforeCompile(shader, {} as Parameters<typeof glass.onBeforeCompile>[1]);
  expect(shader.uniforms.uLitWindows).toBe(U.uLamps);
  expect(shader.uniforms.uCaseDusk).toBe(U.uLamps);
  expect(shader.fragmentShader).toContain('skyline');
  expect(shader.fragmentShader).toContain('uCaseLight');
});
