import { DirectionalLight, FogExp2, HemisphereLight } from 'three';
import { expect, it } from 'vitest';
import { U } from '../../../web/src/engine/env.ts';
import { applySky, phenology, sunMoon } from '../../../web/src/engine/sky.ts';
import { updateTwilight } from '../../../web/src/engine/twilight.ts';
import { streetSky, streetSceneTime } from '../../../web/src/game/streetSky.ts';

const angle = (y: number) => (Math.asin(y) * 180) / Math.PI;
const summer = Date.UTC(2026, 7, 3, 14);

it('lets the disc set continuously while keeping the low-angle shadow camera stable', () => {
  const at = streetSceneTime('dusk', summer);
  let previous = Infinity;
  for (let i = 0; i < 80; i++) {
    const ms = at + i * 60000;
    const { sun } = sunMoon(ms);
    applySky(ms, { cloud: 0.12 }, { ...phenology(ms), wet: 0, snow: 0 });
    expect(angle(U.uSunDisc.value.y)).toBeCloseTo(sun.alt, 7);
    expect(angle(U.uSunDir.value.y)).toBeCloseTo(3.2, 7);
    expect(sun.alt).toBeLessThan(previous);
    previous = sun.alt;
  }
  expect(previous).toBeLessThan(-5);
});
it('keeps the rose band and glow smooth at palette boundaries and neutral in overcast, daylight and deep night', () => {
  for (const a of [-12, -8, -5, -2, 0, 3, 7, 15]) {
    updateTwilight(a - 0.001, 0);
    const before = [U.uLowAir, U.uAfterglow, U.uRose].map((c) => c.value.clone());
    updateTwilight(a + 0.001, 0);
    [U.uLowAir, U.uAfterglow, U.uRose].forEach((c, i) => expect(c.value.distanceTo(before[i])).toBeLessThan(0.001));
  }
  for (const a of [-90, -12, 15, 45, 90]) {
    updateTwilight(a, 0);
    expect(U.uTwilightMix.value).toBe(0);
  }
  updateTwilight(0, 0);
  expect(U.uTwilightMix.value).toBe(1);
  expect(U.uLowAir.value.z).toBeGreaterThan(U.uLowAir.value.x);
  expect(U.uAfterglow.value.x).toBeGreaterThan(U.uAfterglow.value.z);
  updateTwilight(0, 1);
  expect(U.uTwilightMix.value).toBe(0);
});
it('restores the original map sky on leaving a dusk preview', () => {
  applySky(summer, { cloud: 0.12 }, { ...phenology(summer), wet: 0, snow: 0 });
  const read = () => [
    U.uTwilightMix.value,
    ...[U.uLowAir, U.uAfterglow, U.uRose, U.uSunDisc, U.uSunDir].flatMap((c) => c.value.toArray()),
  ];
  const before = read();
  const sky = streetSky(new FogExp2(0), new DirectionalLight(), new HemisphereLight());
  sky.update('dusk', summer, { cloud: 0.12 });
  expect(angle(U.uSunDisc.value.y)).toBeCloseTo(2.4, 1);
  expect(U.uTwilightMix.value).toBe(1);
  sky.restore();
  expect(read()).toEqual(before);
});

it('tracks live time across minute boundaries without invalidating the shadow map each frame', () => {
  const sky = streetSky(new FogExp2(0), new DirectionalLight(), new HemisphereLight());
  const minute = Math.floor(streetSceneTime('dusk', summer) / 60000) * 60000;
  try {
    expect(sky.update('live', minute)).toBe(true);
    const shadow = U.uSunDir.value.clone();
    const first = U.uSunDisc.value.clone();
    expect(sky.update('live', minute + 30000)).toBe(false);
    expect(angle(U.uSunDisc.value.y)).toBeCloseTo(sunMoon(minute + 30000).sun.alt, 4);
    expect(U.uSunDisc.value.distanceTo(first)).toBeGreaterThan(0.001);
    expect(U.uSunDir.value).toEqual(shadow);
    sky.update('live', minute + 59999);
    const previous = U.uSunDisc.value.clone();
    expect(sky.update('live', minute + 60000)).toBe(true);
    expect(U.uSunDisc.value.distanceTo(previous)).toBeLessThan(1e-6);
  } finally {
    sky.restore();
  }
});
