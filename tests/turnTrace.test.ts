import { expect, test, vi } from 'vitest';
import { Mesh } from 'three';
import { TurnTrace, turnTrace } from '../web/src/engine/turnTrace.ts';

test('trace is opt-in and keeps the latest samples in recording order', () => {
  expect(turnTrace).toBeUndefined();
  const trace = new TurnTrace(2);
  trace.record('queue', 0, 'g', 1);
  trace.record('decode', 2, 'g', 5);
  trace.record('interval', 0, undefined, 60);
  expect(trace.snapshot()).toEqual([
    { phase: 'decode', start: 2, ms: 3, tile: 'g' },
    { phase: 'interval', start: 0, ms: 60 },
  ]);
});

test('first draw preserves material hooks and restores them after one submission', () => {
  const trace = new TurnTrace(), mesh = new Mesh();
  const before = vi.fn(), after = vi.fn();
  mesh.onBeforeRender = before;
  mesh.onAfterRender = after;
  trace.firstDraw(mesh, 'b');
  Reflect.apply(mesh.onBeforeRender, mesh, []);
  Reflect.apply(mesh.onAfterRender, mesh, []);
  expect(before).toHaveBeenCalledOnce();
  expect(after).toHaveBeenCalledOnce();
  expect(mesh.onBeforeRender).toBe(before);
  expect(mesh.onAfterRender).toBe(after);
  expect(trace.snapshot()).toMatchObject([{ phase: 'firstDraw', tile: 'b' }]);
});
