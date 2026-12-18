import type { Engine } from './engine.ts';
import type { WebGLRenderer } from 'three';

interface Elapsed {
  // A null result was not sampled, incomplete or invalidated. Zero is
  // reserved for a real timer result below the clock's resolution.
  gpuMs: number | null;
}

export interface PassSample extends Elapsed {
  calls: number;
  cpuMs: number;
}

interface TimerExtension {
  TIME_ELAPSED_EXT: number;
  GPU_DISJOINT_EXT: number;
}

type Pending = { query: WebGLQuery; sample: Elapsed };

/** Queries stay in flight until a later frame. Never wait for the GPU,
 * never nest elapsed queries and never reuse a query with an unread result. */
export function passClock(gl: WebGL2RenderingContext, limit = 16) {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2') as TimerExtension | null;
  const pending: Pending[] = [];
  const pool: WebGLQuery[] = [];
  let active: Pending | undefined;
  let discarded = 0;

  function discard() {
    for (const entry of pending) {
      entry.sample.gpuMs = null;
      gl.deleteQuery(entry.query);
    }
    discarded += pending.length;
    pending.length = 0;
  }
  function poll() {
    if (!ext) return;
    if (gl.isContextLost()) {
      discard();
      return;
    }
    let count = 0;
    while (count < pending.length && gl.getQueryParameter(pending[count].query, gl.QUERY_RESULT_AVAILABLE)) count++;
    // Test disjoint *after* availability, before trusting any of this batch.
    if (gl.getParameter(ext.GPU_DISJOINT_EXT)) {
      discard();
      return;
    }
    for (let i = 0; i < count; i++) {
      const { query, sample } = pending[i];
      const ns = gl.getQueryParameter(query, gl.QUERY_RESULT);
      if (sample.gpuMs !== null) sample.gpuMs = ns / 1e6;
      pool.push(query);
    }
    if (count) pending.splice(0, count);
  }
  return {
    supported: !!ext,
    get pending() {
      return pending.length;
    },
    get discarded() {
      return discarded;
    },
    poll,
    begin(sample: Elapsed) {
      if (!ext || active || pending.length >= limit) {
        sample.gpuMs = null;
        if (ext) discarded++;
        return false;
      }
      const query = pool.pop() ?? gl.createQuery();
      if (!query) {
        sample.gpuMs = null;
        discarded++;
        return false;
      }
      sample.gpuMs = 0;
      active = { query, sample };
      gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
      return true;
    },
    end() {
      if (active && ext) {
        gl.endQuery(ext.TIME_ELAPSED_EXT);
        pending.push(active);
        active = undefined;
      }
    },
    dispose() {
      this.end();
      discard();
      for (const query of pool) gl.deleteQuery(query);
      pool.length = 0;
    },
  };
}

interface FrameSample extends Elapsed {
  frame: number;
  intervalMs: number;
  cpuMs: number;
  passes: Record<string, PassSample>;
}

const recording = new WeakSet<Engine>();
// On tiled GPUs each query can force a command-buffer boundary. Timing
// every bloom mip and adding the results can charge queued work repeatedly.
// Rotate a single query per frame, grouping contiguous draws. Interleave
// independent whole-frame measurements as a check on the pass timings.
const schedule = ['frame', 'scene', 'occlusion', 'frame', 'bloom', 'grade', 'frame', 'output', 'auxiliary'];
const auxiliary = new Set(['actorShadows', 'cityShadows', 'planarReflection']);

/** This module is loaded only on request. The hooks run for one finite
 * capture, including any close-up draws in the same animation frame. */
export function measureFrames(engine: Engine, count: number, label: () => string) {
  if (!Number.isInteger(count) || count < 1 || count > 1200) throw new RangeError('Choose between 1 and 1200 frames');
  if (recording.has(engine)) throw new Error('Already measuring this engine');
  const r = engine.r,
    gl = r.getContext() as WebGL2RenderingContext;
  if (gl.isContextLost()) throw new Error('WebGL context lost');
  const clock = passClock(gl);
  const frames: FrameSample[] = [];
  const draw = r.render,
    frame = engine.frame;
  const ownDraw = Object.hasOwn(r, 'render'),
    ownFrame = Object.hasOwn(engine, 'frame');
  let current: FrameSample | undefined,
    lastStart = 0,
    draining = 0,
    inside = false;
  let region = '',
    measuring = false,
    taken = false;
  recording.add(engine);
  const report = () => ({
    gpuSupported: clock.supported,
    discardedQueries: clock.discarded,
    gpuTiming: clock.supported ? 'Sampled elapsed times. GPU passes can overlap. Do not add them.' : 'CPU only',
    frames,
  });
  return new Promise<ReturnType<typeof report>>((resolve, reject) => {
    const lost = () => finish(new Error('WebGL context lost during timing'));
    const timeout = setTimeout(() => finish(new Error('Frame capture timed out')), Math.max(30000, count * 150));
    function finish(error?: unknown) {
      clearTimeout(timeout);
      r.domElement.removeEventListener('webglcontextlost', lost);
      if (ownDraw) r.render = draw;
      else Reflect.deleteProperty(r, 'render');
      if (ownFrame) engine.frame = frame;
      else Reflect.deleteProperty(engine, 'frame');
      recording.delete(engine);
      clock.dispose();
      if (error) reject(error);
      else resolve(report());
    }
    r.domElement.addEventListener('webglcontextlost', lost);
    r.render = function (this: WebGLRenderer, scene, camera) {
      if (!current || inside) return draw.call(this, scene, camera);
      const name = label();
      const sample = (current.passes[name] ??= { calls: 0, cpuMs: 0, gpuMs: null });
      inside = true;
      if (measuring && name !== region) {
        clock.end();
        measuring = false;
      }
      if (region === 'auxiliary' && auxiliary.has(name)) region = name;
      if (name === region && !measuring) {
        // Separate views split a pass into groups that cannot share one query.
        if (taken) sample.gpuMs = null;
        else {
          measuring = clock.begin(sample);
          taken = true;
        }
      }
      const start = performance.now();
      try {
        return draw.call(this, scene, camera);
      } finally {
        sample.cpuMs += performance.now() - start;
        sample.calls++;
        inside = false;
      }
    };
    engine.frame = function (dt, now) {
      const start = performance.now();
      try {
        // Charge an interval to the work preceding it, including the last
        // sampled frame. Allow a short tail for the last queries to arrive.
        const prev = frames.at(-1);
        if (prev && !prev.intervalMs) prev.intervalMs = start - lastStart;
        lastStart = start;
        clock.poll();
        if (frames.length < count) {
          current = { frame: frames.length, intervalMs: 0, cpuMs: 0, gpuMs: null, passes: {} };
          region = schedule[current.frame % schedule.length];
          taken = measuring = false;
          if (region === 'frame') clock.begin(current);
          frames.push(current);
        }
        const begin = performance.now();
        frame.call(this, dt, now);
        if (current) {
          clock.end();
          current.cpuMs = performance.now() - begin;
        } else if (!clock.pending || ++draining >= 30) finish();
      } catch (error) {
        finish(error);
        throw error;
      } finally {
        current = undefined;
      }
    };
  });
}
