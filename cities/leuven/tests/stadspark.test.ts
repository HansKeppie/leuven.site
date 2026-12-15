import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir, tilesCity } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';
import { cityGrid, WalkGrid } from '../../../shared/game.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import {
  bandstand,
  parkView,
  pondView,
  stageView,
  steps,
  stageWalk,
  stagePoint,
  stageLift,
  localStage,
  nearStage,
  deckHeight,
  clearParkTrees,
  water,
} from '../../../shared/stadspark.ts';
import { duckPose, duckWakes } from '../../../web/src/game/mallards.ts';
import { Echo, phrases, octave } from '../../../web/src/game/parkPiano.ts';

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

it('connects the park paths to the stage and stops at the grand piano', () => {
  for (const p of [parkView, pondView, stageView, steps]) expect(nav.positionOpen(p), JSON.stringify(p)).toBe(true);
  const player = { ...stageView };
  function move(stride: number) {
    const dx = stride * Math.sin(player.yaw),
      dz = stride * Math.cos(player.yaw);
    if (nearStage(player)) stageWalk(nav, player, dx, dz);
    else nav.move(player, dx, dz);
  }
  let h = 0;
  for (let i = 0; i < 100; i++) {
    move(-0.19);
    const y = stageLift(player, bandstand.y);
    expect(y).toBeGreaterThanOrEqual(h);
    h = y;
  }
  expect(bandstand.y + h).toBeCloseTo(deckHeight);
  expect(localStage(player).d).toBeCloseTo(-0.47, 1);
  for (let i = 0; i < 26; i++) move(0.19);
  expect(localStage(player).d).toBeCloseTo(4.5, 1);
  expect(nav.positionOpen(player)).toBe(true);
  const guard = stagePoint(3.8, -1);
  stageWalk(nav, guard, 4 * Math.sin(guard.yaw), 4 * Math.cos(guard.yaw));
  expect(localStage(guard).d).toBeLessThan(-0.35);
});

it('limits new park trees to the correct tile and roots them on the terrain', () => {
  const local = (x: number, z: number) => [(x - 500) * 16, 600, (z - 500) * 16, 120];
  const trees = Int16Array.from([...local(159, 493), ...local(211, 508), ...local(106, 507)]);
  expect(clearParkTrees(trees, 500, -500, () => 0)).toBe(trees);
  const result = clearParkTrees(trees, 500, 500, () => 40);
  expect([...result.slice(0, 4)]).toEqual(local(211, 508));
  expect(result[7]).toBe(186);
  expect(result[9]).toBe(640);
});

it('keeps both adults and four ducklings on water through a full lap', () => {
  const tile = join(tilesDir(), 'g/0_-1.bin.gz');
  const pond =
    live && existsSync(tile)
      ? packedMesh(decodeTile(Uint8Array.from(gunzipSync(readFileSync(tile))).buffer, true).s, 'w')
      : undefined;
  if (live) expect(pond).toBeDefined();
  for (let i = 0; i < 6; i++) {
    let last = duckPose(0, i).p;
    for (let t = 0.5; t <= 104; t += 0.5) {
      const { p } = duckPose(t, i);
      expect(Math.abs(p.y - water)).toBeLessThan(0.014);
      expect(p.distanceTo(last)).toBeLessThan(0.5);
      if (pond) {
        const hit = tracePackedMesh(pond, 500, 500, { x: p.x, y: 42, z: p.z }, { x: 0, y: -1, z: 0 }, 8);
        expect(hit?.point.y).toBe(water);
      }
      last = p;
    }
  }
});

it('turns the head into each bend, keeps spacing and paddles forwards for the full loop', () => {
  const initial = Array.from({ length: 6 }, (_, i) => duckPose(0, i));
  const beats = initial.map(() => 0);
  let prev = initial,
    speed = Infinity,
    gap = Infinity,
    turn = 0;
  for (let n = 1; n <= 104 * 60; n++) {
    const current = initial.map((_, i) => duckPose(n / 60, i));
    for (const [i, { p, yaw, stroke, look }] of current.entries()) {
      const q = prev[i];
      speed = Math.min(speed, 60 * ((p.x - q.p.x) * Math.sin(yaw) + (p.z - q.p.z) * Math.cos(yaw)));
      if (i) gap = Math.min(gap, p.distanceTo(current[i - 1].p));
      if (stroke >= 0 && q.stroke < 0) beats[i]++;
      turn = Math.max(turn, Math.abs(look));
    }
    prev = current;
  }
  expect(speed).toBeGreaterThan(0.42);
  expect(gap).toBeGreaterThan(0.69);
  expect(turn).toBeGreaterThan(0.38);
  expect(new Set(beats).size).toBe(6);
  expect(Math.min(...beats.slice(2))).toBeGreaterThan(Math.max(...beats.slice(0, 2)));
  for (const [i, { p }] of initial.entries()) expect(p.distanceTo(prev[i].p)).toBeLessThan(0.013);
});

it('trails ripples behind all six birds around both ends of the pond', () => {
  const wakes = duckWakes();
  const geometry = wakes.mesh.geometry,
    points = geometry.getAttribute('position'),
    colour = geometry.getAttribute('color');
  const count = points.count / 6;
  let front = -Infinity,
    off = 0;
  for (let j = 0; j <= 104 * 5; j++) {
    const t = j / 5;
    wakes.update(t);
    for (let i = 0; i < 6; i++) {
      const { p, yaw } = duckPose(t, i);
      for (let k = i * count; k < (i + 1) * count; k++) {
        front = Math.max(front, (points.getX(k) - p.x) * Math.sin(yaw) + (points.getZ(k) - p.z) * Math.cos(yaw));
        off = Math.max(off, Math.abs(points.getY(k) - water - 0.018));
      }
    }
  }
  expect(front).toBeLessThan(-0.03);
  expect(off).toBeLessThan(0.00001);
  expect(colour.getW(0)).toBeGreaterThan(0.5);
  expect(colour.getW(count - 1)).toBe(0);
  geometry.dispose();
  wakes.mesh.material.dispose();
});

it('allows a retry in each round and finishes on the top C', () => {
  const game = new Echo();
  expect(octave).toHaveLength(13);
  for (const [round, phrase] of phrases.entries()) {
    expect(game.play(phrase[0])).toBe('continue');
    expect(game.play(1)).toBe('retry');
    expect(game.round).toBe(round);
    expect(game.step).toBe(0);
    for (const n of phrase.slice(0, -1)) expect(game.play(n)).toBe('continue');
    expect(game.play(phrase.at(-1)!)).toBe(round === 4 ? 'complete' : 'next');
  }
  expect(game.round).toBe(5);
  expect(game.play(0)).toBe('complete');
});

it('includes the separate animated pieces of the park at street scale', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(base + '/game/Stadspark.glb')).buffer,
    '',
  );
  for (const name of [
    'Donatustoren',
    'Muziekkiosk',
    'Smeedwerk',
    'Podiumlicht',
    'Vleugel',
    'Oever',
    'Voorplein',
    'Parkbank',
    'Lantaarn',
    'Wilg',
    'Bladeren',
    'Tak',
    'Woerd',
    'Eend',
    'Kuiken',
    'Woerdkop',
    'Eendkop',
    'Kuikenkop',
    'Zwemvoet',
  ]) {
    const object = scene.getObjectByName(name) as Mesh;
    expect(object?.isMesh, name).toBe(true);
    expect(object.geometry.getAttribute('color'), name).toBeDefined();
    object.geometry.computeBoundingBox();
  }
  const limits = (scene.getObjectByName('Vleugel') as Mesh).geometry.boundingBox!;
  expect(limits.min.y).toBeCloseTo(deckHeight - bandstand.y, 1);
  expect(limits.max.y).toBeGreaterThan(2.42);
});
