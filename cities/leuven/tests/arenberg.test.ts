import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Matrix4, Mesh, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir, tilesCity } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cityGrid, WalkGrid } from '../../../shared/game.ts';
import {
  castle,
  castleArrival,
  atGate,
  boardingLawn,
  castlePoint,
  castleWalk,
  court,
  gateCamera,
  gateCameraOpen,
  gateLift,
  gateway,
  lawn,
  localCastle,
  millBank,
  millBridge,
  millPoint,
  parkStop,
  parkTrees,
} from '../../../shared/arenberg.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { BalloonTour, views } from '../../../web/src/game/balloon.ts';

const base = 'cities/leuven/static';
const { grid, bits } = cityGrid(Uint8Array.from(gunzipSync(readFileSync(base + '/game/leuven.bin.gz'))).buffer);
const walls = join(tilesDir(), 'walk-clearance.bin.gz');
const live = tilesCity() === 'leuven' && existsSync(walls);
const nav = new WalkGrid(
  grid,
  bits,
  readStreetFixtures(base),
  live ? gunzipSync(readFileSync(walls)) : undefined,
  live ? JSON.parse(readFileSync(join(tilesDir(), 'game-nav.json'), 'utf8')) : grid,
);
it('keeps arrivals open and the park routes and moat banks separate', () => {
  for (const p of [castleArrival, gateway, court, millBank, boardingLawn, lawn]) {
    expect(nav.positionOpen(p), parkStop(p)).toBe(true);
    expect(parkStop(p)).toBeTruthy();
  }
  expect(parkStop(castleArrival)).toBe('Arenbergkasteel');
  expect(parkStop(boardingLawn)).toBe('Ballonweide');
  for (const side of [-1, 1]) expect(nav.positionOpen(castlePoint(7.2 + side * 6, 7))).toBe(false);
  const local = (u: number, d: number) => {
    const p = castlePoint(u, d);
    return [Math.round((p.x + 1500) * 16), 48, Math.round((p.z - 1500) * 16), 9];
  };
  const bank = local(51, 67);
  expect([...parkTrees(Int16Array.from([...local(1, 73), ...bank, ...local(0, -29)]), -1500, 1500)]).toEqual(bank);
});
it('walks through the arch both ways without leaking into the castle walls', () => {
  for (const start of [gateway, court]) {
    const p = { ...start };
    const stride = 0.2;
    for (let i = 0; i < 227; i++) {
      const dx = -stride * Math.sin(p.yaw),
        dz = -stride * Math.cos(p.yaw);
      if (atGate(p)) castleWalk(nav, p, dx, dz);
      else nav.move(p, dx, dz);
    }
    const end = start === gateway ? court : gateway;
    expect(Math.hypot(p.x - end.x, p.z - end.z)).toBeLessThan(0.013);
  }
  const inside = castlePoint(7.2, -4);
  expect(gateLift(inside, 23.8)).toBeCloseTo(0.352, 3);
  castleWalk(nav, inside, Math.cos(inside.yaw) * 6, -Math.sin(inside.yaw) * 6);
  expect(localCastle(inside).u).toBeLessThan(8.6);
});
it('shortens the follow camera on either approach and keeps its lens clear of both arches', () => {
  const at = (u: number, d: number, height: number) => ({ ...castlePoint(u, d), y: castle.y + height });
  for (const d of [-12.8, -7, 2.1]) {
    expect(gateCameraOpen(at(7.2, d, 2))).toBe(true);
    expect(gateCameraOpen(at(7.2, d, 4.6))).toBe(false);
    expect(gateCameraOpen(at(8.7, d, 2.6))).toBe(false);
    expect(gateCameraOpen(at(5.7, d, 2.6))).toBe(false);
    expect(gateCameraOpen(at(7.2, d, 0.3))).toBe(false);
  }
  expect(gateCameraOpen(at(7.2, 15, 2.6))).toBeUndefined();
  for (const sign of [-1, 1]) {
    let length = 1, peak = 0, shortest = 1;
    for (let n = -220; n <= 220; n++) {
      const current = gateCamera(castlePoint(7.2, sign * n / 10))?.length ?? 1;
      peak = Math.max(peak, Math.abs(length - current));
      shortest = Math.min(shortest, current);
      length = current;
    }
    expect(length).toBe(1);
    expect(shortest).toBeCloseTo(0.56);
    expect(peak).toBeLessThan(0.012);
  }
});
it('exports both wheels, the masonry, and a basket and envelope at the same scale', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(base + '/game/Arenberg.glb')).buffer,
    '',
  );
  function mesh(name: string) {
    const m = scene.getObjectByName(name) as Mesh;
    expect(m?.isMesh, name).toBe(true);
    m.geometry.computeBoundingBox();
    return m;
  }
  expect(mesh('Waterrad').userData.placements).toHaveLength(14);
  expect(mesh('Leien').geometry.boundingBox!.max.y).toBeGreaterThan(32);
  expect(mesh('Ballon').geometry.boundingBox!.max.y).toBeGreaterThan(25);
  expect(mesh('Mand').geometry.boundingBox!.min.y).toBeLessThan(0.12);
  for (const k of ['Gracht', 'Brug', 'Baksteen', 'Poort', 'Erker', 'Kalksteen']) mesh(k);
});
function launch() {
  const p = { ...boardingLawn, pitch: 0, riding: false, velocity: 0 };
  const trip = new BalloonTour();
  trip.start(p, 23.61);
  return { p, trip };
}
it('visits every district continuously, stays above the skyline and loops to Heverlee', () => {
  const { p, trip } = launch();
  const passed = [trip.title];
  expect(trip.canGlide).toBe(false);
  for (let i = 0; i < 30 * 360; i++) {
    const { x, z, yaw } = p;
    trip.update(p, 1 / 30, false, false);
    if (Math.hypot(p.x - x, p.z - z) > 1.61 || Math.abs(p.yaw - yaw) > 0.024 || !Number.isFinite(p.pitch))
      throw Error('Jump at ' + trip.title);
    if (i > 30 * 20 && trip.y < 143) throw Error('Low flight at ' + trip.title);
    if (!trip.title.startsWith('To ') && trip.title !== passed.at(-1)) passed.push(trip.title);
    if (passed.length > views.length) break;
  }
  expect(passed).toEqual([...views.map((v) => v.name), views[0].name]);
  expect(p.x).toBeCloseTo(lawn.x);
  expect(trip.canGlide).toBe(true);
});
it('holds any selected view and resumes toward its own next stop', () => {
  const { p, trip } = launch();
  trip.inside = true;
  for (const index of [6, 3, 5, 0, 7, 2, 1, 4]) {
    trip.visit(p, index);
    const here = views[index];
    expect(trip.title).toBe(here.name);
    expect(trip.inside && trip.paused && trip.canGlide).toBe(true);
    for (let i = 0; i < 30 * 8; i++) trip.update(p, 1 / 30, false, false);
    expect(p).toMatchObject({ x: here.x, z: here.z, yaw: here.yaw });
    trip.paused = false;
    for (let i = 0; i < 30 * 8; i++) trip.update(p, 1 / 30, false, false);
    expect(trip.title).toBe('To ' + views[(index + 1) % views.length].name);
    expect(Math.hypot(p.x - here.x, p.z - here.z)).toBeGreaterThan(0.5);
  }
});
it('can hold a viewpoint, look around, change altitude, skip and relaunch', () => {
  const { p, trip } = launch();
  trip.skip(p);
  const { x, z, yaw } = p;
  trip.paused = true;
  p.yaw += 0.63;
  for (let i = 0; i < 60 * 20; i++) trip.update(p, 1 / 60, true, false);
  expect(trip.atTop).toBe(true);
  for (let i = 0; i < 60 * 25; i++) trip.update(p, 1 / 60, false, true);
  expect(trip.atFloor).toBe(true);
  expect(p).toMatchObject({ x, z, yaw: yaw + 0.63 });
  trip.skip(p);
  expect(trip.title).toBe('Oude Markt');
  trip.start(p, 23.61);
  expect(trip.paused).toBe(false);
  expect(trip.canGlide).toBe(false);
  expect(trip.y).toBe(23.61);
});

it.each([30, 60, 120])('brakes over the launch lawn and settles under the burner at %i Hz', (hz) => {
  const { p, trip } = launch();
  const tick = (n: number, down = false) => {
    for (let i = 0; i < n * hz; i++) trip.update(p, 1 / hz, false, down);
  };
  tick(3);
  expect(trip.rate).toBeGreaterThan(7);
  tick(7, true);
  expect(trip.grounded).toBe(true);
  expect(trip.paused).toBe(true);
  expect(trip.motion.balance.roll).toBeCloseTo(0, 6);
  expect(trip.motion.balance.pitch).toBeCloseTo(0, 6);
  tick(1);
  expect(trip.y).toBeCloseTo(23.61);
  trip.paused = false;
  tick(19);
  expect(Math.hypot(p.x - lawn.x, p.z - lawn.z)).toBeGreaterThan(1);
  expect(Math.hypot(trip.motion.balance.pitch, trip.motion.balance.roll)).toBeGreaterThan(0.005);
  expect(trip.motion.balance.compression).toBeCloseTo(0, 2);
  for (let i = 0; i < views.length; i++) trip.skip(p);
  expect(trip.title).toBe(views[0].name);
  tick(23, true);
  expect(trip.grounded).toBe(true);
  expect(trip.y).toBeCloseTo(23.61);
});

it('separates the mill bridge from both rails and the castle bridge downstream', () => {
  expect(parkStop(millBank)).toBe('Watermolen');
  expect(parkStop(castlePoint(-57, -41))).toBe('Kasteelbrug');
  for (let i = 0; i <= 172; i++) {
    const u = -19 + i / 10;
    expect(nav.positionOpen(millBridge(u))).toBe(true);
    if (u >= -13.4 && u <= -1.8)
      for (const side of [-1, 1]) {
        expect(nav.positionOpen(millBridge(u, side * 1.448))).toBe(false);
      }
  }
});

it.runIf(live)('distributes all 32 paddles around each axle and keeps the lower tips in the mapped river', async () => {
  const { s } = decodeTile(Uint8Array.from(gunzipSync(readFileSync(join(tilesDir(), 'g/-2_-2.bin.gz')))).buffer);
  const xyz = [];
  for (const i of s.wi) xyz.push(-1500 + s.wp[4 * i] / 16, 1500 + s.wp[4 * i + 2] / 16, s.wp[4 * i + 1] / 16);
  const water = new SurfaceTriangles(Float32Array.from(xyz));
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(base + '/game/Arenberg.glb')).buffer,
    '',
  );
  const wheel = scene.getObjectByName('Waterrad') as Mesh;
  const vertices = wheel.geometry.getAttribute('position');
  const tips = new Map<number, Vector3>();
  for (let i = 0; i < vertices.count; i++) {
    const v = new Vector3().fromBufferAttribute(vertices, i);
    if (Math.hypot(v.y, v.z) < 2.55 || v.x < 0.76) continue;
    const k = Math.round((Math.atan2(v.y, v.z) * 16) / Math.PI);
    tips.set((k + 32) % 32, v);
  }
  expect(tips.size).toBe(32);
  const placements = wheel.userData.placements;
  for (let i = 0; i < 14; i += 7) {
    const [u, y, d, yaw] = placements.slice(i, i + 4);
    const hub = castlePoint(u, d, yaw);
    expect(hub.yaw).toBeCloseTo((3 * Math.PI) / 4, 4);
    const centre = millPoint(i === 0 ? -1.91 : -4.49, i === 0 ? 3.82 : 8.44);
    expect(Math.hypot(hub.x - centre.x, hub.z - centre.z)).toBeLessThan(0.001);
    for (let k = 0; k < 64; k++) {
      const angle = (Math.PI * k) / 32;
      const tip = Math.min(...Array.from(tips.values(), (v) => v.y * Math.cos(angle) - v.z * Math.sin(angle)));
      for (const side of [-0.765, 0.765]) {
        const level = water.elevation(hub.x + side * Math.cos(hub.yaw), hub.z - side * Math.sin(hub.yaw));
        expect(level).toBe(22.75);
        expect(level! - castle.y - y - tip).toBeGreaterThan(0.19);
        expect(level! - castle.y - y - tip).toBeLessThan(0.24);
      }
    }
  }
});

it('clears both roofs on the whole balloon tour including takeoff and return', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(base + '/game/Arenberg.glb')).buffer,
    '',
  );
  const transform = new Matrix4().makeRotationY(castle.yaw).setPosition(castle.x, castle.y, castle.z);
  const roofs = ['Leien', 'Molenlei'].map((name) => {
    const mesh = scene.getObjectByName(name) as Mesh;
    mesh.geometry.computeBoundingBox();
    return mesh.geometry.boundingBox!.clone().applyMatrix4(transform);
  });
  expect(roofs[1].max.y).toBeCloseTo(36.168, 2);
  const { p, trip } = launch();
  const here = new Vector3();
  let returning = false;
  for (let i = 0; i < 360 * 30; i++) {
    trip.update(p, 1 / 30, false, false);
    here.set(p.x, trip.y, p.z);
    // Expand the test to the width of the envelope even at basket level.
    for (const roof of roofs)
      if (roof.distanceToPoint(here) < 10) throw Error('Balloon near roof at ' + here.toArray());
    if (trip.title === views.at(-1)!.name) returning = true;
    if (returning && trip.title === views[0].name) break;
  }
  expect(returning).toBe(true);
  expect(trip.title).toBe(views[0].name);
});
