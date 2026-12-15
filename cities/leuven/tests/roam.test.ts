import { lightPosts, squarePlantings } from '../../../shared/beckerRemy.ts';
import { footprints } from '../../../shared/livingCity.ts';
import { expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { cityGrid, clearPath, WalkGrid, moveRunner } from '../../../shared/game.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { landmarks } from '../../../web/src/game/guide.ts';
import { cableHeight, zipFinish } from '../../../web/src/game/zipMotion.ts';
import { entrance } from '../../../web/src/game/excursions.ts';
import { approach, Path, type BusRoute, type StreetRoute } from '../../../web/src/game/routes.ts';

const dir = 'cities/leuven/static';
const asset = (file: string) => readFileSync(dir + '/game/' + file);
const bytes = Uint8Array.from(gunzipSync(asset('leuven.bin.gz'))).buffer;
const { grid, bits } = cityGrid(bytes);
const nav = new WalkGrid(grid, bits, [
  ...readStreetFixtures(dir),
  ...lightPosts,
  ...squarePlantings.flatMap(footprints),
]);

it('uses a continuous surface beyond the ring for walking, boarding and landing', () => {
  expect(grid.width * grid.step).toBeGreaterThan(9900);
  expect(grid.height * grid.step).toBeGreaterThan(9900);
  for (const [name, x, z] of landmarks) expect(nav.positionOpen({ x, z }), name).toBe(true);
  for (const p of [entrance, zipFinish]) expect(nav.positionOpen(p)).toBe(true);
  expect(nav.positionOpen({ x: 48, z: 98 })).toBe(false);
  expect(nav.positionOpen({ x: 50, z: 89.5 })).toBe(false);
  expect(nav.positionOpen(nav.nearest({ x: 48, z: 98 }))).toBe(true);
  expect(nav.positionOpen(nav.nearest({ x: -5004, z: 5023 }))).toBe(true);
  expect(() => cityGrid(bytes.slice(0, 100))).toThrow();
  for (const [x, z, az] of [
    [822, 864.6, 127.5],
    [-572, 900.5, 237.1],
    [781.7, -491.8, 54.8],
    [744.8, 1544.61, 175.8],
  ]) {
    expect(nav.positionOpen({ x, z })).toBe(true);
    const p = { x, z, yaw: (-az * Math.PI) / 180, riding: true, velocity: 0, pitch: 0 };
    for (let i = 0; i < 100; i++) moveRunner(nav, p, { ...p, forward: 1, strafe: 0, sprint: true }, 0.03);
    expect(nav.positionOpen(p)).toBe(true);
    expect(Math.hypot(p.x - x, p.z - z), String(x)).toBeGreaterThan(23);
  }
});

it('gives shopping street and track arrivals a clear walk ahead and space for the follow camera', () => {
  for (const [name, x, z, yaw] of landmarks) {
    if (!name.endsWith('straat') && !['Bondgenotenlaan', 'Sportkot', 'Gaston Roelants'].includes(name)) continue;
    for (const distance of [8, -4]) {
      const end = { x: x - distance * Math.sin(yaw), z: z - distance * Math.cos(yaw) };
      expect(clearPath(nav, { x, z }, end), name + ' at ' + distance + ' m').toBe(true);
    }
  }
});

it('keeps walkers, cyclists and motor traffic on distinct route networks', () => {
  const paths: StreetRoute[] = JSON.parse(gunzipSync(asset('streets.json.gz')).toString());
  expect(new Set(paths.map((r) => r[0]))).toEqual(new Set(['road', 'cycle', 'path', 'plaza']));
  expect(paths.some(([mode, , name]) => name === 'Diestsestraat' && mode === 'plaza')).toBe(true);
  expect(paths.some(([mode, , name]) => name === 'Oude Markt' && mode === 'road')).toBe(false);
  const road = new Path([
    [0, 0],
    [0, 30],
    [10, 30],
  ]);
  expect(road.at(15, 1)).toMatchObject({ x: -1, z: 15 });
  expect(road.at(15, 1, -1)).toMatchObject({ x: 1, z: 15 });
  expect(road.nearest({ x: 7, z: 32 })).toEqual({ at: 37, distance: 2 });
});

it('retains the station and centre calls and brakes smoothly without overshooting', () => {
  const routes: BusRoute[] = JSON.parse(asset('buses.json').toString());
  expect(
    routes
      .find((r) => r.line === '1')!
      .stops.map((s) => s[1])
      .join(' '),
  ).toMatch(/Station perron.*J.Stasstraat.*Rector/);
  for (const r of routes) {
    const path = new Path(r.points);
    let at = 0;
    for (const [s] of r.stops) {
      expect(s).toBeGreaterThanOrEqual(at);
      expect(s).toBeLessThanOrEqual(path.length + 0.1);
      at = s;
    }
  }
  let remaining = 67,
    speed = 0;
  for (let i = 0; i < 1000 && remaining > 0.04; i++) {
    const step = approach(remaining, speed, 0.02);
    expect(step.travel).toBeLessThanOrEqual(remaining);
    expect(step.speed).toBeLessThanOrEqual(speed + 0.034);
    remaining -= step.travel;
    speed = step.speed;
  }
  expect(remaining).toBeLessThan(0.04);
  expect(speed).toBeLessThan(0.6);
});

it('has a descending cable with sag and exact endpoints', () => {
  const h = (t: number) => cableHeight(88.9, 31.7, t);
  expect(h(0)).toBeCloseTo(88.9);
  expect(h(1)).toBeCloseTo(31.7);
  expect(h(0.5)).toBeLessThan(60);
  for (let i = 1; i <= 50; i++) expect(h(i / 50)).toBeLessThan(h((i - 1) / 50));
});

it('ships the actual Blender materials and mapped shop windows', () => {
  for (const name of ['Stadsbus', 'Parapente', 'Nissen', 'Maaswerk', 'Bordes']) {
    const b = asset(name + '.glb');
    const gltf = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString());
    const palette = gltf.materials.map((m: { pbrMetallicRoughness: { baseColorFactor: number[] } }) =>
      JSON.stringify(m.pbrMetallicRoughness.baseColorFactor),
    );
    expect(new Set(palette).size, name).toBeGreaterThan(1);
  }
  const windows: [string, string, string, number, number, number, number][] = JSON.parse(
    asset('windows.json').toString(),
  );
  expect(windows.length).toBeGreaterThan(900);
  expect(new Set(windows.map((s) => s[1])).size).toBeGreaterThan(150);
  for (const [name, street, , x, z, yaw, w] of windows) {
    expect(name && street).toBeTruthy();
    expect([x, z, yaw, w].every(Number.isFinite)).toBe(true);
    expect(w).toBeGreaterThan(2);
  }
  for (const street of ['Diestsestraat', 'Bondgenotenlaan', 'Brusselsestraat', 'Tiensestraat']) {
    expect(windows.filter((s) => s[1] === street).length).toBeGreaterThan(40);
  }
});

it('scores a steered glider pass once per ring and stows the course afterwards', async () => {
  const { Scene } = await import('three');
  const { gliderCourse, gates } = await import('../../../web/src/game/gliderCourse.ts');
  const scene = new Scene(),
    course = gliderCourse(scene, { x: 0, z: 0 }, 0);
  expect(course.target).toBeUndefined();
  expect(course.active).toBe(false);
  course.reset(true, 64);
  expect(course.active).toBe(true);
  expect(course.retry).toBe(false);
  for (const [distance, side] of gates) {
    const target = course.target!;
    expect(target.z).toBeCloseTo(-distance);
    course.update({ x: side, z: -distance }, 64 - distance * 0.167);
    course.update({ x: side, z: -distance }, 64 - distance * 0.167);
  }
  expect(course.status).toContain('Finish · 7 / 7');
  expect(course.retry).toBe(true);
  course.reset(true, 64);
  expect(course.retry).toBe(false);
  course.update({ x: 30, z: -24 }, 60);
  expect(course.status).toContain('0 / 7 · Best 7');
  expect(course.retry).toBe(true);
  course.reset(true, 64);
  expect(course.retry).toBe(false);
  expect(course.target?.z).toBe(-24);
  course.update({ x: 0, z: -24 }, 60);
  expect(course.status).toContain('1 / 7 · Best 7');
  course.reset(false);
  expect(course.retry).toBe(false);
  expect(course.active).toBe(false);
  expect(course.target).toBeUndefined();
  expect(course.status).toBe('');
  course.dispose();
  expect(scene.children).toHaveLength(0);
});

it('keeps the Kessel-Lo square walkable around the planters and light posts', () => {
  for (const pole of lightPosts) {
    expect(nav.positionOpen(pole)).toBe(false);
    expect(nav.positionOpen({ x: pole.x + 1, z: pole.z })).toBe(true);
  }
  for (const [, x, z] of squarePlantings) expect(nav.positionOpen({ x, z })).toBe(false);
});
