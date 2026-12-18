import { expect, it } from 'vitest';
import { deWerf } from '../../../shared/werf.ts';
import { noor, underRoof } from '../../../web/src/game/friesDelivery.ts';
import { WaveBack } from '../../../web/src/game/waveBack.ts';
import { GreetingMotion } from '../../../web/src/game/greeting.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();
const p = deWerf.point(9.98, 7.44);
p.yaw = Math.atan2(p.x - noor.x, p.z - noor.z);

it('requires a clear view and leaves the delivery alone on a late or missed reply', () => {
  const wave = new WaveBack();
  for (const target of [noor, { ...p, yaw: p.yaw + Math.PI }, deWerf.point(2, 17)]) {
    wave.update(nav, target, 0.1, false);
    expect(wave.answer()).toBe(false);
  }
  wave.update({ positionOpen: (pt) => pt.z > noor.z - 3 || pt.z < noor.z - 5 }, p, 0.1, false);
  expect(wave.answer()).toBe(false);
  for (let i = 0; i < 45; i++) wave.update(nav, p, 0.1, false);
  expect(wave.answer()).toBe(false);
  expect(wave.guide).toBe(0);
  expect(wave.hand).toBeUndefined();
  expect(wave.acknowledged).toBe(false);
});

it.each([30, 60, 120])('waves once and points down the dry side of the canopy at %i fps', (fps) => {
  const motion = new GreetingMotion();
  const wave = new WaveBack();
  const dt = 1 / fps;
  let peak = 0;
  for (let i = 0; i < 4 * fps; i++) {
    wave.update(nav, p, dt, false);
    motion.update(p, dt, () => false, false, false, wave.guide);
    if (i === fps / 2) {
      expect(wave.answer()).toBe(true);
      expect(wave.answer()).toBe(false);
      expect(wave.acknowledged).toBe(true);
    }
    peak = Math.max(peak, wave.hand?.wave ?? 0);
    if (i === fps * 2) {
      expect(wave.hand).toBeUndefined();
      expect(motion.pose.guide).toBe(1);
      const a = motion.yaw + motion.pose.direction!;
      const indicated = { x: motion.x + 3 * Math.sin(a), z: motion.z + 3 * Math.cos(a) };
      expect(underRoof(indicated)).toBe(true);
      expect(deWerf.local(indicated).u).toBeLessThan(0);
    }
  }
  expect(peak).toBe(1);
  expect(wave.guide).toBe(0);
  expect(wave.acknowledged).toBe(false);
  expect(wave.answer()).toBe(false);
  expect(motion.step).toBe(0);
  wave.update(nav, noor, dt, false);
  expect(wave.hand).toBeUndefined();
});
it('accepts a slower reduced-motion reply with a text cue and no arm movement', () => {
  const wave = new WaveBack();
  for (let i = 0; i < 70; i++) wave.update(nav, p, 0.1, true);
  expect(wave.answer()).toBe(true);
  for (let i = 0; i < 20; i++) {
    wave.update(nav, p, 0.1, true);
    expect(wave.acknowledged).toBe(true);
    expect(wave.hand).toBeUndefined();
    expect(wave.guide).toBe(0);
  }
});
