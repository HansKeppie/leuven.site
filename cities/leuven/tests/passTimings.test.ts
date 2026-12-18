import { expect, it, vi } from 'vitest';
import type { Engine } from '../../../web/src/engine/engine.ts';
import { measureFrames, passClock, type PassSample } from '../../../web/src/engine/passTimings.ts';

const sample = (): PassSample => ({ calls: 0, cpuMs: 0, gpuMs: 0 });

function device(supported = true) {
  const state = { available: false, disjoint: false, lost: false, busy: false };
  const ext = { TIME_ELAPSED_EXT: 4, GPU_DISJOINT_EXT: 8 };
  const api = {
    QUERY_RESULT_AVAILABLE: 11,
    QUERY_RESULT: 12,
    getExtension: () => (supported ? ext : null),
    isContextLost: () => state.lost,
    createQuery: vi.fn(() => ({})),
    deleteQuery: vi.fn(),
    beginQuery: vi.fn(() => {
      expect(state.busy).toBe(false);
      state.busy = true;
    }),
    endQuery: vi.fn(() => {
      expect(state.busy).toBe(true);
      state.busy = false;
    }),
    getParameter: vi.fn((key: number) => {
      expect(key).toBe(8);
      return state.disjoint;
    }),
    getQueryParameter: vi.fn((_: unknown, key: number) => {
      if (key === 11) return state.available;
      expect(state.available).toBe(true);
      expect(key).toBe(12);
      return 1_250_000;
    }),
  };
  return { state, api, gl: api as unknown as WebGL2RenderingContext };
}

it('polls without waiting, converts nanosecond results, and recycles only finished queries', () => {
  const { state, api, gl } = device();
  const clock = passClock(gl, 2);
  const a = sample(),
    b = sample();
  expect(clock.begin(a)).toBe(true);
  expect(clock.begin(b)).toBe(false);
  clock.end();
  clock.begin(sample());
  clock.end();
  clock.poll();
  expect(clock.pending).toBe(2);
  expect(clock.begin(b)).toBe(false);
  expect(b.gpuMs).toBeNull();
  state.available = true;
  clock.poll();
  expect(a.gpuMs).toBe(1.25);
  expect(clock.pending).toBe(0);
  clock.begin(b);
  clock.end();
  clock.poll();
  expect(b.gpuMs).toBe(1.25);
  expect(api.createQuery).toHaveBeenCalledTimes(2);
  clock.dispose();
  expect(api.deleteQuery).toHaveBeenCalledTimes(2);
});
it.each(['disjoint', 'lost'] as const)('rejects every outstanding measurement when the clock is %s', (key) => {
  const { state, api, gl } = device();
  const clock = passClock(gl);
  const a = sample(),
    b = sample();
  for (const entry of [a, b]) {
    clock.begin(entry);
    clock.end();
  }
  state.available = true;
  state[key] = true;
  clock.poll();
  expect(clock.discarded).toBe(2);
  expect(clock.pending).toBe(0);
  expect([a.gpuMs, b.gpuMs]).toEqual([null, null]);
  expect(api.getQueryParameter).not.toHaveBeenCalledWith(expect.anything(), api.QUERY_RESULT);
  if (key === 'lost') expect(api.getQueryParameter).not.toHaveBeenCalled();
  else {
    expect(api.getQueryParameter).toHaveBeenCalledTimes(2);
    expect(api.getQueryParameter.mock.invocationCallOrder[1]).toBeLessThan(api.getParameter.mock.invocationCallOrder[0]);
  }
  expect(api.deleteQuery).toHaveBeenCalledTimes(2);
  clock.dispose();
});
function setup(supported = true) {
  const { state, api, gl } = device(supported);
  const canvas = new EventTarget();
  const draw = vi.fn();
  const r = { getContext: () => gl, domElement: canvas, render: draw };
  class FakeEngine {
    r = r;
    frame() {
      r.render();
      r.render();
    }
  }
  const engine = new FakeEngine() as unknown as Engine;
  return { engine, canvas, state, api, r, draw, step: () => engine.frame(0.016, performance.now()) };
}
it('charges both renders, keeps interval timing and restores inherited frame and own render on CPU-only devices', async () => {
  const { engine, api, r, draw, step } = setup(false);
  const frame = engine.frame;
  const report = measureFrames(engine, 2, () => 'scene');
  expect(() => measureFrames(engine, 1, () => 'scene')).toThrow(/Already/);
  step();
  step();
  step();
  const result = await report;
  expect(result.gpuSupported).toBe(false);
  expect(result.frames).toHaveLength(2);
  expect(result.frames[0].passes.scene).toMatchObject({ calls: 2, gpuMs: null });
  expect(result.frames[1].intervalMs).toBeGreaterThanOrEqual(0);
  expect(api.createQuery).not.toHaveBeenCalled();
  expect(draw).toHaveBeenCalledTimes(6);
  expect(r.render).toBe(draw);
  expect(engine.frame).toBe(frame);
  expect(Object.hasOwn(engine, 'frame')).toBe(false);
});
it('measures at most one range per frame and groups consecutive draws', async () => {
  const { engine, api, state, step } = setup();
  const report = measureFrames(engine, 3, () => 'scene');
  state.available = true;
  step();
  step();
  step();
  step();
  const { frames } = await report;
  expect(api.beginQuery).toHaveBeenCalledTimes(2);
  expect(frames[0].gpuMs).toBe(1.25);
  expect(frames[0].passes.scene.gpuMs).toBeNull();
  expect(frames[1].gpuMs).toBeNull();
  expect(frames[1].passes.scene).toMatchObject({ gpuMs: 1.25, calls: 2 });
  expect(frames[2].passes.scene.gpuMs).toBeNull();
});
it('does not present a partial range when a second camera splits the draws', async () => {
  const { engine, api, state, step, r } = setup();
  const labels = ['scene', 'grade', 'scene'];
  let draw = 0;
  engine.frame = () => {
    draw = 0;
    for (const _ of labels) r.render();
  };
  const report = measureFrames(engine, 2, () => labels[draw++]);
  state.available = true;
  step();
  step();
  step();
  const { frames } = await report;
  expect(api.beginQuery).toHaveBeenCalledTimes(2);
  expect(frames[1].passes.scene).toMatchObject({ gpuMs: null, calls: 2 });
});
it('waits across animation frames for the last results and stops after a bounded tail', async () => {
  const { engine, api, r, draw, step } = setup();
  const report = measureFrames(engine, 1, () => 'scene');
  for (let i = 0; i < 31; i++) step();
  const result = await report;
  expect(result.discardedQueries).toBe(1);
  expect(result.frames[0].gpuMs).toBeNull();
  expect(api.deleteQuery).toHaveBeenCalledTimes(1);
  expect(r.render).toBe(draw);
});
it('removes all hooks and releases pending queries on context loss', async () => {
  const { engine, api, canvas, state, r, draw, step } = setup();
  const report = measureFrames(engine, 3, () => 'scene');
  step();
  state.lost = true;
  canvas.dispatchEvent(new Event('webglcontextlost'));
  await expect(report).rejects.toThrow(/context lost/);
  expect(api.deleteQuery).toHaveBeenCalledTimes(1);
  expect(r.render).toBe(draw);
  expect(Object.hasOwn(engine, 'frame')).toBe(false);
});
