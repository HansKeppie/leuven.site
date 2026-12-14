import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import {
  hallPoint,
  hallLocal,
  hallTennis,
  passageWalk,
  seatArc,
  theatre,
  indoorShell,
  hallGround,
  hallDetails,
} from '../../../shared/indoor.ts';
import { clearPath } from '../../../shared/game.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { playableGrid } from './playableGrid.ts';

const tiles = tilesDir();
const nav = playableGrid();

it('keeps the turn beside the tennis fence open and the timber screen solid', () => {
  for (const margin of [-0.4, 0, 0.4]) {
    for (const [i, [u, v]] of passageWalk.slice(1).entries()) {
      const [a, b] = passageWalk[i];
      expect(clearPath(nav, hallPoint(a + margin, b + margin), hallPoint(u + margin, v + margin)), String(i)).toBe(
        true,
      );
    }
  }
  for (const [u, v] of [
    [-13, -16.22],
    [0.68, -18.34],
    [12, -21.59],
    [35.8, -7.2],
    [35.6, 1.42],
  ]) {
    expect(nav.positionOpen(hallPoint(u, v))).toBe(false);
  }
  for (const { u, v } of hallTennis) {
    expect(clearPath(nav, hallPoint(u, -17.18), hallPoint(u, -22.3))).toBe(true);
    expect(nav.positionOpen(hallPoint(u, v))).toBe(false);
  }
  expect(clearPath(nav, hallPoint(8.3, -23), hallPoint(8.3, -29))).toBe(true);
});

it('fits the curved stone seating around an open lawn', () => {
  const middle = hallPoint(theatre.u, theatre.v);
  expect(hallGround(middle.x, middle.z)).toBe('grass');
  expect(hallDetails.filter((p) => p.name === 'Zitboog')).toHaveLength(theatre.count);
  for (let i = 0; i < theatre.count; i++) {
    const angle = theatre.start + (i + 0.5) * theatre.angle;
    const near = seatArc(angle, 13.8),
      row = seatArc(angle, 18.3);
    expect(clearPath(nav, middle, hallPoint(near.u, near.v))).toBe(true);
    expect(nav.positionOpen(hallPoint(row.u, row.v))).toBe(false);
  }
  expect(clearPath(nav, hallPoint(-54, 44), middle)).toBe(true);
});

it.runIf(tilesCity() === 'leuven' && existsSync(join(tiles, 'b', '-1_-2.bin.gz')))(
  'corrects the heights of the indoor hall and the Arena in all three building layers',
  () => {
    for (const level of ['b', 'm', 'l']) {
      const far = level === 'l',
        cx = far ? -2000 : -500,
        cz = far ? 2000 : 1500;
      const buf = gunzipSync(readFileSync(join(tiles, level, far ? '-1_-1.bin.gz' : '-1_-2.bin.gz')));
      const { s, head } = decodeTile(Uint8Array.from(buf).buffer, level === 'b');
      if (level !== 'b') indoorShell(s, cx, cz);
      const seating = [],
        hall = [];
      for (let j = 0; j < s.p.length; j += 4) {
        const { u, v } = hallLocal(cx + s.p[j] / 16, cz + s.p[j + 2] / 16);
        if (u < -76 || u > 39 || v < -24 || v > 55) continue;
        if (s.a[j + 1] === 97) hall.push(s.p[j + 1] / 16);
        if (s.a[j + 1] === 130) seating.push(s.p[j + 1] / 16);
      }
      expect(Math.max(...hall), level).toBe(31.75);
      expect(Math.max(...seating), level).toBe(21.9375);
      if (level === 'b') {
        const top = new Map<string, number>();
        for (let i = 0; i < s.info.length; i += 7) top.set(head.names[s.info[i + 6]], s.info[i + 5] / 4);
        expect(top.get('Amfitheater')).toBe(26);
        expect(top.get('Indoor Atletiekhal')).toBe(33);
      }
    }
  },
);
