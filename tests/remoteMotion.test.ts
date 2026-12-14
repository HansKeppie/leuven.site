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

it('rolls through top dead centre, steers on the spot and coasts without pedalling', () => {
  const bike: Pose = { ...start, mode: 'cycle', bike: [6.1, 0, 0, 0] };
  const move = remoteMotion(bike);
  const mid = move({ ...bike, z: -0.4, speed: 4, tick: 100, bike: [0.18, 0.2, -0.1, 0.02] }, 0.17);
  expect(mid.pose.bike![0]).toBeCloseTo(2 * Math.PI, 2);
  expect(mid.pose.bike!.slice(1)).toEqual([0.1, -0.05, 0.01]);
  const coast: Pose = { ...bike, z: -0.8, tick: 200, speed: 4, bike: [0.18, 0, 0, 0] };
  expect(move(coast, 0.1).pose.bike![0]).toBe(0.18);
  move(coast, 0.5);
  const stopped = { ...coast, speed: 0, tick: 300 };
  move(stopped, 0.5);
  const steer = { ...stopped, tick: 400, bike: [0.18, -0.6, 0, 0] as Pose['bike'] };
  expect(move(steer, 0.17).pose.bike![1]).toBeCloseTo(-0.3);
  move(steer, 0.1);
  expect(move({ ...start, tick: 500 }, 0.5).pose.bike).toBeUndefined();
  expect(readPose({ ...bike, bike: [1, 20, -42, 1] })?.bike).toEqual([1, 1.57, -0.32, 0.35]);
  expect(readPose({ ...bike, bike: [1, 0, null, 0] })?.bike).toBeUndefined();
  expect(readPose({ ...start, bike: bike.bike })?.bike).toBeUndefined();
});

it('carries knee flex through ground contact even when a player stays in place', () => {
  const move = remoteMotion(start);
  const mid = { ...start, jump: 0.22, y: 0.58, tick: 100 };
  expect(move(mid, 0.17).pose.jump).toBeCloseTo(0.11);
  move(mid, 0.2);
  const touch = { ...start, jump: 1, tick: 600 };
  move(touch, 0.4);
  expect(move({ ...start, jump: 1.16, tick: 700 }, 0.17).pose.jump).toBeCloseTo(1.08);
  expect(move({ ...start, tick: 1000 }, 0.8).pose.jump).toBeUndefined();
  expect(readPose({ ...start, jump: 0.12345, mode: 'board' })?.jump).toBe(0.123);
  expect(readPose({ ...start, jump: 0.12345, mode: 'ride' })?.jump).toBeUndefined();
  for (const jump of [null, -0.01, Infinity, 1.52, '1', NaN])
    expect(readPose({ ...start, jump })?.jump).toBeUndefined();
});

it('shares the wing and seat angles without carrying brake inputs into walking', () => {
  const base: Pose = { ...start, mode: 'glide', wing: [0.4, 0.15, 0.3, 0.04, 0.5, 1] };
  const move = remoteMotion(base);
  const bank: Pose = { ...base, tick: 100, wing: [-0.2, 0.05, -0.1, -0.04, 0.3, 1] };
  const mid = move(bank, 0.17).pose.wing!;
  for (const [i, n] of [0.1, 0.1, 0.1, 0, 0.4, 1].entries()) expect(mid[i]).toBeCloseTo(n);
  move(bank, 0.1);
  expect(move({ ...start, tick: 200 }, 0.5).pose.wing).toBeUndefined();
  expect(readPose({ ...base, wing: [2, -3, 11, 3, -1, 7] })?.wing).toEqual([0.5, -0.26, 0.54, 0.22, 0, 1]);
  expect(readPose({ ...base, wing: [0, 0, NaN, 0, 0, 1] })?.wing).toBeUndefined();
  expect(readPose({ ...base, mode: 'walk' })?.wing).toBeUndefined();
});
