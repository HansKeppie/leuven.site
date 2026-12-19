import { expect, it } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three';
import { bikeLens } from '../../../web/src/engine/bikeLens.ts';
function ride() {
  const camera = new PerspectiveCamera(72, 1.8, 0.1, 600);
  const lens = bikeLens();
  const shoot = (at: number, z: number, pace = 18, enabled = true) => {
    camera.position.set(0, 1.42, z);
    camera.updateMatrixWorld();
    return lens(camera, at, pace, enabled);
  };
  return { camera, shoot };
}

it.each([15, 30, 60, 120])('keeps the exposure short at %i fps', (fps) => {
  const { camera, shoot } = ride();
  expect(shoot(0, 0, 24)).toBeUndefined();
  const exposure = shoot(1 / fps, -24 / fps, 24)!;
  expect(exposure.shutter / fps).toBeCloseTo(Math.min(1 / fps, 0.012));
  const lamp = new Vector3(3, 2, -11);
  const earlier = lamp.clone().applyMatrix4(exposure.earlier);
  const current = lamp.clone().project(camera);
  expect(earlier.x).toBeLessThan(current.x);
  expect(earlier.y).toBeLessThan(current.y);
  const back = current.unproject(camera).applyMatrix4(exposure.earlier);
  expect(back.distanceTo(earlier)).toBeLessThan(1e-8);
});
it('resets on a cut, slow frame, dismount, stop or camera flip', () => {
  const { camera, shoot } = ride();
  expect(shoot(0, 0)).toBeUndefined();
  expect(shoot(0.02, -0.36)).toBeDefined();
  expect(shoot(0.04, -122)).toBeUndefined();
  expect(shoot(0.22, -122.6)).toBeUndefined();
  camera.rotation.y = 1;
  expect(shoot(0.24, -122.8)).toBeUndefined();
  camera.aspect = 1;
  expect(shoot(0.26, -123)).toBeUndefined();
  expect(shoot(0.28, -123.2, 0)).toBeUndefined();
  expect(shoot(0.3, -123.5)).toBeUndefined();
  expect(shoot(0.32, -124, 18, false)).toBeUndefined();
  expect(shoot(0.34, -124.4)).toBeUndefined();
  expect(shoot(0.36, -124.8)).toBeDefined();
});
