import { expect, it, vi } from 'vitest';
import { Scene } from 'three';
import { U } from '../../../web/src/engine/env.ts';
import { streetRain } from '../../../web/src/game/streetRain.ts';

it('runs the café droplets during rain, holds them with reduced motion and resets on departure', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  try {
    const scene = new Scene();
    const weather = streetRain(scene);
    weather.update(0.5, 'clear', 0, false);
    expect(U.uPaneTime.value).toBe(0);
    weather.update(0.5, 'rain', 0);
    expect(U.uShower.value).toBeGreaterThan(0.5);
    expect(U.uPaneTime.value).toBe(0);
    weather.update(0.5, 'rain', 0, false);
    expect(U.uPaneTime.value).toBe(0.5);
    weather.update(0.5, 'rain', 0, true);
    expect(U.uPaneTime.value).toBe(0.5);
    for (let i = 0; i < 24; i++) weather.update(0.5, 'live', 1, false);
    expect(U.uPaneTime.value).toBe(0.5);
    weather.update(4, 'clear', 0, false);
    expect(U.uPaneTime.value).toBe(0.5);
    expect(U.uShower.value).toBeLessThan(0.01);
    weather.dispose();
    expect(U.uPaneTime.value).toBe(0);
    expect(U.uShower.value).toBe(0);
  } finally {
    vi.unstubAllGlobals();
  }
});
