import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import type { Mesh } from 'three';
import { baraccaPlan, pizzeria } from '../../../shared/baracca.ts';
import { ovenFire } from '../../../web/src/game/counterLight.ts';
import { atOven, crust, hearth, Pizza } from '../../../web/src/game/pizza.ts';

it('offers a turn at the end of the bar and keeps the central aisle clear', () => {
  for (const x of [-4.284, -3.45]) expect(atOven(pizzeria.local(pizzeria.at(x, -2.8)))).toBe(true);
  for (const [x, z] of [
    [-4.3, -1],
    [-1.88, -3],
    [0, -9],
    [2.65, -4],
  ])
    expect(atOven(pizzeria.local(pizzeria.at(x, z)))).toBe(false);
});
it('waits for practice taps, rotates the same edge to the front and scores both sides', () => {
  const pie = new Pizza();
  pie.start(true);
  pie.turn();
  pie.advance(30, false);
  expect(pie.far).toBe(0);
  for (let i = 0; i < 3; i++) pie.addHeat();
  expect(crust(pie.far)).toBe('Golden');
  expect(pie.result).toBe('Pale');
  pie.turn();
  pie.advance(0.28, false);
  expect(pie.angle).toBeCloseTo(Math.PI / 2);
  pie.pull();
  pie.addHeat();
  pie.advance(0.3, false);
  expect(pie.near).toBe(3);
  expect(pie.far).toBeCloseTo(0.36);
  for (let i = 0; i < 3; i++) pie.addHeat();
  pie.pull();
  pie.advance(10, false);
  expect(pie.result).toBe('Golden');
  expect(pie.stage).toBe('serve');
  expect(pie.slide).toBe(0);
  pie.reset();
  expect(pie.heat).toEqual([0, 0]);
  expect(pie.angle).toBe(0);
  pie.start(true);
  pie.advance(0, true);
  for (let i = 0; i < 6; i++) pie.addHeat();
  pie.turn();
  pie.advance(0, true);
  expect(pie.near).toBe(6);
  expect(pie.result).toBe('Scorched');
  pie.turn();
  pie.advance(0, true);
  expect(pie.angle).toBe(0);
  expect(pie.far).toBe(6);
});
it.each([30, 60, 120])('keeps elapsed heat through a 100 ms stall at %i fps', (fps) => {
  const pie = new Pizza();
  pie.start(false);
  pie.addHeat();
  const wait = () => {
    pie.advance(0.1, false);
    for (let i = 0; i < 5.4 * fps; i++) pie.advance(1 / fps, false);
  };
  wait();
  expect(pie.far).toBeCloseTo(5.03 / 1.5, 6);
  pie.turn();
  wait();
  expect(pie.far).toBeCloseTo((4.94 + 0.12 * 5.03) / 1.5, 6);
  expect(pie.result).toBe('Golden');
  pie.advance(5, false);
  const c = pie.far;
  pie.pull();
  wait();
  expect(pie.far).toBe(c);
  expect(pie.result).toBe('Scorched');
});
it('keeps each triangle together on either the pizza, the sliding peel or the fixed hearth', async () => {
  const glb = readFileSync('cities/leuven/static/game/Baracca.glb');
  const { scene } = await new GLTFLoader().parseAsync(Uint8Array.from(glb).buffer, '');
  const geometry = (scene.getObjectByName('Baracca_Room') as Mesh).geometry;
  const { position: p } = geometry.attributes;
  const parts = [0, 0, 0];
  let radius = 0,
    back = 0,
    splits = 0;
  const classify = (id: number) => {
    const x = p.getX(id) - hearth.x,
      y = p.getY(id) - baraccaPlan.floor,
      z = p.getZ(id) - hearth.z;
    if (Math.abs(x) > 0.27 || y < 1.239 || y > 1.34 || z < -0.23 || z > 0.66) return 0;
    const r = Math.hypot(x, z);
    if (r < 0.19) {
      radius = Math.max(radius, r);
      return 2;
    }
    back = Math.min(back, z + hearth.z - hearth.travel);
    return 1;
  };
  const index = geometry.index!;
  for (let i = 0; i < index.count; i += 3) {
    const part = classify(index.getX(i));
    if (part !== classify(index.getX(i + 1)) || part !== classify(index.getX(i + 2))) splits++;
    parts[part]++;
  }
  expect(splits).toBe(0);
  expect(parts[1]).toBeGreaterThan(200);
  expect(parts[2]).toBeGreaterThan(3000);
  expect(radius).toBeLessThan(0.181);
  expect(back).toBeGreaterThan(-4.384 + 0.034);
});

it.each([30, 60, 120])('keeps the first blisters on the same dough through an early turn at %i fps', (fps) => {
  const fire = ovenFire(),
    pie = new Pizza();
  pie.start(true);
  pie.advance(1, false);
  fire.bake(pie, 1 / fps);
  const rise = fire.rise.value;
  expect(rise.toArray()).toEqual([0, 0]);
  pie.addHeat();
  for (let i = 0; i < fps / 10; i++) fire.bake(pie, 1 / fps);
  expect(rise.x).toBeCloseTo((7 / 27) * (1 - Math.exp(-1.2)), 8);
  expect(rise.y).toBeLessThan(0.01);
  pie.turn();
  for (let i = 0; i < fps; i++) {
    pie.advance(1 / fps, false);
    fire.bake(pie, 1 / fps);
    expect(rise.x).toBeGreaterThan(rise.y);
  }
  expect(fire.pizza.value.y).toBe(Math.PI);
  expect(rise.x).toBeCloseTo(7 / 27, 5);
  for (let i = 0; i < 3; i++) pie.addHeat();
  fire.bake(pie, 0);
  expect(rise.x).toBeLessThan(0.5);
  expect(rise.y).toBe(1);
  pie.reset();
  fire.bake(pie, 0.1);
  expect(rise.toArray()).toEqual([0, 0]);
  fire.bake();
  expect(rise.toArray()).toEqual([1, 1]);
});
