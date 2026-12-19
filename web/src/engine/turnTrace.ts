import type { Object3D } from 'three';

type Sample = { phase: string; start: number; ms: number; tile?: string };
export class TurnTrace {
  private samples: Sample[] = [];
  private cursor = 0;
  constructor(private capacity = 50000) {}

  record(phase: string, start: number, tile?: string, end = performance.now()) {
    this.samples[this.cursor] = { phase, start, ms: end - start, tile };
    this.cursor = (this.cursor + 1) % this.capacity;
  }

  snapshot() {
    return this.samples.slice(this.cursor).concat(this.samples.slice(0, this.cursor));
  }

  firstDraw(root: Object3D, tile: string) {
    const trace = this;
    root.traverse(o => {
      const before = o.onBeforeRender, after = o.onAfterRender;
      let start: number;
      o.onBeforeRender = function (...args) {
        start = performance.now();
        before.apply(this, args);
      };
      o.onAfterRender = function (...args) {
        o.onBeforeRender = before;
        o.onAfterRender = after;
        trace.record('firstDraw', start, tile);
        after.apply(this, args);
      };
    });
  }
}

function enableTrace() {
  const trace = new TurnTrace();
  Object.assign(window, { turnTrace: trace });
  for (const type of ['keydown', 'keyup', 'pointerdown', 'pointermove', 'wheel', 'touchmove']) {
    window.addEventListener(type, event => trace.record(type, event.timeStamp), { passive: true, capture: true });
  }
  return trace;
}

export const turnTrace = typeof window !== 'undefined' && new URLSearchParams(location.search).has('turnTrace')
  ? enableTrace() : undefined;
