import { afterEach, expect, it } from 'vitest';
import * as T from 'three';
import { U, makeNoise } from '../../../web/src/engine/env.ts';
import { tyreSpray, waterDepth, miniDrops } from '../../../web/src/game/tyreSpray.ts';
import { roadVehicle, wheelContacts } from '../../../web/src/game/roadMotion.ts';
import { halfTrack, axleOffset } from '../../../web/src/game/livingVehicles.ts';

const floor = (x: number, z: number) => 0.024 * x + 0.02 * z + 3;
const initial = U.uNoise.value,
  shower = U.uShower.value;
afterEach(() => {
  if (U.uNoise.value !== initial) U.uNoise.value?.dispose();
  U.uNoise.value = initial;
  U.uShower.value = shower;
});
function trial() {
  const scene = new T.Scene(),
    spray = tyreSpray(scene);
  const car = roadVehicle(3, new T.BufferGeometry(), new T.BufferGeometry(), new T.MeshBasicMaterial(), floor);
  U.uNoise.value = new T.DataTexture(new Uint8Array([255]), 1, 1, T.RedFormat);
  U.uShower.value = 1;
  const eye = new T.Vector3(),
    { geometry } = spray.mesh;
  const step = (x: number, dt = 1 / 60, reduced = false, mini = false, steer = 0) => {
    car.update(x, 0, dt, { yaw: 0, steer, reverse: x < car.root.position.x });
    spray.update([car.root, car.root], car.root, eye, dt, reduced, mini);
  };
  return {
    scene,
    spray,
    car,
    eye,
    step,
    geometry,
    spawn: geometry.attributes.spawn,
    launch: geometry.attributes.launch,
  };
}

it('uses the street puddles on either side of the repeating texture boundary', () => {
  const noise = makeNoise();
  const image = noise.image as { width: number; height: number; data: Uint8Array };
  const depth = (x: number, z: number) => waterDepth(image, x, z, 1);
  expect(depth(995, -140.63)).toBe(0);
  expect(depth(995, -139.17)).toBe(1);
  expect(depth(996.5, -140.63)).toBeCloseTo(0.28, 2);
  expect(depth(-3.5, -140.63)).toBeCloseTo(depth(996.5, -140.63), 9);
  expect(depth(0.000001, 0)).toBeCloseTo(depth(-0.000001, 0), 4);
  expect(waterDepth(image, 995, -139.17, 0)).toBe(0);
  noise.dispose();
});

it.each([30, 60, 120])('samples equal distances along all four tracks at %i Hz, forward and reverse', (hz) => {
  for (const dir of [-1, 1]) {
    const { step, spawn, launch, geometry, spray } = trial();
    for (let i = 0; i <= hz / 2; i++) step((dir * 6 * i) / hz, 1 / hz);
    expect(geometry.instanceCount).toBe(4 * Math.floor(3 / 0.073));
    expect(spray.mesh.visible).toBe(true);
    for (let i = 0; i < geometry.instanceCount; i++) {
      const x = spawn.getX(i),
        z = spawn.getZ(i);
      expect(Math.abs(z)).toBeCloseTo(halfTrack, 5);
      expect(spawn.getY(i)).toBeCloseTo(floor(x, z) + 0.015, 5);
      expect(launch.getX(i) * dir).toBeLessThan(0);
      expect(launch.getZ(i) * z).toBeGreaterThan(0);
      expect(launch.getY(i)).toBeGreaterThan(0);
    }
    const version = (spawn as T.InstancedBufferAttribute).version;
    for (let i = 0; i < hz; i++) step(3 * dir, 1 / hz);
    expect((spawn as T.InstancedBufferAttribute).version).toBe(version);
    expect(spray.mesh.visible).toBe(false);
    expect(geometry.instanceCount).toBe(0);
    spray.dispose();
  }
});

it('turns the fan with the steered tyres and lifts more water at speed', () => {
  function start(speed: number) {
    const { step, car, launch, spawn, geometry } = trial();
    step(0);
    step(0.12, 0.12 / speed, false, false, 0.6);
    expect(geometry.instanceCount).toBe(4);
    for (let i = 0; i < 4; i++) {
      const w = wheelContacts(car.root)![i];
      const a = w.mesh.rotation.y;
      expect(spawn.getX(i)).toBeCloseTo(0.073 + (i < 2 ? 1 : -1) * axleOffset('van', 3));
      expect(Math.cos(a) * launch.getX(i) - Math.sin(a) * launch.getZ(i)).toBeLessThan(0);
      expect((Math.sin(a) * launch.getX(i) + Math.cos(a) * launch.getZ(i)) * w.z).toBeGreaterThan(0);
    }
    return launch;
  }
  const slow = start(1),
    quick = start(9);
  expect(quick.getY(0)).toBeGreaterThan(slow.getY(0) * 2);
  expect(quick.getW(0)).toBeGreaterThan(slow.getW(0) * 4);
});

it('never joins disconnected tracks, dry ground, teleports or reduced motion', () => {
  const { step, eye, geometry, spray, scene } = trial();
  step(0);
  step(0);
  step(0.004);
  step(8);
  expect(geometry.instanceCount).toBe(0);
  eye.x = 55;
  step(8.15);
  eye.x = 0;
  step(8.3);
  expect(geometry.instanceCount).toBe(0);
  step(8.45);
  expect(spray.mesh.visible).toBe(true);
  step(8.6, 1 / 60, true);
  expect(spray.mesh.visible).toBe(false);
  step(8.75);
  expect(geometry.instanceCount).toBe(0);
  U.uShower.value = 0;
  step(8.9);
  step(9.05);
  expect(spray.mesh.visible).toBe(false);
  U.uShower.value = 1;
  U.uNoise.value = new T.DataTexture(new Uint8Array([0]), 1, 1, T.RedFormat);
  step(9.2);
  step(9.35);
  expect(geometry.instanceCount).toBe(0);
  spray.dispose();
  expect(scene.children).toHaveLength(0);
});

it('keeps mini within one fixed ring even when a fast van fills it repeatedly', () => {
  const { step, geometry, spawn } = trial();
  for (let i = 0; i < 170; i++) step(-17 + i * 0.2, 1 / 60, false, true);
  expect(geometry.instanceCount).toBe(miniDrops);
  expect((spawn as T.InstancedBufferAttribute).updateRanges.reduce((s, r) => s + r.count, 0)).toBeLessThan(64);
  for (let i = 0; i < miniDrops; i++) expect(spawn.getX(i)).toBeGreaterThan(9);
  step(17, 0.2);
  expect(geometry.instanceCount).toBe(0);
});
