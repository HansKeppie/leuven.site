import { expect, it } from 'vitest';
import { Scene } from 'three';
import type { Engine } from '../../../web/src/engine/engine.ts';
import { excursions, launch } from '../../../web/src/game/excursions.ts';
import { climbResponse, nearestThermal, thermals, ceiling } from '../../../web/src/game/gliderLift.ts';
import { wisps } from '../../../web/src/game/thermalCue.ts';
import { ground, riversideLaunch, stadiumRoof } from '../../../shared/denDreef.ts';
import { WalkGrid } from '../../../shared/game.ts';
import { buildingTileMargin } from '../../../shared/packedMesh.ts';
import { vi } from 'vitest';

vi.mock('../../../web/src/game/pedestrian.ts', async () => {
  const { Group } = await import('three');
  return { modelFile: async () => ({ scene: new Group() }) };
});

function openField() {
  const nav = new WalkGrid(
    { x0: -5000, z0: -5000, width: 100, height: 100, step: 100 },
    new Uint8Array(1250).fill(255),
  );
  const p = { ...launch, yaw: 0, pitch: 0, velocity: 0, riding: false };
  return { nav, p };
}

it('tapers thermal lift and lets a pilot descend even in the middle of rising air', () => {
  const first = thermals[0];
  expect(nearestThermal(first).rise).toBeGreaterThan(6);
  expect(nearestThermal({ ...first, x: first.x + first.r }).rise).toBe(0);
  expect(nearestThermal({ ...first, x: first.x + first.r * 0.7 }).rise).toBeLessThan(4);
  expect(climbResponse(0, 40, 0.34, 0, false, false, 6, 0.1).rate).toBeGreaterThan(0);
  expect(climbResponse(0, 40, 0.34, 0, false, true, 6, 0.1).rate).toBeLessThan(0);
  expect(climbResponse(0, 40, 0, 0, false, false, 0, 0.1).rate).toBeLessThan(0);
});

it('carries each visible wisp at the physical updraft on its orbit over Ladeuzeplein', () => {
  const centre = thermals[0];
  for (const { radius, speed, angle } of wisps) {
    const sample = nearestThermal({ x: centre.x + Math.cos(angle) * radius, z: centre.z + Math.sin(angle) * radius });
    expect(sample.centre).toBe(centre);
    expect(sample.rise).toBeCloseTo(speed, 6);
    expect(speed).toBeGreaterThan(0);
  }
  expect(wisps[0].speed).toBeGreaterThan(wisps[2].speed);
});

it('signals only an actual reduction in lift at the upper limit', () => {
  const lift = (height: number, assist = true, down = false, rise = 0) =>
    climbResponse(4, height, 0, 0, assist, down, rise, 1 / 60);
  expect(lift(290).limited).toBe(false);
  expect(lift(305).limited).toBe(true);
  expect(lift(305, false, false, 6.4).limited).toBe(false);
  expect(lift(315, false, false, 6.4).limited).toBe(true);
  expect(lift(ceiling)).toEqual({ rate: 0, limited: true });
  expect(lift(ceiling, false, true, 6.4).limited).toBe(false);
  expect(lift(ceiling, false).limited).toBe(false);
});

it.each([20, 60, 120])('keeps lift stable at %i frames per second', (fps) => {
  let h = 54,
    v = -1.72;
  for (let i = 0; i < fps * 10; i++) {
    v = climbResponse(v, h, 0, 0, true, false, 0, 1 / fps).rate;
    h += v / fps;
  }
  expect(h).toBeGreaterThan(135);
  expect(h).toBeLessThan(139);
  for (let i = 0; i < fps * 50; i++) {
    v = climbResponse(v, h, 0, 0, true, false, 0, 1 / fps).rate;
    h += v / fps;
  }
  expect(h).toBeCloseTo(ceiling, 1);
});

it('crosses tile boundaries, stays airborne beyond the old timeout and lands on open ground', async () => {
  const scene = new Scene();
  const loadSurfaceTile = vi.fn(async () => undefined);
  const flight = excursions(scene, { city: { loadSurfaceTile } } as unknown as Engine, () => 30);
  const { nav, p } = openField();
  flight.start(p, 'glide');
  const input = { yaw: p.yaw, pitch: p.pitch, forward: 1, strafe: 0, sprint: false };
  let h = 0;
  for (let i = 0; i < 100 * 30; i++) {
    h = flight.update(p, nav, input, 1 / 30, true);
    if (flight.waitingForRoofs) await Promise.resolve();
  }
  expect(h).toBeCloseTo(ceiling, 1);
  expect(flight.mode).toBe('glide');
  expect(p.x).toBeLessThan(-900);
  expect(loadSurfaceTile).toHaveBeenCalledWith('b', -2, 0);
  input.sprint = true;
  for (let i = 0; i < 40 * 30; i++) {
    h = flight.update(p, nav, input, 1 / 30);
    if (flight.waitingForRoofs) await Promise.resolve();
  }
  expect(h).toBe(0);
  expect(nav.positionOpen(p)).toBe(true);
  expect(flight.mode).toBeUndefined();
  expect(flight.thermal).toBeUndefined();
  flight.dispose();
  expect(scene.children).toHaveLength(0);
});

it('launches from Riverside into the stadium thermal and resets the return point after landing', async () => {
  const flight = excursions(
    new Scene(),
    { city: { loadSurfaceTile: vi.fn(async () => undefined) } } as unknown as Engine,
    () => ground.y,
    stadiumRoof,
  );
  const { nav, p } = openField();
  flight.start(p, 'riverside');
  await Promise.resolve();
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

it.each(['riverside', 'glide'] as const)('holds above the last safe position with a late roof tile from %s', async (start) => {
  const east = start === 'riverside';
  let release!: () => void;
  const tile = new Promise<undefined>((resolve) => { release = () => resolve(undefined); });
  const loadSurfaceTile = vi.fn((_kind: string, tx: number, ty: number) =>
    tx === (east ? 0 : -1) && ty === -1 ? tile : Promise.resolve(undefined));
  const flight = excursions(new Scene(), { city: { loadSurfaceTile } } as unknown as Engine, () => 30);
  const { nav, p } = openField();
  flight.start(p, start);
  if (east) p.yaw = Math.atan2(p.x - launch.x, p.z - launch.z);
  const input = { yaw: p.yaw, pitch: p.pitch, forward: 1, strafe: 0, sprint: false };
  let height = 0;
  for (let i = 0; i < 900 && !flight.waitingForRoofs; i++) {
    await Promise.resolve();
    height = flight.update(p, nav, input, 1 / 30);
  }
  expect(flight.waitingForRoofs).toBe(true);
  expect(Math.abs(p.x) - buildingTileMargin).toBeGreaterThan(9);
  expect(Math.abs(p.x) - buildingTileMargin).toBeLessThanOrEqual(9 + 15.5 / 30);
  const held = { ...p };
  input.sprint = true;
  for (let i = 0; i < 120; i++) expect(flight.update(p, nav, input, 0.1)).toBe(height);
  expect(p).toEqual(held);
  expect(flight.vertical).toBe(0);
  expect(flight.mode).toBe('glide');
  release();
  await tile;
  for (let i = 0; i < 15; i++) flight.update(p, nav, input, 0.1);
  expect(flight.waitingForRoofs).toBe(false);
  expect(Math.abs(p.x)).toBeLessThan(buildingTileMargin);
  expect(flight.vertical).toBeLessThan(0);
  flight.dispose();
});

it('backs off after a failed tile and lets the pilot turn towards loaded roofs', async () => {
  const timer = vi.spyOn(performance, 'now').mockReturnValue(0);
  let attempts = 0;
  const loadSurfaceTile = async (_kind: string, tx: number, ty: number) => {
    if (tx === -1 && ty === -1) {
      attempts++;
      throw Error('Roof tile unavailable');
    }
  };
  const flight = excursions(new Scene(), { city: { loadSurfaceTile } } as unknown as Engine, () => 30);
  try {
    const { nav, p } = openField();
    flight.start(p, 'glide');
    const input = { yaw: p.yaw, pitch: p.pitch, forward: 1, strafe: 0, sprint: false };
    for (let i = 0; i < 250; i++) {
      await Promise.resolve();
      flight.update(p, nav, input, 0.1, true);
    }
    expect(flight.waitingForRoofs).toBe(true);
    expect(attempts).toBe(1);
    timer.mockReturnValue(2001);
    flight.update(p, nav, input, 0.1);
    expect(attempts).toBe(2);
    const held = p.x;
    p.yaw -= Math.PI;
    for (let i = 0; i < 35; i++) flight.update(p, nav, input, 0.1);
    expect(flight.waitingForRoofs).toBe(false);
    expect(p.x).toBeGreaterThan(held + 10);
  } finally {
    flight.dispose();
    timer.mockRestore();
  }
});

it.each(['deck', 'terrace', 'riverside', 'balloon'] as const)(
  'retries from the original %s release without changing the ring course',
  async (source) => {
    const scene = new Scene();
    const flight = excursions(scene, { city: { loadSurfaceTile: async () => undefined } } as unknown as Engine, () => ground.y);
    const { nav, p } = openField();
    flight.start(p, source);
    if (source === 'balloon') flight.trip.visit(p, 1);
    if (source !== 'riverside') flight.start(p, 'glide');
    const start = { x: p.x, z: p.z };
    expect(flight.precision.target).toBeUndefined();
    p.x += 16;
    flight.start(p, 'precision');
    expect(flight.precision.target).toEqual(ground);
    expect(flight.course.active).toBe(false);
    expect(p).toMatchObject(start);
    expect(p.yaw).toBeCloseTo(Math.atan2(start.x - ground.x, start.z - ground.z));
    await Promise.resolve();
    const input = { yaw: p.yaw, pitch: p.pitch, forward: 0, strafe: 0, sprint: false };
    const h = flight.update(p, nav, input, 1 / 30);
    expect(h).toBeGreaterThan(0);
    flight.place(p, nav, ground);
    expect(flight.precision.target).toBeUndefined();
    flight.aim(p);
    expect(p).toMatchObject(start);
    expect(flight.update(p, nav, input, 1 / 30)).toBeCloseTo(h);
    flight.start(p, 'glide', true);
    expect(flight.course.active).toBe(true);
    expect(flight.precision.target).toBeUndefined();
    flight.dispose();
    expect(scene.getObjectByName('Den Dreef landing target')).toBeUndefined();
  },
);
