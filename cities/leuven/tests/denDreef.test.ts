import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Mesh, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir, tilesCity } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';

import { dimensions, footprints } from '../../../shared/livingCity.ts';
import { cityGrid, WalkGrid } from '../../../shared/game.ts';

import {
  byGate,
  forecourt,
  ground,
  inGround,
  localPitch,
  penaltySpot,
  pitchWalk,
  riverside,
  riversideLaunch,
  stadiumFixtures,
  stadiumParking,
  stadiumPoint,
  stadiumRoof,
  stairsLift,
  tunnel,
} from '../../../shared/denDreef.ts';
import { Football, ballRadius, type Sound } from '../../../web/src/game/football.ts';
import { penaltyMarker } from '../../../web/src/game/penaltyMarker.ts';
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

it('locates the forecourt and keeps the stands and light towers clear of street and air traffic', () => {
  expect(stadiumRoof(riversideLaunch.x, riversideLaunch.z)).toBeCloseTo(riversideLaunch.y);
  expect(byGate(forecourt)).toBe(true);
  expect(stairsLift(forecourt, 24)).toBe(0);
  expect(stairsLift(stadiumPoint(0, 75), 24) + 24).toBeCloseTo(ground.y - 0.06);
  expect(stairsLift(stadiumPoint(0, 78), 24)).toBeGreaterThan(stairsLift(stadiumPoint(0, 79), 24));
  expect(nav.positionOpen(forecourt)).toBe(true);
  expect(byGate(tunnel)).toBe(false);
  expect(inGround(penaltySpot)).toBe(true);
  for (const p of stadiumFixtures()) expect(nav.positionOpen(p)).toBe(false);
  const height = (u: number, d: number) => {
    const { x, z } = stadiumPoint(u, d);
    return stadiumRoof(x, z) - ground.y;
  };
  expect(height(0, 0)).toEqual(-Infinity);
  expect(height(0, -38)).toBeGreaterThan(10);
  expect(height(0, 42)).toBeGreaterThan(15);
  expect(height(58, 0)).toBeGreaterThan(10);
  for (const s of [-1, 1]) for (const t of [-1, 1]) expect(height(s * 56.163, t * 39.407)).toBeGreaterThan(32);
});

it('keeps forecourt parking separate from the stands with room to pass', () => {
  const walls = stadiumFixtures();
  for (const site of stadiumParking) {
    const [kind, x, z, yaw] = site;
    const margin = dimensions[kind][1] / 2 + 0.72;
    expect(nav.positionOpen({ x, z })).toBe(false);
    expect(nav.positionOpen({ x: x - margin * Math.sin(yaw), z: z - margin * Math.cos(yaw) }), site.join(' ')).toBe(
      true,
    );
    const parts = footprints(site);
    for (const a of parts)
      expect(
        walls.some((b) => Math.hypot(a.x - b.x, a.z - b.z) < a.radius + b.radius),
        site.join(' '),
      ).toBe(false);
    walls.push(...parts);
  }
});

it('walks out of the players’ tunnel and slides along solid boundaries even on slow frames', () => {
  const p = { ...tunnel };
  function toward(u: number, d: number) {
    const q = stadiumPoint(u, d);
    pitchWalk(p, q.x - p.x, q.z - p.z);
    return localPitch(p);
  }
  expect(toward(20, 45).u).toBeLessThan(1.62);
  expect(toward(0, 0).d).toBeCloseTo(0);
  expect(toward(0, -100).d).toBeGreaterThan(-36);
  toward(0, 0);
  expect(toward(75, 0).u).toBeLessThan(52.03);
  toward(0, 0);
  expect(toward(-75, 0).u).toBeGreaterThan(-52.03);
  toward(14.77, 0);
  expect(toward(14.77, 45).d).toBeLessThanOrEqual(34);
});

const player = () => ({ ...penaltySpot, pitch: -0.075, velocity: 0, riding: false });
const idle = { yaw: penaltySpot.yaw, pitch: -0.075, forward: 0, strafe: 0, sprint: false };
function aim(p: ReturnType<typeof player>, d: number, y: number) {
  p.yaw = penaltySpot.yaw - d * 0.1;
  p.pitch = (y - 1.04) / 6.82 - 0.075;
}
it.each([
  [0, 1.04, 'Saved', 'save'],
  [3.25, 1.88, 'Goal', 'goal'],
  [-3.29, 1.92, 'Goal', 'goal'],
  [3.66, 1.1, 'Post', 'post'],
  [2.94, 2.44, 'Crossbar', 'post'],
  [4.12, 1.1, 'Wide', null],
  [3.34, 2.82, 'Over', null],
] as const)('aims at %s m across and %s m high for %s at different frame rates', (d, y, result, cue) => {
  for (const hz of [15, 30, 60, 144]) {
    const sounds: Sound[] = [];
    const p = player(),
      game = new Football((sound) => sounds.push(sound));
    game.start(p, true);
    aim(p, d, y);
    game.kick(p);
    game.kick(p);
    expect(game.attempts).toBe(1);
    expect(game.busy).toBe(true);
    for (let i = 0; i < hz; i++) game.step(p, idle, 1 / hz);
    expect(sounds[0]).toBe('kick');
    if (cue) expect(sounds.filter((s) => s === cue)).toHaveLength(1);
    expect(game.result).toBe(result);
    expect(game.goals).toBe(Number(result === 'Goal'));
    expect(game.ball.y).toBeGreaterThanOrEqual(ballRadius);
    if (result === 'Goal') {
      expect(game.net?.side).toBe(1);
      expect(game.ball.u).toBeLessThanOrEqual(54.565);
      expect(Math.abs(game.ball.d)).toBeLessThan(3.66);
    } else expect(game.net).toBeUndefined();
  }
});

it('draws an open outline, then a cross or check with identical ink and no in-flight marker', () => {
  const marker = penaltyMarker();
  const p = player(), game = new Football();
  const [back, ink] = marker.root.children as Mesh[];
  const paint = ink.material;
  const hit = (mesh: Mesh, x: number, y: number) => {
    marker.root.updateMatrixWorld(true);
    const origin = marker.root.localToWorld(new Vector3(x, y, 1));
    return new Raycaster(origin, new Vector3(1, 0, 0)).intersectObject(mesh).length > 0;
  };
  game.start(p, true);
  marker.update(game);
  expect(hit(back, 0, 0)).toBe(false);
  expect(hit(back, 0.165, 0)).toBe(true);
  expect(hit(ink, 0.165, 0)).toBe(false);
  expect(hit(ink, 0.25, 0)).toBe(true);
  expect(hit(back, 0.33, 0)).toBe(true);
  expect(hit(ink, 0.33, 0)).toBe(false);
  for (const [d, y, result] of [[0, 1.04, 'Saved'], [3.25, 1.88, 'Goal'], [4.12, 1.1, 'Wide']] as const) {
    aim(p, d, y);
    game.kick(p);
    marker.update(game);
    expect(marker.root.visible).toBe(false);
    game.step(p, idle, 1);
    marker.update(game);
    expect(game.result).toBe(result);
    expect(marker.root.visible).toBe(result !== 'Wide');
    if (marker.root.visible) {
      expect(ink.material).toBe(paint);
      expect(hit(back, 0, 0)).toBe(true);
      expect(hit(ink, -0.17, 0.17)).toBe(result === 'Saved');
      expect(hit(ink, -0.08, -0.21)).toBe(result === 'Goal');
    }
    game.step(p, idle, 1.36);
    marker.update(game);
    expect(marker.root.visible).toBe(true);
    expect(hit(back, 0, 0)).toBe(false);
  }
  game.leave();
  marker.update(game);
  expect(marker.root.visible).toBe(false);
  marker.dispose();
});

it('records a best score once per completed round and allows a replay', () => {
  const best: number[] = [],
    p = player(),
    game = new Football(undefined, (n) => best.push(n));
  game.start(p, true);
  for (const goals of [3, 0, 5]) {
    for (let i = 0; i < 5; i++) {
      expect(game.target.d).toBe(0);
      expect(game.complete).toBe(false);
      if (i < goals) aim(p, 3.25, 1.88);
      else aim(p, 4.12, 1.1);
      game.kick(p);
      game.step(p, idle, 2.36);
    }
    expect(game.complete).toBe(true);
    expect(game.goals).toBe(goals);
    expect(game.label).toBe('Play again (E)');
    game.kick(p);
    expect(game.attempts).toBe(0);
  }
  expect(best).toEqual([3, 5]);
  game.leave();
  game.kick(p);
  expect(game.active).toBe(false);
  expect(game.moving).toBe(false);
});

it('supports the stick for aiming, running out of the tunnel, dribbling and recalling', () => {
  const p = player(),
    game = new Football();
  game.start(p, true);
  game.step(p, { ...idle, forward: 1, strafe: 1 }, 0.3);
  expect(game.target.d).toBeGreaterThan(2);
  expect(game.target.y).toBeGreaterThan(1.9);
  game.start(p, false);
  expect(p).toMatchObject(penaltySpot);
  game.leave();
  game.start(p, false);
  expect(p).toMatchObject(tunnel);
  const run = { ...idle, forward: 1, yaw: p.yaw, sprint: true };
  for (let i = 0; i < 60; i++) game.step(p, run, 1 / 30);
  expect(inGround(p)).toBe(true);
  expect(game.ball.d).toBeLessThan(localPitch(p).d);
  game.kick(p);
  game.step(p, { ...run, forward: 0 }, 1);
  expect(game.possession).toBe(false);
  expect(game.label).toBe('Call ball (E)');
  expect(Number.isFinite(game.keeper.d)).toBe(true);
  game.kick(p);
  expect(game.possession).toBe(true);
  expect(game.ball.d).toBeCloseTo(localPitch(p).d - 0.68);
  expect(game.attempts).toBe(1);
  Object.assign(p, stadiumPoint(52, 0, -Math.PI / 2));
  game.step(p, { ...idle, yaw: p.yaw }, 0.02);
  expect(game.ball.u).toBeLessThan(52.5);
  expect(game.goals).toBe(0);
});

it('links the stands, floodlights, goals and balconies in the Blender model', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(base + '/game/DenDreef.glb')).buffer,
    '',
  );
  for (const [id, count] of Object.entries({
    Noordtribune: 8,
    Koptribune: 10,
    Hoofdtribune: 6,
    Spelerstunnel: 1,
    Reclame: 1,
    Onthaal: 1,
    Lichtmast: 4,
    Doel: 2,
    Hoekvlag: 1,
    Zitje: 1,
    Trui1: 1,
    Bal: 1,
    Woontoren: 1,
    Balkons0: 10,
    Balkons1: 9,
  })) {
    const part = scene.getObjectByName(id) as Mesh;
    expect(part?.isMesh, id).toBe(true);
    expect(
      part.parent?.children.filter((q) => (q as Mesh).geometry === part.geometry),
      id,
    ).toHaveLength(count);
    expect(part.geometry.getAttribute('color').count).toBe(part.geometry.getAttribute('position').count);
  }

  // Measure the actual exported meshes at the launch, the penthouse, the
  // roof plant and both edges of each long stand.
  scene.updateMatrixWorld(true);
  const top = (name: string, x: number, z: number) => {
    const ray = new Raycaster(new Vector3(x, 100, z), new Vector3(0, -1, 0));
    return ray.intersectObject(scene.getObjectByName(name)!, true)[0].point.y;
  };
  for (const [u, d, y] of [
    [-12, -9.61, 80.6],
    [0, 0, 83.44],
    [-3.43, 0.75, 84.99],
  ]) {
    const x = riverside.x + u * Math.cos(riverside.yaw) + d * Math.sin(riverside.yaw);
    const z = riverside.z - u * Math.sin(riverside.yaw) + d * Math.cos(riverside.yaw);
    expect(top('Riverside', u, d) + riverside.y).toBeCloseTo(y);
    expect(stadiumRoof(x, z)).toBeCloseTo(y);
  }
  for (const side of [-1, 1]) {
    const front = top('Stadion', 7, side * 38);
    const back = top('Stadion', 7, side * 57);
    expect(front - back).toBeCloseTo(0.75, 1);
    const p = stadiumPoint(7, side * 38);
    expect(stadiumRoof(p.x, p.z)).toBeGreaterThanOrEqual(ground.y + front);
  }
});

it('settles a sprint dribble within reach and plants before the player follows the shot', () => {
  const game = new Football(),
    p = player();
  game.start(p, true);
  game.start(p, false);
  const sprint = { ...idle, forward: 1, sprint: true };
  game.step(p, sprint, 0.12);
  const plant = localPitch(p);
  expect(game.ball.u - plant.u).toBeGreaterThan(0.8);
  game.kick(p);
  game.step(p, sprint, 0.288);
  expect(localPitch(p)).toEqual(plant);
  expect(game.ball.u - plant.u).toBeCloseTo(0.68, 4);
  expect(game.ball.d - plant.d).toBeCloseTo(0.143, 4);
  expect(game.ball.y).toBeCloseTo(ballRadius, 4);
  game.step(p, sprint, 0.25);
  expect(game.ball.u - plant.u).toBeGreaterThan(5);
  expect(localPitch(p).u - plant.u).toBeGreaterThan(0.9);
});

it('leaves the seven-metre landing target and a walking margin open on the centre grass', () => {
  for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) {
    const p = { x: ground.x + x, z: ground.z + z };
    expect(inGround(p)).toBe(true);
    expect(stadiumRoof(p.x, p.z)).toBe(-Infinity);
    expect(nav.positionOpen(p)).toBe(true);
  }
});
