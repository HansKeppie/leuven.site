import { expect, it } from 'vitest';
import { Scene } from 'three';
import type { Engine } from '../../../web/src/engine/engine.ts';
import { excursions, launch } from '../../../web/src/game/excursions.ts';
import { climbRate, nearestThermal, thermals, ceiling } from '../../../web/src/game/gliderLift.ts';
import { ground, riversideLaunch, stadiumRoof } from '../../../shared/denDreef.ts';
import { WalkGrid } from '../../../shared/game.ts';
import { vi } from 'vitest';

vi.mock('../../../web/src/game/pedestrian.ts', async () => {
  const { Group } = await import('three');
  return { modelFile: async () => ({ scene: new Group() }) };
});

it('tapers thermal lift and lets a pilot descend even in the middle of rising air', () => {
  const first = thermals[0];
  expect(nearestThermal(first).rise).toBeGreaterThan(6);
  expect(nearestThermal({ ...first, x: first.x + first.r }).rise).toBe(0);
  expect(nearestThermal({ ...first, x: first.x + first.r * 0.7 }).rise).toBeLessThan(4);
  expect(climbRate(0, 40, 0.34, 0, false, false, 6, 0.1)).toBeGreaterThan(0);
  expect(climbRate(0, 40, 0.34, 0, false, true, 6, 0.1)).toBeLessThan(0);
  expect(climbRate(0, 40, 0, 0, false, false, 0, 0.1)).toBeLessThan(0);
});

it.each([20, 60, 120])('keeps lift stable at %i frames per second', (fps) => {
  let h = 54,
    v = -1.72;
  for (let i = 0; i < fps * 10; i++) {
    v = climbRate(v, h, 0, 0, true, false, 0, 1 / fps);
    h += v / fps;
  }
  expect(h).toBeGreaterThan(135);
  expect(h).toBeLessThan(139);
  for (let i = 0; i < fps * 50; i++) {
    v = climbRate(v, h, 0, 0, true, false, 0, 1 / fps);
    h += v / fps;
  }
  expect(h).toBeCloseTo(ceiling, 1);
});

it('crosses tile boundaries, stays airborne beyond the old timeout and lands on open ground', () => {
  const scene = new Scene();
  const loadSurfaceTile = vi.fn(async () => undefined);
  const flight = excursions(scene, { city: { loadSurfaceTile } } as unknown as Engine, () => 30);
  const nav = new WalkGrid(
    { x0: -5000, z0: -5000, width: 100, height: 100, step: 100 },
    new Uint8Array(1250).fill(255),
  );
  const p = { ...launch, yaw: 0, pitch: 0, velocity: 0, riding: false };
  flight.start(p, 'glide');
  const input = { yaw: p.yaw, pitch: p.pitch, forward: 1, strafe: 0, sprint: false };
  let h = 0;
  for (let i = 0; i < 100 * 30; i++) h = flight.update(p, nav, input, 1 / 30, true);
  expect(h).toBeCloseTo(ceiling, 1);
  expect(flight.mode).toBe('glide');
  expect(p.x).toBeLessThan(-900);
  expect(loadSurfaceTile).toHaveBeenCalledWith('b', -2, 0);
  input.sprint = true;
  for (let i = 0; i < 40 * 30; i++) h = flight.update(p, nav, input, 1 / 30);
  expect(h).toBe(0);
  expect(nav.positionOpen(p)).toBe(true);
  expect(flight.mode).toBeUndefined();
  expect(flight.thermal).toBeUndefined();
  flight.dispose();
  expect(scene.children).toHaveLength(0);
});

it('launches from Riverside into the stadium thermal and resets the return point after landing', () => {
  const flight = excursions(
    new Scene(),
    { city: { loadSurfaceTile: vi.fn(async () => undefined) } } as unknown as Engine,
    () => ground.y,
    stadiumRoof,
  );
  const nav = new WalkGrid(
    { x0: -5000, z0: -5000, width: 100, height: 100, step: 100 },
    new Uint8Array(1250).fill(255),
  );
  const p = { ...launch, yaw: 0, pitch: 0, velocity: 0, riding: false };
  flight.start(p, 'riverside');
  expect(p.x).toBeCloseTo(riversideLaunch.x);
  expect(p.z).toBeCloseTo(riversideLaunch.z);
  expect(flight.fromRiverside).toBe(true);
  expect(flight.mode).toBe('glide');
  const input = { yaw: p.yaw, pitch: p.pitch, forward: 0, strafe: 0, sprint: false };
  let min = Infinity,
    h = 0;
  for (let i = 0; i < 30 * 10; i++) {
    h = flight.update(p, nav, input, 1 / 30);
    min = Math.min(min, h);
  }
  expect(Math.hypot(p.x - ground.x, p.z - ground.z)).toBeLessThan(9);
  expect(flight.thermal?.rise).toBeGreaterThan(6);
  expect(h - min).toBeGreaterThan(6);
  flight.place(p, nav, ground);
  expect(flight.fromRiverside).toBe(false);
  flight.start(p, 'glide');
  expect(p.x).toBeCloseTo(launch.x);
  flight.dispose();
});
