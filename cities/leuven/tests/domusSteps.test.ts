import { MathUtils } from 'three';
import { expect, it } from 'vitest';
import { domus, taproom, tapSteps } from '../../../shared/domus.ts';
import { cafeFoot, cafeLevel, cafeMotion, taproomCamera } from '../../../web/src/game/cafeStairs.ts';

const landing = 0.298;
function ground(x: number, z: number) {
  const { u, d } = taproom.local({ x, z });
  return 0.01 + 0.009 * d + 0.012 * u;
}

it('keeps the leading toe clear of both stone edges even with a stop between them', () => {
  let gap = 0,
    sink = 0;
  for (let n = 0; n < 1400; n++)
    for (let stop = 0; stop <= 10; stop++) {
      const heights = [0, 1].map((side) => {
        const shoe = cafeFoot(n / 1000, side, 0.024, stop / 10, landing, tapSteps);
        const toe = shoe.d - 0.184;
        return shoe.y - (toe < 0.551 ? landing : toe < 0.893 ? 0.149 : 0.024);
      });
      sink = Math.min(sink, ...heights);
      gap = Math.max(gap, Math.min(...heights));
    }
  expect(sink).toBeGreaterThan(-0.001);
  expect(gap).toBeLessThan(0.001);
});

it.each([30, 60, 120])('slows the climb and catches up after a long frame or reversal at %i fps', (fps) => {
  for (const sprint of [false, true]) {
    function crossing(baseline: boolean) {
      const update = cafeMotion(ground, tapSteps);
      let d = 2,
        eye = ground(taproom.point(0, d).x, taproom.point(0, d).z);
      let peak = 0,
        jump = 0,
        time = 0;
      for (const to of [-0.4, 0.67, 0.28, 2]) {
        let stalled = false;
        for (let i = 0; i < fps * 3; i++) {
          const delay: boolean = !stalled && d < 1.17 && d > 0.62;
          const dt = delay ? 0.1 : 1 / fps;
          if (delay) stalled = true;
          const speed = (sprint ? 6.8 : 2.45) * (baseline ? 1 : tapSteps.pace(taproom.point(0, d), sprint));
          const delta = Math.min(Math.abs(to - d), speed * dt);
          d += Math.sign(to - d) * delta;
          if (to === -0.4 && delta > 0) time += delta / speed;
          const p = taproom.point(0, d);
          const base = ground(p.x, p.z);
          const level = cafeLevel(d, base, landing, tapSteps);
          const step = update(p, domus.yaw, true, dt, delta / dt, base, level, landing);
          const next = baseline
            ? MathUtils.lerp(landing, base, MathUtils.smoothstep(d, 0.46, 1.25))
            : level + (step?.camera ?? 0);
          jump = Math.max(jump, Math.abs(next - eye));
          peak = Math.max(peak, Math.abs(next - eye) / dt);
          eye = next;
        }
        expect(d).toBeCloseTo(to, 6);
        if (to < 0) expect(eye).toBeCloseTo(landing, 6);
      }
      return { peak, jump, time };
    }
    const before = crossing(true),
      after = crossing(false);
    console.log({ fps, sprint, before, after });
    expect(after.peak).toBeLessThan(before.peak);
    expect(after.jump).toBeLessThan(0.08);
    expect(after.time).toBeGreaterThan(before.time);
    expect(after.time).toBeLessThan(2);
  }
});

it('keeps walking speed past the shop and checks both feet against the cross slope on a side approach', () => {
  const update = cafeMotion(ground, tapSteps);
  for (const direction of [1, -1]) {
    for (let i = 0; i < 120; i++) {
      const u = direction * (1.9 - i * 0.016);
      const p = taproom.point(u, 1.31);
      const level = ground(p.x, p.z);
      const step = update(p, domus.yaw + (direction * Math.PI) / 2, true, 1 / 60, 1, level, level, landing);
      if (Math.abs(u) > 0.55) {
        expect(tapSteps.pace(p, false)).toBe(1);
        expect(step).toBeUndefined();
      }
      for (const foot of step?.feet ?? []) {
        const { u, d } = taproom.local(foot);
        const heel = taproom.point(u + direction * 0.084, d);
        expect(foot.y).toBeGreaterThanOrEqual(ground(heel.x, heel.z) - 0.0001);
      }
    }
  }
});

it('lets only a high camera clear the terrace tables and closes the arm at the threshold', () => {
  const camera = taproomCamera(taproom.point(0, 3.54), 0)!;
  expect(camera.length).toBe(1);
  for (const x of [-1.28, 1.24]) {
    expect(camera.open({ ...taproom.at(x, 2.5), y: 1.75 })).toBe(true);
    expect(camera.open({ ...taproom.at(x, 2.5), y: 0.76 })).toBeUndefined();
    expect(camera.open({ ...taproom.at(x, 0.5), y: 1.75 })).toBeUndefined();
  }
  expect(taproomCamera(taproom.point(0, 0.46), 0)?.length).toBeCloseTo(0);
  expect(taproomCamera(taproom.at(1.3, -4.2), 0)?.length).toBe(0);
  expect(taproomCamera(taproom.at(0, 9), 0)).toBeUndefined();
});
