import { expect, it, vi } from 'vitest';
import { Scene, Vector2 } from 'three';
import { U } from '../../../web/src/engine/env.ts';
import { streetRain } from '../../../web/src/game/streetRain.ts';

it('advects the rain without jumping on a wind change and keeps the shelter slope in sync', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  const wind = U.uWind.value.clone(),
    wave = U.uWave.value;
  const rain = streetRain(new Scene());
  try {
    const { clock, drift, uRainSlope } = rain.mesh.material.uniforms;
    expect(uRainSlope).toBe(U.uRainSlope);
    U.uWind.value.set(1, 0);
    U.uWave.value = 1;
    rain.update(0.25, 'rain', 0);
    const first = drift.value.clone();
    expect(first.x).toBeCloseTo(0.25 * 0.47 * 11.5);
    expect(first.y).toBe(0);
    U.uWind.value.set(0, -1);
    rain.update(0, 'rain', 0);
    expect(drift.value).toEqual(first);
    expect(uRainSlope.value).toEqual(new Vector2(0, -0.47));
    const falling = clock.value;
    rain.update(0.25, 'rain', 0, true);
    expect(clock.value).toBe(falling);
    expect(drift.value).toEqual(first);
    rain.update(0.25, 'rain', 0);
    expect(drift.value.x).toBeCloseTo(first.x);
    expect(drift.value.y).toBeCloseTo(-first.x);
    rain.update(120, 'rain', 0);
    expect(Math.abs(drift.value.y)).toBeLessThan(26);
    U.uWind.value.set(-1, 0);
    rain.update(10, 'clear', 0);
    expect(uRainSlope.value).toEqual(new Vector2(0, -0.47));
  } finally {
    rain.dispose();
    U.uWind.value.copy(wind);
    U.uWave.value = wave;
    vi.unstubAllGlobals();
  }
  expect(U.uRainSlope.value.length()).toBe(0);
});

it('keeps both ranks of canopy boards on the same grade as their backing', async () => {
  const { clinicShelter } = await import('../../../web/src/game/clinicShelter.ts');
  const { frame, glass, boards, strips } = clinicShelter();
  const flag = frame.getAttribute('finishKind'),
    p = frame.getAttribute('position');
  const edges = new Set<number>();
  for (let i = 0; i < flag.count; i++) {
    if (flag.getX(i) !== 1) continue;
    expect(Math.abs(p.getZ(i))).toBeGreaterThan(1.91);
    edges.add(Math.round(1000 * (p.getY(i) + 0.045 * p.getX(i))));
  }
  for (let i = 0; i < 4; i++) {
    expect(edges.has(2938 + i * 96)).toBe(true);
    expect(edges.has(3018 + i * 96)).toBe(true);
  }
  for (const g of [frame, glass, ...boards, strips]) g.dispose();
});
