import { PerspectiveCamera } from 'three';
import { expect, it } from 'vitest';
import { chipShop, pepas } from '../../../shared/pepas.ts';
import { shopDaylight, shopExposure } from '../../../web/src/game/shopExposure.ts';

function lens(aspect = 1.6) {
  const camera = new PerspectiveCamera(66, aspect, 0.04, 100);
  camera.rotation.set(-0.05, 1.51, 0, 'YXZ');
  camera.position.set(chipShop.entry.x, 1.65, chipShop.entry.z);
  return camera;
}

it('counts daylight from the bevel and both windows in landscape and portrait', () => {
  for (const aspect of [1.6, 0.49]) {
    const cam = lens(aspect);
    // The landscape counter view includes the left-hand Collegeberg pane.
    expect(shopDaylight(cam, 0)).toBeCloseTo(aspect > 1 ? 0.29 : 0, 2);
    for (const angle of [pepas.yaw + Math.PI, -Math.PI / 2, Math.PI]) {
      cam.rotation.y = angle;
      expect(shopDaylight(cam, 0)).toBeGreaterThan(0.26);
    }
  }
});

it('adapts in real time, settling gently after a reversal or dropped frame', () => {
  const samples = [];
  for (const fps of [30, 60, 120]) {
    const gain = shopExposure(),
      cam = lens();
    let last = 1,
      largest = 0;
    const measure = (dt: number, depth: number | undefined) => {
      const value = gain(dt, cam, 0, depth, 0, 0);
      largest = Math.max(largest, Math.abs(value - last));
      last = value;
    };
    for (let i = 0; i < fps; i++) measure(1 / fps, (2 * i) / fps);
    expect(last).toBeGreaterThan(1.13);
    samples.push(last);
    measure(0, 0);
    expect(last).toBe(samples.at(-1));
    measure(0.1, 0);
    for (let i = 0; i < fps; i++) measure(1 / fps, undefined);
    expect(last).toBeCloseTo(1, 3);
    expect(largest).toBeLessThan(0.035);
  }
  expect(Math.max(...samples) - Math.min(...samples)).toBeLessThan(0.006);
});

it('responds less to an overcast street and shields the bright counter at night', () => {
  const cam = lens();
  function settled(night: number, rain: number) {
    const gain = shopExposure();
    let out = 1;
    for (let i = 0; i < 120; i++) out = gain(1 / 60, cam, 0, 2, night, rain);
    return out;
  }
  expect(settled(0, 0)).toBeGreaterThan(settled(0, 1));
  expect(settled(0, 1)).toBeGreaterThan(1);
  expect(settled(1, 0)).toBeLessThan(1);
  cam.rotation.y = pepas.yaw + Math.PI;
  expect(settled(0, 0)).toBeCloseTo(1, 2);
});
