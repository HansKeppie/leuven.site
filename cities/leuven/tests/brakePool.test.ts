import { Bone, Group, Vector3 } from 'three';
import { afterEach, expect, it } from 'vitest';
import { brakeLight, brakeUniforms } from '../../../web/src/engine/brakePool.ts';

afterEach(() => brakeLight());

it('carries the stop light on the sprung frame through a downhill lean and fork dive', () => {
  const bike = new Group(),
    frame = new Bone(),
    lens = new Group();
  bike.add(frame);
  frame.add(lens);
  lens.position.set(-0.834, 0.845, 0);
  lens.rotation.z = 0.176;
  bike.position.set(-1203, 54, -367);
  const centre = brakeUniforms.uBikeStop.value;
  const axis = brakeUniforms.uBikeRear.value;
  for (const angle of [0, -0.07, -0.025]) {
    bike.rotation.set(0.27, 1.13, -0.035, 'YZX');
    frame.rotation.z = angle;
    frame.position.set(-0.69, 0.315, 0);
    frame.position.sub(frame.position.clone().applyQuaternion(frame.quaternion));
    brakeLight(lens);
    const bulb = lens.getWorldPosition(new Vector3());
    expect(centre.w).toBe(1);
    expect(new Vector3().copy(centre).distanceTo(bulb)).toBeLessThan(1e-8);
    const rear = lens
      .localToWorld(new Vector3(-1, -0.26, 0))
      .sub(bulb)
      .normalize();
    expect(axis.distanceTo(rear)).toBeLessThan(1e-8);
    expect(axis.y).toBeLessThan(-0.25);
  }
  lens.visible = false;
  brakeLight(lens);
  expect(centre.w).toBe(0);
  lens.visible = true;
  brakeLight(lens);
  brakeLight();
  expect(centre.w).toBe(0);
});
