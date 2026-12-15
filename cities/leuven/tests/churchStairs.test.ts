import { expect, it } from 'vitest';
import { church, churchPoint, churchSteps } from '../../../shared/sintMichiel.ts';
import { stairMotion, stepFoot, stepPace } from '../../../web/src/game/churchStairs.ts';

const ground = 37.261;
function stone(d: number) {
  // Upper landing and eight cap edges as exported by sint_michiel.py.
  if (d <= 1.061 + 2.297 / 2) return church.y + 0.001;
  for (let n = 0; n < 8; n++) {
    if (d <= 2.424 + n * 0.437 + 0.515 / 2) return church.y - 0.176 * (n + 1) - 0.001;
  }
  return ground;
}
it('plants one foot at each tread and clears the stone with the other toe even as the stride settles', () => {
  let sink = 0,
    contact = 0,
    rest = 0;
  for (let i = 0; i < 3800; i++) {
    const d = 1.98 + i / 1000;
    for (let n = 0; n <= 10; n++) {
      const gaps = [0, 1].map((side) => {
        const foot = stepFoot(d, side, ground, n / 10);
        return foot.y - stone(foot.d - 0.184);
      });
      sink = Math.min(sink, ...gaps);
      contact = Math.max(contact, Math.min(...gaps));
      if (n === 10) rest = Math.max(rest, ...gaps);
    }
  }
  expect(sink).toBeGreaterThan(-0.001);
  expect(contact).toBeLessThan(0.001);
  expect(rest).toBeLessThan(0.001);
});
it.each([15, 60, 120])('eases the camera across a halt, reverse and sprint at %i fps', (fps) => {
  const update = stairMotion();
  let d = 6.9,
    previous = ground,
    peak = 0,
    motion = 0;
  for (const [to, sign, sprint] of [
    [4, -1, false],
    [6.9, 1, false],
    [2.12, -1, true],
  ] as const) {
    for (let i = 0; i < fps * 5; i++) {
      const start = churchPoint(0, d);
      const speed = (sprint ? 6.8 : 2.45) * stepPace(start, sprint);
      const delta = Math.min(Math.abs(to - d), speed / fps);
      d += sign * delta;
      const p = churchPoint(0, d);
      const level = ground + churchSteps(p, ground);
      const pose = update(p, church.yaw, true, 1 / fps, delta * fps, ground, level);
      const height = level + (pose?.camera ?? 0);
      peak = Math.max(peak, Math.abs(height - previous) * fps);
      if (!delta) motion = Math.max(motion, Math.abs(height - level));
      previous = height;
    }
    expect(d).toBeCloseTo(to, 6);
    expect(previous).toBeCloseTo(ground + churchSteps(churchPoint(0, d), ground), 5);
  }
  expect(motion).toBeLessThan(0.06);
  expect(peak).toBeLessThan(1.08);
});
