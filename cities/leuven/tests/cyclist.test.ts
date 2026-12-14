import { expect, it } from 'vitest';
import * as T from 'three';
import { cyclist, cyclistShape } from '../../../web/src/game/cyclist.ts';

it.each([0, 1, 2, 3])(
  'keeps rider %i attached to the fork and cranks while rolling, stopping and restarting',
  (style) => {
    const shape = cyclistShape(style);
    const material = new T.MeshStandardMaterial();
    const a = cyclist(shape, material, 42),
      b = cyclist(shape, material, 42);
    const bone = (name: string) => a.root.getObjectByName(name)!;
    const fork = bone('Fork'),
      front = bone('Front wheel'),
      rear = bone('Rear wheel'),
      crank = bone('Cranks');
    const foot = bone('Shoe 1');
    const tip = (bone: T.Object3D, x: number, y: number, z: number) =>
      new T.Vector3(x, y, z).applyQuaternion(bone.quaternion).add(bone.position);
    const start = rear.rotation.z;
    let error = 0,
      contact = 0,
      roll = 0;
    for (let i = 0; i < 240; i++) {
      const dist = i >= 90 && i < 168 ? 0 : 4 / 60;
      const rate = i < 60 ? 1.52 : i > 180 ? -1.35 : 0;
      a.update(1 / 60, dist, rate);
      roll -= dist / 0.343;
      expect(Math.cos(rear.rotation.z - roll)).toBeCloseTo(1, 6);
      expect(front.rotation.z).toBe(rear.rotation.z);
      expect(front.rotation.y).toBe(fork.rotation.y);
      for (const side of [-1, 1]) {
        const arm = bone('Arm ' + side),
          forearm = bone('Forearm ' + side);
        const thigh = bone('Thigh ' + side),
          shin = bone('Shin ' + side),
          shoe = bone('Shoe ' + side),
          pedal = bone('Pedal ' + side);
        error = Math.max(
          error,
          tip(arm, 0, -0.263, 0).distanceTo(forearm.position),
          tip(forearm, 0, -0.255, 0).distanceTo(tip(fork, -0.11, 1.067, side * 0.204)),
          tip(thigh, 0, -0.423, 0).distanceTo(shin.position),
          tip(shin, 0, -0.423, 0).distanceTo(shoe.position),
          tip(crank, 0.161 * side, 0, 0.118 * side).distanceTo(pedal.position),
        );
        if (side < 0 || i < 90 || i > 200)
          contact = Math.max(contact, tip(shoe, 0.046, -0.1, 0).distanceTo(pedal.position));
      }
      if (i === 59) expect(a.root.rotation.x).toBeLessThan(-0.2);
      if (i === 166) {
        expect(foot.rotation.z).toBeLessThan(-0.9);
        expect(Math.abs(a.root.rotation.x)).toBeLessThan(0.001);
        expect(Math.abs(fork.rotation.y)).toBeLessThan(0.001);
      }
    }
    expect(error).toBeLessThan(0.001);
    expect(contact).toBeLessThan(0.001);
    expect(a.root.rotation.x).toBeGreaterThan(0.2);
    expect(b.root.getObjectByName('Rear wheel')!.rotation.z).toBe(start);
    expect(a.root.skeleton).not.toBe(b.root.skeleton);
    expect(a.root.geometry).toBe(b.root.geometry);
    a.root.skeleton.dispose();
    b.root.skeleton.dispose();
    shape.geometry.dispose();
    material.dispose();
  },
);

it('keeps spinning the wheels with the pedals at rest on the way into a stop', () => {
  const shape = cyclistShape(0),
    mat = new T.MeshStandardMaterial(),
    a = cyclist(shape, mat, 0.47);
  const crank = a.root.getObjectByName('Cranks')!.rotation;
  const wheel = a.root.getObjectByName('Rear wheel')!.rotation;
  expect(a.update(0.1, 0.4, 0)).toBe(false);
  const start = crank.z,
    rolling = wheel.z;
  expect(a.update(0.1, 0.35, 0, true)).toBe(true);
  expect(crank.z).toBe(start);
  expect(wheel.z).not.toBe(rolling);
  expect(a.update(0.1, 0, 0)).toBe(false);
  expect(a.update(0.1, 0.05, 0)).toBe(false);
  expect(crank.z).not.toBe(start);
  a.root.skeleton.dispose();
  shape.geometry.dispose();
  mat.dispose();
});
