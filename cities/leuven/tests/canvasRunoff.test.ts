import { expect, it } from 'vitest';
import * as T from 'three';
import { otomat } from '../../../shared/otomat.ts';
import { U } from '../../../web/src/engine/env.ts';
import { streetWind, windPeriod } from '../../../web/src/engine/streetWind.ts';
import { canopies } from '../../../web/src/game/canvasWind.ts';
import { outlet, canvasRunoff } from '../../../web/src/game/canvasRunoff.ts';

const wind = { x: 0.76604444, y: -0.64278761, w: 0.91 };
const ground = () => 31;
const cloth = canopies.Otomat;

it('drains at a low vertex of the moving hem and departs with its velocity', () => {
  const stream = outlet(0);
  const a = stream(-0.002, wind, 31, ground).p.clone();
  const b = stream(-0.001, wind, 31, ground).p.clone();
  const sample = stream(0.000001, wind, 31, ground);
  expect(sample.age).toBeCloseTo(0.000001);
  expect(sample.release.distanceTo(b)).toBeLessThan(0.001);
  expect(b.sub(a).multiplyScalar(1000).distanceTo(sample.v)).toBeLessThan(0.01);
  expect(Math.abs(sample.v.z)).toBeGreaterThan(0.001);
  expect(sample.release.y).toBeCloseTo(cloth.top - cloth.height, 1);
  // Compare all four neighbouring vertices to an independent evaluation
  // of the circular displacement in the cloth vertex shader.
  const ys = Array.from({ length: 4 }, (_, j) => {
    const u = cloth.centre + (j / 76 - 0.5) * cloth.span;
    const c = Math.cos(otomat.yaw),
      s = Math.sin(otomat.yaw),
      t = -cloth.lag;
    const d = (otomat.x + u * c + s * cloth.reach) * wind.x + (otomat.z - u * s + c * cloth.reach) * wind.y;
    const gust =
      0.43 +
      0.47 * Math.sin(2.15 * t - 0.22 * d) +
      0.28 * Math.sin(3.74 * t - 0.38 * d + 0.9) +
      0.12 * Math.sin(5.17 * t - 0.47 * d);
    const bend =
      wind.w *
      Math.max(
        -1.34,
        Math.min(
          1.34,
          1.04 * gust * (s * wind.x + c * wind.y) +
            0.16 * Math.sin(6.71 * t + u * 3.13) +
            0.074 * Math.sin(9.12 * t - u * 5.31),
        ),
      );
    return cloth.top - (cloth.height * Math.sin(bend)) / bend;
  });
  expect(sample.release.y).toBeCloseTo(Math.min(...ys), 7);
});

it('samples wind at separation without moving a falling bead back to the changing cloth', () => {
  const stream = outlet(0);
  const still = { ...wind, w: 0 };
  const seam = stream(-0.2, wind, 31, ground).p.x;
  const launch = stream(0.001, still, 31, ground);
  expect(launch.p.x).toBe(seam);
  expect(launch.v.length()).toBe(0);
  const falling = stream(0.4, wind, 31, ground);
  expect(falling.p.x).toBe(seam);
  expect(falling.p.z).toBeCloseTo(cloth.reach);
  expect(falling.velocity.y).toBeCloseTo(-9.81 * 0.4);
});

it('carries a bead downwind under gravity and expands a ring on the sloping pavement', () => {
  const floor = (x: number, z: number) => 31 + 0.035 * (x - otomat.x) - 0.017 * (z - otomat.z);
  const stream = outlet(0);
  const { hit } = stream(0.01, wind, 31, floor);
  const { p, release, v } = stream(0.5, wind, 31, floor);
  expect(p.y).toBeCloseTo(release.y + v.y * 0.5 - 9.81 * 0.125, 6);
  expect(Math.abs(p.x - release.x)).toBeGreaterThan(0.01);
  const at = stream(hit + 0.01, wind, 31, floor);
  const s = Math.sin(otomat.yaw),
    c = Math.cos(otomat.yaw);
  expect(at.p.y).toBeCloseTo(floor(otomat.x + c * p.x + s * p.z, otomat.z - s * p.x + c * p.z) - 31, 4);
  expect(at.size).toBe(0);
  const r = at.ripple;
  expect(r).toBeGreaterThan(0);
  expect(stream(hit + 0.15, wind, 31, floor).ripple).toBeGreaterThan(r);
  expect(stream(hit + 0.226, wind, 31, floor).ripple).toBe(0);
});

it('matches flight and contact at 30, 60 and 120 Hz, after a stall and at clock wrap', () => {
  for (let i = 0; i < 19; i++) {
    const snapshot = (hz: number, t: number) => {
      const drop = outlet(i);
      if (hz) for (let f = 0; f < 3 * hz; f++) drop(f / hz, wind, 31, ground);
      const { p, velocity, size, ripple } = drop(t, wind, 31, ground);
      return [...p.toArray(), ...velocity.toArray(), size, ripple];
    };
    const exact = snapshot(0, 3.55);
    for (const test of [snapshot(30, 3.55), snapshot(60, 3.55), snapshot(120, 3.55), snapshot(0, windPeriod + 3.55)]) {
      test.forEach((v, k) => expect(v).toBeCloseTo(exact[k], 7));
    }
  }
});

it('skips uploads and draws outside the view and reuses a still hem in reduced motion', () => {
  const scene = new T.Scene(),
    rain = canvasRunoff(scene, ground),
    { x, z } = otomat;
  const [drops, rings] = scene.children as T.InstancedMesh[];
  const camera = new T.PerspectiveCamera(65, 1, 0.04, 100);
  camera.position.set(x - 6, 32.4, z + 1.6);
  camera.lookAt(x, 32.4, z);
  const frame = (reduced = false) => {
    camera.updateMatrixWorld();
    const frustum = new T.Frustum().setFromProjectionMatrix(
      camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse),
    );
    rain.update(x, z, ground, frustum, reduced);
    return drops.instanceMatrix.version;
  };
  const save = streetWind.value.clone(),
    level = U.uShower.value;
  try {
    U.uShower.value = 1;
    streetWind.value.set(wind.x, wind.y, 0.8, wind.w);
    const first = frame();
    expect(drops.count).toBeGreaterThan(0);
    expect(drops.visible).toBe(true);
    expect(rings.visible).toBe(true);
    camera.rotateY(Math.PI);
    expect(frame()).toBe(first);
    expect(drops.visible || rings.visible).toBe(false);
    camera.rotateY(Math.PI);
    streetWind.value.w = 0;
    const frozen = frame(true);
    expect(drops.count).toBe(19);
    expect(rings.visible).toBe(false);
    for (let i = 0; i < 120; i++) expect(frame(true)).toBe(frozen);
    U.uShower.value = 0;
    expect(frame()).toBe(frozen);
    expect(drops.visible || rings.visible).toBe(false);
  } finally {
    U.uShower.value = level;
    streetWind.value.copy(save);
    rain.dispose();
  }
  expect(scene.children).toHaveLength(0);
});
