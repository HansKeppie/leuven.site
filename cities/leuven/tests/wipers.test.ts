import { expect, it, vi } from 'vitest';
import { Vector3, Mesh } from 'three';
import { bladeAngle, bladePass } from '../../../web/src/game/wipers.ts';
import { estate } from '../../../web/src/game/estate.ts';
import { U } from '../../../web/src/engine/env.ts';

it('clears only the two rubber paths on both halves of a sweep', () => {
  for (const pivot of [0.085, -0.61]) {
    for (const f of [0.02, 0.18, 0.45, 0.83, 0.98]) {
      for (const time of [0.64 * f, 1.36 - 0.72 * f]) {
        const a = bladeAngle(time);
        expect(bladePass(pivot + 0.55 * Math.cos(a), 0.036 + 0.55 * Math.sin(a))).toBeCloseTo(f, 5);
      }
    }
    expect(bladePass(pivot, 0.036)).toBe(-1);
  }
  expect(bladePass(0.73, 0.84)).toBe(-1);
  expect(bladePass(0.47, 0.38)).toBeGreaterThan(0);
  expect(bladeAngle(2)).toBe(bladeAngle(0));
});

it('holds both hinges on the moving glass and keeps the rubber between the pillars', () => {
  const car = estate(() => 0);
  const old = U.uShower.value;
  try {
    car.body.rotation.set(0.13, -0.41, 0.2);
    const glass = car.body.getObjectByName('Windscreen') as Mesh;
    const frame = car.screen!.mesh.parent!;
    const arms = frame.children.filter((c) => c.name === 'Wiper');
    expect(arms.length).toBe(2);
    const pivots = arms.map((c) => c.getWorldPosition(new Vector3()));
    U.uShower.value = 1;
    let peak = 0;
    for (let i = 0; i < 100; i++) {
      car.screen!.update(1 / 60, true, false, false, true);
      for (const [j, arm] of arms.entries()) {
        peak = Math.max(peak, arm.rotation.z);
        expect(arm.getWorldPosition(new Vector3()).distanceTo(pivots[j])).toBeLessThan(1e-6);
        const p = glass.worldToLocal(arm.localToWorld(new Vector3(0.679, 0, 0)));
        const t = (p.y - 0.837) / 0.837;
        expect(t).toBeGreaterThan(0);
        expect(t).toBeLessThan(1);
        expect(p.x).toBeCloseTo(1.27 - 0.58 * t, 5);
        expect(Math.abs(p.z)).toBeLessThan(0.854 - 0.119 * t);
      }
    }
    expect(peak).toBeGreaterThan(1.65);
    const released = vi.fn();
    car.screen!.mesh.geometry.addEventListener('dispose', released);
    car.dispose();
    expect(released).toHaveBeenCalledOnce();
  } finally {
    U.uShower.value = old;
  }
});

it('pauses between showers, returns to the sill when dry, and parks in reduced motion', () => {
  const car = estate(() => 0);
  const old = U.uShower.value;
  const screen = car.screen!;
  const u = screen.mesh.material.uniforms;
  function strokes(wet: number) {
    U.uShower.value = wet;
    screen.update(0, false, false, false, true);
    let cycles = 0;
    for (let i = 0; i < 600; i++) {
      const before = u.clock.value;
      screen.update(1 / 60, true, false, false, true);
      if (u.clock.value < before) cycles++;
    }
    return cycles;
  }
  try {
    expect(strokes(0.18)).toBeLessThan(strokes(1));
    expect(screen.mesh.visible).toBe(true);
    U.uShower.value = 0;
    for (let i = 0; i < 90; i++) screen.update(1 / 60, true, false, false, true);
    expect(screen.mesh.visible).toBe(false);
    expect(u.angle.value).toBe(bladeAngle(0));
    U.uShower.value = 1;
    screen.update(0.27, true, false, false, true);
    expect(u.angle.value).toBeGreaterThan(bladeAngle(0));
    screen.update(0.1, true, true, true, true);
    expect(u.mode.value).toBe(-1);
    expect(u.angle.value).toBe(bladeAngle(0));
    screen.update(0.2, false, false, true, true);
    expect(u.mode.value).toBe(0);
    screen.update(0.2, true, false, true, false);
    expect(screen.mesh.parent!.visible).toBe(false);
  } finally {
    U.uShower.value = old;
    car.dispose();
  }
});
