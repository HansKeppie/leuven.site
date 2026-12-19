import { expect, it } from 'vitest';
import { Vector3 } from 'three';
import { driverWindow, windowWater } from '../../../web/src/game/windowWater.ts';
import { U } from '../../../web/src/engine/env.ts';
import { estate } from '../../../web/src/game/estate.ts';

it('picks up a pinned bead and bends the track against acceleration', () => {
  function run(a: number, hz: number) {
    const film = windowWater();
    film.start(1.2, 0.73, 0);
    const [head] = film.beads,
      fixed = film.beads[15];
    Object.assign(head, { x: 0.38, y: 0.1, r: 0.006 });
    Object.assign(fixed, { x: 0.38, y: 0.101, r: 0.003 });
    film.step(1 / hz, a / hz, film.beads.length, false);
    expect(head.r).toBeCloseTo(Math.cbrt(0.006 ** 3 + 0.003 ** 3), 7);
    expect(fixed.age).toBeLessThan(0);
    for (let i = 2; i <= hz; i++) film.step(1 / hz, (a * i) / hz, film.beads.length, false);
    return head;
  }
  for (const a of [-4, 0, 4]) {
    const h = run(a, 60),
      l = run(a, 15);
    expect(Math.abs(h.x - l.x)).toBeLessThan(0.008);
    expect(Math.abs(h.y - l.y)).toBeLessThan(0.009);
    expect(h.x).toBeCloseTo(0.38 - a * 0.01, 1);
    expect(h.y).toBeGreaterThan(0.2);
  }
  expect(run(4, 60).x).toBeLessThan(run(-4, 60).x - 0.06);
});

it.each([-1, 0, 1, 2, 3])('follows the opening door on vehicle %d without wetting the fleet', (slot) => {
  const film = driverWindow();
  const car = estate(() => 0, slot),
    other = estate(() => 0, slot);
  const old = U.uShower.value;
  try {
    U.uShower.value = 1;
    const eye = new Vector3();
    film.update(car.root, eye, 0, 1 / 60, false, false);
    expect(film.mesh.parent?.parent).toBe(car.door);
    expect(other.root.getObjectByName(film.mesh.name)).toBeUndefined();
    const before = film.mesh.getWorldPosition(new Vector3());
    car.controls(-1, 0);
    expect(film.mesh.getWorldPosition(new Vector3()).distanceTo(before)).toBeGreaterThan(0.5);
    film.update(car.root, eye, 0, 0.03, true, true);
    const buffer = film.mesh.geometry.getAttribute('bead');
    const frozen = buffer.array.slice();
    for (let i = 0; i < 60; i++) film.update(car.root, eye, i * 0.2, 0.03, true, true);
    expect(buffer.array).toEqual(frozen);
    expect(film.mesh.geometry.instanceCount).toBeLessThan(buffer.count);
    film.update(car.root, eye, 12, 0.05, false, false);
    expect(buffer.array).not.toEqual(frozen);
    film.update(other.root, eye, 0, 0.03, false, false);
    expect(film.mesh.parent?.parent).toBe(other.door);
    U.uShower.value = 0;
    film.update(other.root, eye, 0, 0.03, false, false);
    expect(film.mesh.parent).toBeNull();
  } finally {
    U.uShower.value = old;
    film.dispose();
    car.dispose();
    other.dispose();
  }
});
