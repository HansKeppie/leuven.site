import { expect, it } from 'vitest';
import * as T from 'three';
import { campusCrossings, campusPoint, campusRise } from '../../../shared/gasthuisberg.ts';
import { axleOffset, tyreRadius } from '../../../web/src/game/livingVehicles.ts';
import { roadVehicle } from '../../../web/src/game/roadMotion.ts';

function cross(index: number, hz: number, pace: number) {
  const site = campusCrossings[index];
  const geometry = new T.BufferGeometry(),
    material = new T.MeshBasicMaterial();
  const floor = (x: number, z: number) => 51 + campusRise(x, z);
  const slot = index + 1;
  const car = roadVehicle(slot, geometry, geometry, material, floor);
  const { root, body } = car;
  const a = axleOffset('car', slot);
  const head = new T.Object3D();
  head.position.set(-0.31, 1.14, 0.36);
  body.add(head);
  const world = new T.Vector3(),
    pose = { yaw: site.yaw, steer: 0, reverse: false };
  const peaks = [0, 0],
    first = [Infinity, Infinity];
  let lift = 0,
    step = 0,
    error = 0,
    peak = 0,
    maxPitch = 0,
    last = 51 + head.position.y;
  try {
    for (let i = 0; i < Math.ceil((24 * hz) / pace); i++) {
      const u = -10 + (pace * i) / hz;
      const p = campusPoint(site, u, 0);
      car.update(p.x, p.z, i === 0 ? 0 : 1 / hz, pose);
      root.updateMatrixWorld(true);
      for (const wheel of root.children.slice(1)) {
        const q = wheel.getWorldPosition(world);
        error = Math.max(error, Math.abs(q.y - tyreRadius - floor(q.x, q.z)));
      }
      const y = head.getWorldPosition(world).y;
      if (u > -6) step = Math.max(step, Math.abs(y - last) * hz);
      last = y;
      if (Math.abs(u) > 5.5) continue;
      for (let j = 0; j < 2; j++) {
        const w = root.children[1 + j * 2];
        const rise = w.position.y - tyreRadius;
        const lag = body.position.y + (j ? -a : a) * Math.sin(body.rotation.z) - rise;
        if (lag < -0.00075) first[j] = Math.min(first[j], u);
        peaks[j] = Math.max(peaks[j], Math.abs(lag));
      }
      lift = Math.max(lift, Math.abs(body.position.y));
      peak = Math.max(peak, y - 51 - head.position.y);
      maxPitch = Math.max(maxPitch, Math.abs(body.rotation.z));
    }
    const p = campusPoint(site, 0, 0);
    car.update(p.x, p.z, 0, pose);
    expect(body.position.y).toBe(0);
    expect(body.rotation.z).toBe(0);
    return {
      index,
      pace,
      hz,
      step,
      lift,
      error,
      peak,
      maxPitch,
      front: peaks[0],
      rear: peaks[1],
      delay: first[1] - first[0],
      length: 2 * a,
    };
  } finally {
    geometry.dispose();
    material.dispose();
  }
}

it('drives both Gasthuisberg crossings at walking pace and road speed with independent front and rear motion', () => {
  const results = campusCrossings.flatMap((_, i) => [2, 11].flatMap((v) => [15, 30, 60].map((hz) => cross(i, hz, v))));
  for (const fast of results.filter((r) => r.hz === 60)) {
    for (const trial of results.filter((r) => r.index === fast.index && r.pace === fast.pace)) {
      expect(Math.abs(trial.peak - fast.peak)).toBeLessThan(0.002);
    }
  }
  for (const sample of results) {
    expect(sample.error).toBeLessThan(0.0001);
    expect(sample.step).toBeLessThan(sample.pace > 3 ? 0.65 : 0.13);
    expect(sample.peak).toBeGreaterThan(0.07);
    expect(sample.peak).toBeLessThan(0.15);
    expect(sample.maxPitch).toBeLessThan(0.08);
    expect(sample.front).toBeGreaterThan(sample.pace > 3 ? 0.012 : 0.001);
    expect(sample.rear).toBeGreaterThan(sample.pace > 3 ? 0.012 : 0.001);
    expect(Math.abs(sample.delay - sample.length)).toBeLessThan(0.9);
  }
});

it('settles into a sustained climb and separates road grade from brake dive', () => {
  const geometry = new T.BufferGeometry(),
    material = new T.MeshBasicMaterial();
  const floor = (x: number) => 41 + 0.08 * x;
  const car = roadVehicle(0, geometry, geometry, material, floor);
  try {
    car.update(0, 0, 0);
    for (let i = 1; i <= 180; i++) car.update(i * 0.1, 0, 1 / 60);
    expect(car.body.position.y).toBeCloseTo(0, 5);
    expect(car.body.rotation.z).toBeCloseTo(Math.atan(0.08), 5);
    for (let j = 1; j <= 6; j++) car.update(18 + 0.1 * j - 0.001 * j * j, 0, 1 / 60);
    expect(car.grade()).toBeCloseTo(Math.atan(0.08), 5);
    expect(car.body.rotation.z).toBeLessThan(car.grade() - 0.007);
  } finally {
    geometry.dispose();
    material.dispose();
  }
});
