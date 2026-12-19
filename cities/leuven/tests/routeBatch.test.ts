import { afterEach, expect, it, vi } from 'vitest';
import { nextRouteTask, routeBatch } from '../../../web/src/game/routeBatch.ts';
import type { StreetRoute } from '../../../web/src/game/routes.ts';

const streets: StreetRoute[] = Array.from({ length: 193 }, (_, i) => [
  'path',
  0,
  String(i),
  [
    [i, i],
    [i, i + 1],
  ],
]);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('preserves the source order and IDs across a yield and stops if the player leaves', async () => {
  let t = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => t);
  const control = new AbortController();
  const ids: number[] = [];
  const add = (street: StreetRoute, id: number) => {
    expect(street).toBe(streets[id]);
    t += 0.05;
    ids.push(id);
  };
  const cancel = vi.fn(async () => control.abort());
  expect(await routeBatch(streets, control.signal, add, cancel)).toBe(false);
  expect(cancel).toHaveBeenCalledOnce();
  expect(ids).toEqual(streets.slice(0, 64).map((_, i) => i));
  expect(await routeBatch(streets, control.signal, add, cancel)).toBe(false);
  expect(ids.length).toBe(64);
  ids.length = 0;
  const yieldTask = vi.fn(async () => {});
  vi.stubGlobal('scheduler', { yield: yieldTask });
  expect(await routeBatch(streets, new AbortController().signal, add, nextRouteTask)).toBe(true);
  expect(ids).toEqual(streets.map((_, i) => i));
  expect(yieldTask).toHaveBeenCalledTimes(3);
});

it('uses a timer on browsers without scheduler and finishes short batches without a delay', async () => {
  let t = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => t);
  vi.stubGlobal('scheduler', undefined);
  const timer = vi.spyOn(globalThis, 'setTimeout');
  const signal = new AbortController().signal;
  const add = () => {
    t += 0.1;
  };
  await routeBatch(streets.slice(0, 64), signal, add, nextRouteTask);
  expect(timer).not.toHaveBeenCalled();
  await routeBatch(streets.slice(0, 65), signal, add, nextRouteTask);
  expect(timer).toHaveBeenCalledOnce();
});

it('advances at most one expensive group per animation frame', async () => {
  let t = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => t);
  const frames: FrameRequestCallback[] = [];
  vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => frames.push(cb));
  const add = vi.fn(() => {
    t += 0.1;
  });
  const control = new AbortController();
  const complete = routeBatch(streets, control.signal, add);
  expect(add).toHaveBeenCalledTimes(64);
  expect(frames).toHaveLength(1);
  frames.shift()!(10);
  await Promise.resolve();
  expect(add).toHaveBeenCalledTimes(128);
  control.abort();
  frames.shift()!(20);
  expect(await complete).toBe(false);
  expect(add).toHaveBeenCalledTimes(128);
});
