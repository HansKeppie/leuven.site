import { expect, it } from 'vitest';
import { werf } from '../../../shared/fittedFronts.ts';
import { cafePace, deWerf } from '../../../shared/werf.ts';
import { cafeCamera, cafeFoot, cafeLevel, cafeMotion } from '../../../web/src/game/cafeStairs.ts';

const floor = 34.82,
  ground = 34.28;

// Cap edges and top heights measured on Werf_Door, including its stone lips.
function stone(d: number) {
  if (d < 0.456) return floor;
  if (d < 0.781) return floor - 0.166;
  if (d < 1.106) return floor - 0.332;
  return ground;
}

it('keeps one shoe planted and clears the higher edge with the other, including a stop', () => {
  let sink = 0,
    gap = 0,
    rest = 0;
  for (let n = 0; n < 1500; n++) {
    for (let i = 0; i <= 10; i++) {
      const gaps = [0, 1].map((side) => {
        const shoe = cafeFoot(n / 1000, side, ground, i / 10, floor);
        return shoe.y - stone(shoe.d - 0.184);
      });
      sink = Math.min(sink, ...gaps);
      gap = Math.max(gap, Math.min(...gaps));
      if (i === 10) rest = Math.max(rest, ...gaps);
    }
  }
  expect(sink).toBeGreaterThan(-0.001);
  expect(gap).toBeLessThan(0.001);
  expect(rest).toBeLessThan(0.001);
});

it.each([30, 60, 120])('keeps the eye steady through a halt, reversal and 100 ms stall at %i fps', (fps) => {
  for (const sprint of [false, true]) {
    const update = cafeMotion();
    let d = 3,
      eye = ground,
      peak = 0,
      jump = 0;
    for (const to of [0.61, 2.4, -0.54, 3]) {
      let stalled = false;
      for (let i = 0; i < fps * 5; i++) {
        const hiccup: boolean = !stalled && d < 1.1 && d > 0.78;
        const dt = hiccup ? 0.1 : 1 / fps;
        if (hiccup) stalled = true;
        const speed = (sprint ? 6.8 : 2.45) * cafePace(deWerf.point(0, d), sprint);
        const delta = Math.min(Math.abs(to - d), speed * dt);
        d += Math.sign(to - d) * delta;
        const level = cafeLevel(d, ground, floor);
        const step = update(deWerf.point(0, d), werf.yaw, true, dt, delta / dt, ground, level, floor);
        const next = level + (step?.camera ?? 0);
        peak = Math.max(peak, Math.abs(next - eye) / dt);
        jump = Math.max(jump, Math.abs(next - eye));
        eye = next;
      }
      expect(d).toBeCloseTo(to, 6);
      expect(eye).toBeCloseTo(cafeLevel(to, ground, floor), 5);
    }
    expect(peak).toBeGreaterThan(0.4);
    expect(peak).toBeLessThan(1.3);
    expect(jump).toBeLessThan(0.11);
  }
});

it('folds the chase camera away before entry and keeps full distance on the terrace', () => {
  expect(cafeCamera({ u: 0, d: 0.46 })?.length).toBe(0);
  expect(cafeCamera({ u: 0, d: 1.55 })?.length).toBeGreaterThan(0.38);
  expect(cafeCamera({ u: 0, d: 3 })).toBeUndefined();
  expect(cafeCamera({ u: 2, d: 1 })).toBeUndefined();
  expect(cafePace(deWerf.point(2, 1.3), false)).toBe(1);
});

it('clears the higher side of a sloping pavement when one shoe leaves the last step', () => {
  const slope = (x: number, z: number) => ground + (deWerf.local({ x, z }).d - 1.25) * 0.035;
  const update = cafeMotion(slope);
  const p = deWerf.point(0, 1.25);
  const pose = update(p, werf.yaw, true, 1 / 60, 0, ground, cafeLevel(1.25, ground, floor), floor)!;
  for (const foot of pose.feet) {
    const { u, d } = deWerf.local(foot);
    const heel = deWerf.point(u, d + 0.084);
    expect(foot.y).toBeGreaterThanOrEqual(slope(heel.x, heel.z) - 0.0001);
  }
});
