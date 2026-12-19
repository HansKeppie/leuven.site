import { readFileSync } from 'node:fs';
import { afterEach, expect, it, vi } from 'vitest';
import { Neighbourhood, type Detail } from '../../../shared/livingCity.ts';
import { dressingCells } from '../../../web/src/game/dressingCells.ts';
import { soundscape } from '../../../web/src/game/livingSound.ts';
import type { GameAudio } from '../../../web/src/game/audio.ts';

afterEach(() => vi.unstubAllGlobals());

it('keeps the original tile order and local sound sources across immediate jumps without idle time', () => {
  const items: Detail[] = JSON.parse(readFileSync('cities/leuven/static/game/dressing.json', 'utf8'));
  const grid = () => {
    const sound = soundscape(() => 2);
    const local = new Neighbourhood<Detail>();
    const calls: unknown[] = [];
    const audio = { audible: true, streetSound: (...p: unknown[]) => calls.push(p) } as unknown as GameAudio;
    return {
      add(item: Detail) {
        local.add(item[1], item[2], item);
        sound.add(item);
      },
      sample(x: number, z: number, now: number) {
        sound.update(audio, x, z, now, 14.2, 1, () => false);
        const near = [...local.near(x, z, 78)].filter(([, a, b]) => Math.hypot(x - a, z - b) <= 78);
        return { near, calls: calls.splice(0) };
      },
    };
  };
  const all = grid(),
    stream = grid(),
    seen = new Set<Detail>();
  for (const item of items) all.add(item);
  const visit = dressingCells(
    items,
    (block) => {
      for (const item of block) {
        if (seen.has(item)) throw Error('repeated detail');
        seen.add(item);
        stream.add(item);
      }
    },
    new AbortController().signal,
  );
  let now = 0;
  for (const [x, z] of [
    [-1972.61, 344.62],
    [-1979, 345],
    [967, -152],
    [0, 0],
    [64, -64],
    [71.9, -64],
    [-1194, -363],
    [-2047, 375],
    [-1972.61, 344.62],
  ]) {
    now += 500;
    visit(x, z);
    expect(stream.sample(x, z, now)).toEqual(all.sample(x, z, now));
  }
  expect(seen.size).toBeLessThan(items.length / 10);
});

it('limits prefetch to one ring, discards stale work and stops on exit', () => {
  const pending = new Map<number, IdleRequestCallback>();
  let serial = 0;
  vi.stubGlobal('requestIdleCallback', (job: IdleRequestCallback) => {
    pending.set(++serial, job);
    return serial;
  });
  vi.stubGlobal('cancelIdleCallback', (ticket: number) => pending.delete(ticket));
  function run(ms: number) {
    const [id, job] = [...pending][0];
    pending.delete(id);
    job({ didTimeout: false, timeRemaining: () => ms });
  }
  const abort = new AbortController(),
    seen: number[] = [];
  const items: Detail[] = [0, 144, 260, 1024, 1168, 1159, 867, 2048].map((x) => ['tree', x, 0, 0, 0]);
  const visit = dressingCells(items, (block) => seen.push(...block.map((b) => b[1])), abort.signal);
  visit(0, 0);
  run(1);
  expect(seen).toEqual([0]);
  visit(1024, 0);
  expect(pending.size).toBe(1);
  run(9);
  expect(seen).toEqual([0, 1024, 1168, 1159]);
  abort.abort();
  expect(pending.size).toBe(0);
  visit(2048, 0);
  expect(seen).toEqual([0, 1024, 1168, 1159]);
});
