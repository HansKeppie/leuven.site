import { Vector3, Vector4 } from 'three';
import { expect, it } from 'vitest';
import { STREET_LAMP_LIGHTS } from '../../../web/src/engine/env.ts';
import { lampCells } from '../bake/lampCells.ts';

function fixture() {
  const origin = new Vector3(),
    planes = new Int32Array(16 * 3);
  const update = (eye: Vector3, lamps: Vector4[]) => lampCells(planes, origin, eye, lamps, lamps.length);
  function candidates(x: number, y: number, z: number) {
    const cell = (n: number) => Math.min(15, Math.max(0, Math.floor(n)));
    return (
      planes[3 * cell((x - origin.x) / 8)] &
      planes[3 * cell((y - origin.y) / 2) + 1] &
      planes[3 * cell((z - origin.z) / 8) + 2]
    );
  }
  return { update, candidates };
}
it('keeps both sides of each cell edge and clears the old lights when turning', () => {
  const { update, candidates } = fixture();
  const eye = new Vector3(-1696, 52, 48);
  const light = new Vector4(eye.x, 54, eye.z, 1);
  update(eye, [light, new Vector4(eye.x, 54, eye.z + 1, 1)]);
  for (const dx of [-0.001, 0.001])
    for (const dz of [-0.001, 0.001]) expect(candidates(eye.x + dx, 51.9, eye.z + dz)).toBe(3);
  update(eye, [light]);
  expect(candidates(eye.x, 51, eye.z)).toBe(1);
  update(eye, []);
  expect(candidates(eye.x, 51, eye.z)).toBe(0);
});

it('does not drop a visible lamp when the camera recentres all three axes', () => {
  const { update, candidates } = fixture();
  const sources = Array.from({ length: 10 }, (_, i) => new Vector4(960 + i, 33, -157 - i, 1));
  for (const step of [-0.01, 0, 0.01]) {
    update(new Vector3(960 + step, 30 + step, -160 + step), sources);
    expect(candidates(964, 30, -160)).toBe(1023);
  }
});

it('rejects the lower road light on the bridge overhead', () => {
  const { update, candidates } = fixture();
  update(new Vector3(-1203, 47, -367), [new Vector4(-1203, 49, -367, 1), new Vector4(-1203, 59, -367, 1)]);
  expect(candidates(-1203, 54, -367)).toBe(2);
  expect(candidates(-1203, 46, -367)).toBe(1);
});

it('never loses a possible contribution in a steep street, even beyond the last cell', () => {
  const { update, candidates } = fixture();
  let state = 457;
  const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) | 0) / 2147483648;
  for (let n = 0; n < 36; n++) {
    const eye = new Vector3(4500 * rand(), 30 + 20 * rand(), 2400 * rand());
    const lamps = Array.from(
      { length: STREET_LAMP_LIGHTS },
      () => new Vector4(eye.x + 75 * rand(), eye.y + 24 * rand(), eye.z + 75 * rand(), 1),
    );
    update(eye, lamps);
    for (const [i, lamp] of lamps.entries()) {
      for (const r of [0.02, 4, 10.8166]) {
        const ray = new Vector3(rand(), -Math.abs(rand()), rand()).normalize().multiplyScalar(r);
        expect(candidates(lamp.x + ray.x, lamp.y + ray.y, lamp.z + ray.z) & (1 << i)).toBe(1 << i);
      }
    }
  }
});
