import { expect, it } from 'vitest';
import { Euler, Quaternion, Vector3 } from 'three';
import { keyMotion } from '../../../web/src/game/keyFob.ts';
import { estate } from '../../../web/src/game/estate.ts';

it('swings forward on braking, out of the turn, and settles under gravity', () => {
  const fob = keyMotion();
  const upright = new Quaternion();
  const rest = new Vector3(0, -1, 0);
  for (let i = 0; i < 8; i++) fob.step(1 / 60, -7, -4, upright);
  expect(fob.direction.x).toBeGreaterThan(0.31);
  expect(fob.direction.z).toBeGreaterThan(0.19);
  for (let i = 0; i < 150; i++) {
    fob.step(1 / 30, 0, 0, upright);
    expect(fob.direction.length()).toBeCloseTo(1, 8);
  }
  expect(fob.direction.distanceTo(rest)).toBeLessThan(0.001);
  const slope = new Quaternion().setFromEuler(new Euler(0.09, 0, -0.17));
  for (let i = 0; i < 150; i++) fob.step(1 / 30, 0, 0, slope);
  expect(fob.direction.clone().applyQuaternion(slope).distanceTo(rest)).toBeLessThan(0.001);
});

it('matches acceleration, a hard stop and rebound at 15 through 120 Hz', () => {
  function record(hz: number) {
    const pendulum = keyMotion(),
      points: Vector3[] = [];
    const upright = new Quaternion();
    for (const a of [4, 0, -9, 0, 0, 0]) {
      for (let i = 0; i < hz / 3; i++) {
        pendulum.step(1 / hz, a, a * 0.37, upright);
        if ((i + 1) % (hz / 15) === 0) points.push(pendulum.direction.clone());
      }
    }
    return points;
  }
  const ref = record(120);
  for (const hz of [15, 30, 60]) {
    const rows = record(hz);
    expect(rows).toHaveLength(ref.length);
    for (const [i, p] of rows.entries()) expect(p.distanceTo(ref[i])).toBeLessThan(0.002);
  }
});

it('crosses north without a jerk and resets on leaving, on reduced motion and on teleport', () => {
  const car = estate(() => 0);
  const ring = car.body.getObjectByName('Ignition key ring')!;
  const keys = car.keys!;
  keys.update(0.02, 5, Math.PI - 0.001, true, true);
  keys.update(0.02, 5, -Math.PI + 0.001, true, true);
  expect(ring.quaternion.angleTo(new Quaternion())).toBeLessThan(0.01);
  keys.update(0.1, 2, -Math.PI + 0.001, true, true);
  expect(ring.quaternion.angleTo(new Quaternion())).toBeGreaterThan(0.3);
  keys.update(0.02, 2, 1, false, true);
  expect(ring.quaternion.angleTo(new Quaternion())).toBe(0);
  keys.update(0.02, 20, 1, true, true);
  expect(ring.quaternion.angleTo(new Quaternion())).toBe(0);
  keys.update(0.45, 0, 0, true, true);
  expect(ring.quaternion.angleTo(new Quaternion())).toBe(0);
  keys.update(0.02, 0, 0, true, false);
  expect(ring.visible).toBe(false);
  car.dispose();
  expect(ring.parent).toBeNull();
});
