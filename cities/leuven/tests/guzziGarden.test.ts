import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Frustum, Group, Matrix4, Mesh, PerspectiveCamera } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { trattoria } from '../../../shared/guzzi.ts';
import { gardenBreeze } from '../../../web/src/game/guzziGarden.ts';
import { U } from '../../../web/src/engine/env.ts';

it('attaches the 520 leaves to thirteen stems, pins the cloth and bakes shade on both sills', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Guzzi.glb')).buffer,
    '',
  );
  const garden = scene.getObjectByName('Guzzi_Garden') as Mesh;
  const room = scene.getObjectByName('Guzzi_Room') as Mesh;
  expect(room.geometry.getAttribute('_joint')).toBeUndefined();
  const { _root, _joint, _weight, position } = garden.geometry.attributes;
  const stems = new Map<number, Set<number>>();
  const leaves = new Set<string>(),
    hems = new Set<number>(),
    tips = new Set<string>();
  const sill = [new Set<number>(), new Set<number>()];
  let fixed = 0,
    loose = 0;
  for (let i = 0; i < position.count; i++) {
    const root = _root.getX(i),
      height = _joint.getX(i),
      w = _weight.getX(i);
    const y = position.getY(i);
    if (height === 0) {
      hems.add(root);
      if (!w) {
        fixed++;
        expect(y).toBeCloseTo(2.29, 5);
      }
      if (w === 1) {
        loose++;
        expect(y).toBeLessThan(2.18);
      }
    } else if (height < 0) {
      expect(y).toBeCloseTo(0.324, 5);
      sill[root < -1.02 ? 0 : 1].add(w);
    } else {
      const joints = stems.get(root) ?? new Set();
      joints.add(height);
      stems.set(root, joints);
      if (w === 0 && Math.abs(height - y) < 0.00001) leaves.add(root + ':' + height);
      if (w === 1) tips.add(root + ':' + height);
    }
  }
  expect(stems.size).toBe(13);
  expect([...stems.values()].every((s) => s.size === 49)).toBe(true);
  expect(tips.size).toBe(520);
  expect([...tips].every((j) => leaves.has(j))).toBe(true);
  expect(hems.size).toBe(2);
  expect(fixed).toBeGreaterThan(120);
  expect(loose).toBeGreaterThan(120);
  for (const s of sill) {
    expect(s.size).toBeGreaterThan(180);
    expect(Math.max(...s)).toBe(1);
    expect(Math.min(...s)).toBeLessThan(0.02);
  }
});

it('stops out of view, in still air and with reduced motion at narrow and wide aspect ratios', () => {
  const model = new Group(),
    room = new Group(),
    garden = new Group(),
    motion = gardenBreeze();
  room.name = 'Guzzi_Room';
  garden.name = 'Guzzi_Garden';
  model.add(room, garden);
  motion.bind(model);
  const old = U.uWave.value;
  try {
    for (const aspect of [375 / 760, 1.6]) {
      const cam = new PerspectiveCamera(65, aspect, 0.04, 1400);
      const view = (from: number, to: number, reduced = false) => {
        const a = trattoria.at(-1.02, from),
          b = trattoria.at(-1.02, to);
        cam.position.set(a.x, 41.6, a.z);
        cam.lookAt(b.x, 41.6, b.z);
        cam.updateMatrixWorld(true);
        const frustum = new Frustum().setFromProjectionMatrix(
          new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
        );
        motion.update({ eye: cam.position, frustum, motionStep: 0.1, reduced }, 40);
      };
      U.uWave.value = 0.26;
      view(3, -9.41);
      expect(garden.visible).toBe(true);
      const time = motion.wind.z;
      expect(motion.wind.w).toBeGreaterThan(0);
      view(-7.54, -2);
      expect(garden.visible).toBe(false);
      expect(motion.wind.z).toBe(time);
      view(-7.54, -10, true);
      expect(garden.visible).toBe(true);
      expect(motion.wind.w).toBe(0);
      expect(motion.wind.z).toBe(time);
      U.uWave.value = 0;
      view(-7.54, -10);
      expect(motion.wind.w).toBe(0);
      expect(motion.wind.z).toBe(time);
      U.uWave.value = 1;
      view(-7.54, -10);
      expect(motion.wind.w).toBe(1);
      expect(motion.wind.z).toBeGreaterThan(time);
      room.visible = false;
      view(3, -10);
      expect(garden.visible).toBe(false);
      room.visible = true;
    }
  } finally {
    U.uWave.value = old;
  }
});
