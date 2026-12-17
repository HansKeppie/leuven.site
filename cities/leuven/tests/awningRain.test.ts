import { expect, it } from 'vitest';
import * as T from 'three';
import { mediterranee } from '../../../shared/fittedFronts.ts';
import { U } from '../../../web/src/engine/env.ts';
import { awningDrop, awningRain } from '../../../web/src/game/awningRain.ts';

it('lets beads fall under gravity in front of the fruit and keeps them on the hem in reduced motion', () => {
  const a = awningDrop(0, .9, 1, false), b = awningDrop(0, 1, 1, false), c = awningDrop(0, 1.1, 1, false);
  expect((c.y - 2*b.y + a.y) / .01).toBeCloseTo(-9.81);
  expect(c.length).toBeGreaterThan(a.length);
  for (let i = 0; i < 12; i++) {
    const d = awningDrop(i, 1.395, 1, false);
    expect(d.z).toBeGreaterThan(1.36);
    expect(Math.abs(d.x)).toBeLessThan(1.99);
    expect(d.y).toBeGreaterThan(0);
    expect(awningDrop(i, 1.395, 1, true).y).toBeCloseTo(2.284);
    expect(awningDrop(i, 1.395, 0, false).size).toBe(0);
  }
});

it('tracks the loaded awning and stops rendering in clear weather or away from the stall', () => {
  const scene = new T.Scene();
  const rain = awningRain(scene);
  const drops = scene.children[0];
  const { x, z } = mediterranee;
  const height = (file: string) => file === mediterranee.file ? 31 : undefined;
  try {
    U.uShower.value = 1;
    rain.update(.1, x, z, () => undefined, false);
    expect(drops.visible).toBe(false);
    rain.update(.1, x, z, height, false);
    expect(drops.visible).toBe(true);
    expect(U.uAwningFloor.value).toBe(drops.position.y);
    rain.update(.1, x + 24, z, height, false);
    expect(drops.visible).toBe(false);
    rain.update(.1, x + 50, z, height, false);
    expect(U.uAwningFloor.value).toBe(-100);
    U.uShower.value = 0;
    rain.update(.1, x, z, height, false);
    expect(drops.visible).toBe(false);
  } finally {
    U.uShower.value = 0;
    rain.dispose();
  }
  expect(scene.children).toHaveLength(0);
  expect(U.uAwningFloor.value).toBe(-100);
});
