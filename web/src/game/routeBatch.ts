import type { StreetRoute } from './routes.ts';

export function nextRouteFrame(): Promise<void> {
  // A scheduler continuation can run again before the same paint.
  // Align the next group with the next animation frame when possible.
  if (typeof requestAnimationFrame === 'function')
    return new Promise((resolve) => requestAnimationFrame(() => resolve()));
  return nextRouteTask();
}

export function nextRouteTask(): Promise<void> {
  const agent = (globalThis as { scheduler?: { yield?(): Promise<void> } }).scheduler;
  return agent?.yield?.() ?? new Promise((resolve) => setTimeout(resolve, 0));
}

// Yield between entire routes. No partially indexed street or unstable
// numeric seed may reach a traffic update while the map is opening.
export async function routeBatch(
  streets: StreetRoute[],
  signal: AbortSignal,
  add: (route: StreetRoute, id: number) => void,
  pause = nextRouteFrame,
) {
  let start = performance.now();
  for (let id = 0; id < streets.length; id++) {
    if (signal.aborted) return false;
    add(streets[id], id);
    if ((id & 63) === 63 && id + 1 < streets.length && performance.now() - start > 2) {
      await pause();
      start = performance.now();
    }
  }
  return !signal.aborted;
}
