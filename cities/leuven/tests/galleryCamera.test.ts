import { expect, it } from 'vitest';
import { galleryCamera } from '../../../web/src/game/galleryCamera.ts';
import { peacockRoom, raffatLevel } from '../../../shared/raffat.ts';

function altitude(d: number) {
  return raffatLevel(peacockRoom.local(peacockRoom.at(-1.53, d)));
}

function trip(fps: number, downhill: boolean, pause: boolean) {
  const follow = galleryCamera();
  let time = 0,
    speed = 0,
    vertical = 0,
    raw = 0,
    smoothed = 0,
    gap = 0;
  let d = downhill ? -6 : -12.4;
  let y = altitude(d),
    eye = y;
  follow(y, 1 / fps);
  const samples: number[] = [];
  // Climb to the middle, stop and turn, then finish the flight.
  // Leave the actual position unchanged during the stationary turn.
  for (let i = 0; i < fps * 5; ) {
    const ticks = pause && (i === fps || i === fps * 3) ? fps / 10 : 1;
    const dt = ticks / fps;
    if (time < 1.8 - 1e-6 || (time >= 2.3 - 1e-6 && time < 4.1 - 1e-6)) d += (downhill ? -1 : 1) * 1.82 * dt;
    time += dt;
    i += ticks;
    const height = altitude(d);
    const next = height + follow(height, dt);
    const v = (height - y) / dt,
      u = (next - eye) / dt;
    gap = Math.max(gap, Math.abs(next - height));
    smoothed = Math.max(smoothed, Math.abs(u - speed) / dt);
    raw = Math.max(raw, Math.abs(v - vertical) / dt);
    speed = u;
    vertical = v;
    eye = next;
    y = height;
    if (i % (fps / 10) === 0) samples.push(eye);
  }
  expect(eye).toBeCloseTo(y, 7);
  expect(gap).toBeLessThan(0.08);
  expect(smoothed).toBeLessThan(12);
  expect(smoothed).toBeLessThan(raw * 0.42);
  return { samples, raw, smoothed, gap };
}

it.each([false, true])('softens starts and stops across frame rates and 100 ms stalls, downhill = %s', (downhill) => {
  const reference = trip(120, downhill, false);
  for (const fps of [30, 60, 120]) {
    for (const stall of [false, true]) {
      const t = trip(fps, downhill, stall);
      expect(t.samples).toHaveLength(reference.samples.length);
      t.samples.forEach((v, i) => expect(Math.abs(v - reference.samples[i])).toBeLessThan(0.003));
    }
  }
});

it('opens a saved view halfway up at its real height and resets on leaving, jumping or switching motion', () => {
  const follow = galleryCamera();
  for (const level of [altitude(-9.3), altitude(-4.58), altitude(-12.52)]) {
    expect(follow(level, 1 / 60)).toBe(0);
    expect(follow(level + 0.01, 1 / 60)).toBeLessThan(0);
    expect(follow(level + 0.01, 0)).toBe(0);
    expect(follow(undefined, 1 / 60)).toBe(0);
    expect(follow(level, 1 / 60)).toBe(0);
  }
});
