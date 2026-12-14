import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { Mesh } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir, tilesCity } from '../../../server/src/core/load.ts';
import { readStreetFixtures } from '../../../server/src/game/streetFixtures.ts';

import { cityGrid, WalkGrid } from '../../../shared/game.ts';
import {
  church,
  churchArrival,
  churchPoint,
  churchLocal,
  churchSteps,
  churchRoof,
  churchFixtures,
  atChurch,
  churchViews,
  naveOpen,
  naveWalk,
} from '../../../shared/sintMichiel.ts';
import { keys, prelude, maxSeconds, readMusic } from '../../../web/src/game/organ.ts';
import { ranks, tuning } from '../../../web/src/game/organSound.ts';
import { octave } from '../../../web/src/game/parkPiano.ts';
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

it('places the front steps and entrance clear of bollards and marks the roof for gliding', () => {
  expect(atChurch(churchArrival)).toBe(true);
  expect(nav.positionOpen(churchArrival)).toBe(true);
  for (let d = 2; d <= 13; d += 0.25) expect(nav.positionOpen(churchPoint(0, d)), String(d)).toBe(true);
  for (const p of churchFixtures()) expect(nav.positionOpen(p)).toBe(false);
  expect(atChurch(churchPoint(13, 2))).toBe(false);
  expect(churchSteps(churchArrival, 37)).toBe(0);
  expect(churchSteps(churchPoint(0, 2), 37) + 37).toBeCloseTo(church.y);
  expect(churchSteps(churchPoint(0, 4), 37)).toBeGreaterThan(churchSteps(churchPoint(0, 5), 37));
  expect(churchSteps(churchPoint(7, 4), 37)).toBe(0);
  const height = (u: number, d: number) => {
    const { x, z } = churchPoint(u, d);
    return churchRoof(x, z) - church.y;
  };
  expect(height(0, 8)).toBe(-Infinity);
  expect(height(0, 0)).toBeGreaterThan(32);
  expect(height(0, -29)).toBeGreaterThan(26);
  expect(height(-8.37, -31.214)).toBeGreaterThan(26);
  expect(height(13.1, -38.78)).toBeGreaterThan(25);
});

it('keeps every viewpoint connected to the nave and stops a sprint at the chairs, gallery and altar', () => {
  for (const p of churchViews) {
    const { u, d } = churchLocal(p);
    expect(naveOpen(u, d), p.title).toBe(true);
    expect(naveOpen(0, d)).toBe(true);
  }
  const go = (u: number, d: number, x: number, z: number) => {
    const p = churchPoint(u, d),
      target = churchPoint(x, z);
    naveWalk(p, target.x - p.x, target.z - p.z);
    const q = churchLocal(p);
    expect(naveOpen(q.u, q.d)).toBe(true);
    return q;
  };
  expect(go(0, -8.47, 0, -46).d).toBeCloseTo(-46);
  expect(go(0, -8.47, 0, -60).d).toBeGreaterThan(-47.65);
  expect(go(0, -8.47, 0, 9).d).toBeLessThan(-1.45);
  for (const s of [-1, 1]) {
    expect(Math.abs(go(0, -21, s * 10, -21).u)).toBeLessThan(1);
    expect(go(s * 8, -9, s * 8, -31).d).toBeCloseTo(-31);
    expect(go(s * 3, -8.27, s * 3, -31).d).toBeGreaterThan(-10);
    expect(naveOpen(s * 5.94, -6.46)).toBe(false);
  }
  expect(naveOpen(5.31, -34)).toBe(false);
  expect(naveOpen(-5.96, -43.89)).toBe(false);
  expect(naveOpen(2.82, -4.2)).toBe(false);
});

it('tunes the five stops across three octaves and keeps the original prelude playable', () => {
  expect(keys.length).toBe(octave.length);
  expect(new Set(keys).size).toBe(keys.length);
  expect(ranks.map((r) => r.ratio)).toEqual([0.5, 1, 1, 2, 1]);
  expect(tuning(9)).toBeCloseTo(440);
  expect(tuning(-12)).toBeCloseTo(tuning(0) / 2);
  expect(tuning(24)).toBeCloseTo(tuning(0) * 4);
  expect(readMusic(JSON.stringify(prelude))).toEqual(prelude);
  expect(prelude.filter((n) => n.at === 0)).toHaveLength(2);
});

it('ignores malformed or out-of-range recordings without losing valid notes', () => {
  const first = prelude[0],
    last = prelude.at(-1)!;
  expect(readMusic(null)).toEqual([]);
  expect(readMusic('bad')).toEqual([]);
  expect(readMusic(JSON.stringify(new Array(513).fill(first)))).toEqual([]);
  const invalid = [
    null,
    {},
    ...[
      { note: 25 },
      { note: -13 },
      { note: 3.5 },
      { at: -1 },
      { at: '2' },
      { stops: 0 },
      { stops: 32 },
      { duration: 0 },
      { duration: 65000 },
      { at: 1000 * maxSeconds },
    ].map((n) => ({ ...first, ...n })),
  ];
  expect(readMusic(JSON.stringify([first, ...invalid, last]))).toEqual([first, last]);
});

it('links the stonework, nave, seating and organ pipes in the Blender model', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync(base + '/game/SintMichiel.glb')).buffer,
    '',
  );
  for (const [id, count] of Object.entries({
    Retabel: 1,
    Zuil: 8,
    Koorvenster: 1,
    Portaal: 1,
    LeienDaken: 1,
    Straatramen: 20,
    Schip: 1,
    Kapiteel: 14,
    Arcade: 12,
    Gordelboog: 7,
    Lichtbeuk: 30,
    Viering: 1,
    Stoel: 294,
    Preekstoel: 1,
    Hoogaltaar: 1,
    Paneel: 8,
    Zijkapellen: 1,
    Hoogzaal: 1,
    Orgelkas: 1,
    Pijpwerk: 102,
    Snijwerk: 1,
    Houtsnijwerk: 9,
    Bloemstuk: 2,
    Kaarsen: 2,
    Kruispijler: 4,
  })) {
    const part = scene.getObjectByName(id) as Mesh;
    expect(part?.isMesh, id).toBe(true);
    expect(
      part.parent?.children.filter((q) => (q as Mesh).geometry === part.geometry),
      id,
    ).toHaveLength(count);
    expect(part.geometry.getAttribute('color').count).toBe(part.geometry.getAttribute('position').count);
  }
});
