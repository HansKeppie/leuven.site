import { expect, it } from 'vitest';
import { readPose, type Pose } from '../shared/presence.ts';
import { remoteMotion } from '../web/src/game/remoteMotion.ts';
const start: Pose = { x: 0, y: 0, z: 0, yaw: 0, speed: 0, jacket: 3, mode: 'walk', tick: 0 };
it('interpolates movement without restarting for unchanged roster updates', () => {
  const move = remoteMotion(start);
  const speeds = [];
  let packet = start;
  for (let i = 0; i < 120; i++) {
    if (i % 6 === 0) {
      const tick = (i / 6 + 1) * 100;
      packet = { ...start, z: -tick * 0.00245, tick, speed: 2.45 };
    }
    const { stride, travel } = move({ ...packet }, 1 / 60);
    if (i > 10) {
      speeds.push(stride);
      expect(travel).toBeCloseTo(stride / 60, 6);
    }
  }
  expect(Math.min(...speeds)).toBeCloseTo(2.45, 3);
  expect(Math.max(...speeds)).toBeCloseTo(2.45, 3);
  const stopped = { ...packet, speed: 0, tick: 2100 };
  for (let i = 0; i < 16; i++) move(stopped, 1 / 60);
  expect(move(stopped, 1 / 60)).toMatchObject({ pose: stopped, travel: 0, stride: 0 });
});
it('matches the total distance under jitter, dropped samples and reverse motion', () => {
  const move = remoteMotion(start);
  let packet = start,
    travel = 0,
    peak = 0;
  const samples = new Map([
    [0, 100],
    [7, 200],
    [11, 300],
    [18, 400],
    [30, 600],
    [36, 700],
    [43, 800],
  ]);
  for (let i = 0; i < 72; i++) {
    const tick = samples.get(i);
    if (tick) packet = { ...start, tick, z: tick * 0.00245, speed: -2.45 };
    const frame = move(packet, 1 / 60);
    expect(frame.warped).toBe(false);
    expect(frame.travel).toBeLessThanOrEqual(0);
    peak = Math.max(peak, frame.stride);
    travel += frame.travel;
  }
  expect(travel).toBeCloseTo(-1.96, 5);
  expect(peak).toBeLessThan(3.1);
});
it('uses the short turn at north and jumps directly over implausible steps without spinning wheels', () => {
  const move = remoteMotion({ ...start, yaw: Math.PI - 0.1 });
  const turn = move({ ...start, yaw: -Math.PI + 0.1, tick: 100 }, 0.17);
  expect(turn.pose.yaw).toBeCloseTo(Math.PI);
  const jump = { ...start, x: 5, z: 2, mode: 'board' as const, tick: 200 };
  expect(move(jump, 0.016)).toMatchObject({ pose: jump, warped: true, stride: 0, travel: 0 });
  expect(move({ ...jump, x: 1000, tick: 300 }, 0.016).pose.x).toBe(1000);
  expect(readPose({ ...start, tick: 100 })).toMatchObject({ tick: 100 });
  expect(readPose({ ...start, tick: -4 })).not.toHaveProperty('tick');
});

it('does not pause a sprint when a snapshot arrives one broadcast late', () => {
  const move = remoteMotion(start);
  let pose = start;
  for (let i = 0; i < 78; i++) {
    if (i % 6 === 0 && i !== 42) {
      const tick = (i / 6 + 1) * 100;
      pose = { ...start, z: -0.0068 * tick, tick, speed: 6.8 };
    }
    const { stride } = move(pose, 1 / 60);
    if (i >= 12) expect(stride).toBeGreaterThan(5.9);
  }
});
