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

it('reuses a stationary buffer but updates weather, motion, grade and visibility independently', () => {
  const scene = new T.Scene();
  const rain = awningRain(scene);
  const drops = scene.children[0] as T.InstancedMesh;
  const { x, z } = mediterranee;
  let floor = 31;
  const frame = (reduced = true, offset = 0) => {
    rain.update(1/60, x + offset, z, () => floor, reduced);
    return drops.instanceMatrix.version;
  };
  try {
    U.uShower.value = .99997;
    const initial = frame();
    floor = 31.25;
    U.uShower.value = 1;
    for (let i=0; i<120; i++) expect(frame()).toBe(initial);
    expect(drops.position.y).toBe(floor);
    U.uShower.value = .5;
    expect(frame()).toBe(initial + 1);
    expect(frame()).toBe(initial + 1);
    expect(frame(false)).toBe(initial + 2);
    expect(frame(false)).toBe(initial + 3);
    expect(frame()).toBe(initial + 4);
    expect(frame(true, 26)).toBe(initial + 4);
    expect(drops.visible).toBe(false);
    expect(frame()).toBe(initial + 5);
    expect(drops.visible).toBe(true);
    expect(frame()).toBe(initial + 5);
  } finally {
    U.uShower.value = 0;
    rain.dispose();
  }
});
