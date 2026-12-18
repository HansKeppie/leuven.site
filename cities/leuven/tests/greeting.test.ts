import { expect, it } from 'vitest';
import { deWerf } from '../../../shared/werf.ts';
import { noor, underRoof } from '../../../web/src/game/friesDelivery.ts';
import { GreetingMotion } from '../../../web/src/game/greeting.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid(),
  free = () => false;
it.each([30, 120])(
  'waves in both directions, takes one step and offers a hand after the last stride at %i fps',
  (fps) => {
    for (const side of [-1, 1]) {
      const motion = new GreetingMotion();
      let look = 0,
        wave = 0,
        peak = 0,
        first = 0;
      for (let i = 0; i < fps * 5; i++) {
        const t = i / fps;
        const p = deWerf.point(2 + side * Math.max(1.7, 11 - t * 2.7), 3);
        const old = motion.yaw;
        motion.update(p, 1 / fps, free, false, false);
        peak = Math.max(peak, Math.abs(old - motion.yaw) * fps);
        look = Math.max(look, side * motion.pose.look);
        wave = Math.max(wave, motion.pose.wave);
        if (!first && motion.pose.reach > 0.4) first = t;
        if (motion.step < 0.45) expect(motion.pose.reach).toBe(0);
        expect(nav.positionOpen(motion)).toBe(true);
        expect(underRoof(motion)).toBe(true);
        expect(deWerf.local(motion).u).toBeGreaterThan(1.8);
      }
      expect(look).toBeGreaterThan(0.44);
      expect(wave).toBeGreaterThan(0.98);
      expect(peak).toBeLessThan(3.11);
      expect(first).toBeGreaterThan(2.5);
      expect(first).toBeLessThan(3.5);
      expect(motion.pose.reach).toBeGreaterThan(0.98);
      expect(motion.step).toBe(1);
      expect(motion.x).toBeCloseTo(noor.x, 5);
      expect(motion.z).toBeCloseTo(noor.z, 5);
    }
  },
);
it.each([30, 120])('waits for a passer, backs away and greets another approach at %i fps', (fps) => {
  const motion = new GreetingMotion();
  const near = deWerf.point(2, 4.24);
  for (let i = 0; i < fps; i++) motion.update(near, 1 / fps, () => true, false, false);
  expect(motion.step).toBe(0);
  expect(motion.pose.reach).toBe(0);
  for (let i = 0; i < fps * 0.36; i++) motion.update(near, 1 / fps, free, false, false);
  expect(motion.step).toBeGreaterThan(0.42);
  expect(motion.step).toBeLessThan(0.75);
  for (let i = 0; i < fps; i++) motion.update(deWerf.point(2, 22), 1 / fps, free, false, false);
  expect(motion.step).toBe(0);
  expect(motion.pose.wave).toBeLessThan(0.01);
  const approach = deWerf.point(7, 8);
  for (let i = 0; i < fps * 0.65; i++) motion.update(approach, 1 / fps, free, false, false);
  expect(motion.pose.wave).toBeGreaterThan(0.95);
  for (let i = 0; i < fps * 0.83; i++) expect(motion.update(near, 1 / fps, free, true, false)).toBe(false);
  expect(motion.update(near, 0.05, free, true, false)).toBe(true);
  expect(motion.pose.reach).toBeGreaterThan(0.99);
});
it('keeps the handoff immediate with reduced motion and a busy pavement', () => {
  const motion = new GreetingMotion();
  expect(motion.update(noor, 1 / 60, () => true, true, true)).toBe(true);
  expect(motion.pose.wave).toBe(0);
  expect(motion.pose.reach).toBe(1);
  expect(motion.step).toBe(0);
});
