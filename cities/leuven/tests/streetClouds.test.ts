import {
  DirectionalLight,
  FogExp2,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  ShaderLib,
  Vector3,
  type WebGLRenderer,
} from 'three';
import { expect, it } from 'vitest';
import { COMMON_FRAG, U } from '../../../web/src/engine/env.ts';
import { stormFront } from '../../../web/src/engine/sky.ts';
import { driftClouds, streetClouds } from '../../../web/src/engine/streetClouds.ts';
import { receiveStreetSun } from '../../../web/src/game/streetLighting.ts';
import { streetSky } from '../../../web/src/game/streetSky.ts';

it('advects the same distance at 15 and 60 Hz and freezes in reduced motion or calm air', () => {
  function travel(hz: number) {
    const deck = new Vector3();
    for (let i = 0; i < hz * 5; i++) driftClouds(deck, 0.8, -0.6, 2, 1 / hz, 0.5, false);
    return deck;
  }
  const a = travel(15),
    b = travel(60);
  expect(a.distanceTo(b)).toBeLessThan(1e-12);
  expect(a.x).toBeLessThan(0);
  expect(a.y).toBeGreaterThan(0);
  driftClouds(a, -1, 0, 9, 0.1, 0.5, true);
  driftClouds(a, -1, 0, 0, 0.1, 0.5, false);
  expect(a.distanceTo(b)).toBeLessThan(1e-12);
  driftClouds(a, 0, 1, 0, 0.1, 1, false);
  expect(a.z).toBeGreaterThan(b.z);
});

it('changes wind in the same minute without restarting the clouds or moving the map layer', () => {
  const sky = streetSky(new FogExp2(0), new DirectionalLight(), new HemisphereLight());
  const deck = U.uCloudDeck.value,
    before = deck.clone(),
    map = U.uCloudOff.value.clone();
  const t = Date.UTC(2026, 6, 12, 12, 15);
  try {
    expect(sky.update('day', t, { windMps: 2, windDir: 270 })).toBe(true);
    sky.drift(0.1, false);
    const mid = deck.clone();
    expect(mid.x).toBeLessThan(before.x);
    expect(sky.update('day', t + 100, { windMps: 2, windDir: 180 })).toBe(true);
    expect(deck).toEqual(mid);
    sky.drift(0.1, false);
    expect(deck.x).toBeCloseTo(mid.x, 10);
    expect(deck.y).toBeGreaterThan(mid.y);
    expect(sky.update('day', t + 200, { windMps: 0, windDir: 180 })).toBe(true);
    const calm = deck.clone();
    sky.drift(0.1, false);
    expect(deck).toEqual(calm);
    expect(U.uCloudOff.value).toEqual(map);
  } finally {
    deck.copy(before);
    sky.restore();
  }
});

it('projects identical density towards the sun for city surfaces, characters and the visible sky', () => {
  const surface = new MeshStandardMaterial();
  const actor = new Mesh(undefined, surface);
  receiveStreetSun(actor, true);
  const shader = { ...ShaderLib.standard, uniforms: {} } as Parameters<typeof surface.onBeforeCompile>[0];
  surface.onBeforeCompile(shader, {} as WebGLRenderer);
  for (const code of [stormFront, COMMON_FRAG, shader.fragmentShader]) expect(code).toContain(streetClouds);
  expect(shader.uniforms.uNoise).toBe(U.uNoise);
  expect(shader.uniforms.uCloudDeck).toBe(U.uCloudDeck);
  expect(shader.uniforms.uCloud).toBe(U.uCloud);
  expect(shader.fragmentShader).toContain('cloudLight(world)');
  expect(COMMON_FRAG).toContain('cloudLight(wp)');
  expect(stormFront).toContain('cloudUV(cameraPosition,d)');
  expect(stormFront).not.toContain('uTime');
  actor.geometry.dispose();
  surface.dispose();
});
