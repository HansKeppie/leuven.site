import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import * as T from 'three';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { vaartstraatPoint as at, vaartstraatTile, vaartstraatFixtures } from '../../../shared/vaartstraatBridge.ts';
import { drapeOverlay } from '../../../web/src/engine/drapeOverlay.ts';
import { TrafficTile } from '../../../web/src/engine/trafficRoads.ts';
import { rollingTyre, tyreRadius, vehicle } from '../../../web/src/game/livingVehicles.ts';
import { roadVehicle } from '../../../web/src/game/roadMotion.ts';
import { playableGrid } from './playableGrid.ts';

describe.runIf(tilesCity() === 'leuven')('Vaartstraat towards Havenkant', () => {
  function crossing() {
    const buf = gunzipSync(readFileSync(join(tilesDir(), 'g/0_0.bin.gz')));
    const { s } = decodeTile(Uint8Array.from(buf).buffer, true);
    const original = s.sp.length / 4,
      water = s.wi.length;
    vaartstraatTile(s);
    Object.assign(s, drapeOverlay(s));
    return { s, original, water, drawn: new TrafficTile(500, -500, s), floor: readStreetGround(tilesDir()) };
  }

  it('replaces just the three disconnected structures, opens the channel and retains the one-way lane', () => {
    const { s, original, water, drawn } = crossing();
    const old = new Set<number>();
    for (const i of s.si) if (i < original) old.add(i);
    for (let i = 140; i < 240; i++) expect(old.has(i)).toBe(false);
    expect(old.has(139)).toBe(true);
    expect(old.has(240)).toBe(true);
    expect(s.wi.length - water).toBe(6);
    expect(s.ssurface.length).toBe(s.sp.length / 4);
    expect(s.sa.length).toBe(s.sp.length);
    let spans = 0;
    const { segments } = drawn;
    for (let k = 0; k < segments.length; k += 10) {
      const centre = at(9);
      if (!segments[k + 9] || Math.hypot(500 + segments[k] - centre.x, -500 + segments[k + 2] - centre.z) > 11.5)
        continue;
      expect(segments[k + 8]).toBe(17);
      spans++;
    }
    expect(spans).toBe(9);
    const grid = playableGrid();
    for (const f of vaartstraatFixtures()) expect(grid.positionOpen(f)).toBe(false);
  });

  it('keeps both pavements and the road open and continuous at 5 cm intervals', () => {
    const { drawn, floor } = crossing(),
      grid = playableGrid();
    expect(floor(129.01, -795.66) - floor(128.25, -795.01)).toBeLessThan(0.065);
    let mismatch = 0,
      deck = 0,
      jump = 0,
      blocked = 0;
    for (const side of [-5.1, -4, -3.3, -1.7, -1, 0, 1, 1.7, 3.3, 4, 5, 5.5]) {
      let last = 0,
        prev = 0;
      for (let i = -100; i <= 460; i++) {
        const d = i * 0.05,
          { x, z } = at(d, side);
        const a = floor(x, z),
          b = drawn.elevation(x, z, true)!;
        if (!grid.positionOpen({ x, z })) blocked++;
        if (i > -100) jump = Math.max(jump, Math.abs(a - last), Math.abs(b - prev));
        mismatch = Math.max(mismatch, Math.abs(a - b));
        if (d >= 0.2 && d <= 16) deck = Math.max(deck, Math.abs(a - b));
        last = a;
        prev = b;
      }
    }
    expect(blocked).toBe(0);
    expect(jump).toBeLessThan(0.005);
    expect(deck).toBeLessThan(0.00001);
    // Off the deck the height grid interpolates between surveyed points.
    expect(mismatch).toBeLessThan(0.025);
  });

  it('runs the same car in both directions without dropping any of its tyres', () => {
    const { drawn, floor } = crossing();
    const tyre = rollingTyre(),
      shell = vehicle('car', 0, true, true),
      mat = new T.MeshStandardMaterial();
    try {
      for (const dir of [-1, 1]) {
        const { root, update } = roadVehicle(0, shell, tyre, mat, floor);
        const start = at(dir === 1 ? -5 : 23),
          end = at(dir === 1 ? 23 : -5);
        root.rotation.y = Math.atan2(start.z - end.z, end.x - start.x);
        let error = 0,
          jump = 0;
        const previous: number[] = [];
        for (let i = 0; i <= 280; i++) {
          const { x, z } = at(dir === 1 ? -5 + i / 10 : 23 - i / 10);
          update(x, z, i ? 1 / 60 : 0);
          root.updateMatrixWorld(true);
          for (const [j, w] of root.children.slice(1).entries()) {
            const p = w.getWorldPosition(new T.Vector3());
            error = Math.max(error, Math.abs(p.y - tyreRadius - drawn.elevation(p.x, p.z, true)!));
            if (i) jump = Math.max(jump, Math.abs(p.y - previous[j]));
            previous[j] = p.y;
          }
        }
        expect(error).toBeLessThan(0.025);
        expect(jump).toBeLessThan(0.01);
      }
    } finally {
      tyre.dispose();
      shell.dispose();
      mat.dispose();
    }
  });
});
