import { BoxGeometry, InstancedMesh, Matrix4, MeshBasicMaterial, Sphere } from 'three';
import { expect, it, vi } from 'vitest';
import { streetInstances, type Stamp } from '../../../web/src/game/streetInstances.ts';

function batch(stamps: Stamp[], ground = (_x: number, _z: number) => 0, roof?: [number, number]) {
  const mesh = new InstancedMesh(new BoxGeometry(), new MeshBasicMaterial(), stamps.length);
  mesh.count = 0;
  const bounds = vi.spyOn(mesh, 'computeBoundingSphere');
  const place = streetInstances(mesh, stamps, ground, roof);
  const attr = mesh.instanceMatrix;
  function pose(i: number) {
    const m = new Matrix4();
    mesh.getMatrixAt(i, m);
    return m.elements;
  }
  return { mesh, bounds, place, attr, pose };
}

it('keeps shadows and bounds in step with the visible prefix without resending the tail', () => {
  const { mesh, place, attr, bounds, pose } = batch([
    [0, 0, 0],
    [110, 0, 1, 2],
  ]);
  place(0, 0);
  expect(mesh.visible && mesh.count).toBe(2);
  const both = mesh.boundingSphere!.clone();
  attr.onUploadCallback();
  expect(attr.updateRanges).toEqual([]);
  place(8, 0);
  expect(bounds).toHaveBeenCalledTimes(1);
  place(-8, 0);
  expect(mesh.count).toBe(1);
  expect(mesh.boundingSphere!.radius).toBeLessThan(1);
  place(-200, 0);
  expect(mesh.visible).toBe(false);
  place(0, 0);
  expect(mesh.boundingSphere).toEqual(both);
  expect(attr.version).toBe(1);
  place(160, 0);
  expect(mesh.count).toBe(1);
  expect(pose(0)[12]).toBe(110);
  expect(pose(0)[0]).toBeCloseTo(2 * Math.cos(1));
  expect(mesh.boundingSphere!.center.x).toBeCloseTo(110);
  expect(attr.updateRanges).toEqual([{ start: 0, count: 16 }]);
});

it('merges deferred changes until the renderer sees the batch, including a changed height on return', () => {
  const heights = [4.1, 3.2, 1.7, 0];
  const { place, attr, pose } = batch(
    [
      [0, 0, 0, 1, 2.5],
      [1, 0, 0],
      [2, 0, 0],
      [3, 0, 0],
    ],
    (x) => heights[x],
  );
  place(0, 0);
  attr.onUploadCallback();
  heights[0] = 9;
  heights[2] += 1e-10;
  place(8, 0);
  expect(attr.version).toBe(1);
  place(1500, -1800);
  heights[3] = 5;
  place(0, 0);
  expect(attr.updateRanges).toEqual([{ start: 48, count: 16 }]);
  heights[1] = -1;
  place(0, 0);
  expect(attr.updateRanges).toEqual([{ start: 16, count: 48 }]);
  expect(pose(0)[13]).toBe(2.5);
  expect(pose(3)[13]).toBe(5);
  attr.onUploadCallback();
  heights[2] = 6;
  place(0, 0);
  expect(attr.updateRanges).toEqual([{ start: 32, count: 16 }]);
});

it('tracks both the footing and the common roof level across the visibility boundary', () => {
  let roof = 10,
    soil = 9.5;
  const { pose, attr, place, mesh } = batch(
    [
      [0, 0, 0],
      [4, 0, 0],
    ],
    (x) => (x ? soil : roof),
    [0, 0],
  );
  place(-110, 0);
  expect(mesh.count).toBe(2);
  attr.onUploadCallback();
  soil = 9.7;
  place(-100, 0);
  expect(attr.updateRanges).toEqual([{ start: 16, count: 16 }]);
  expect(pose(1)[13]).toBeCloseTo(9.66);
  attr.onUploadCallback();
  roof = 10.4;
  place(-92, 0);
  expect(attr.updateRanges).toEqual([{ start: 0, count: 32 }]);
  for (const i of [0, 1]) expect(pose(i)[5] + pose(i)[13]).toBeCloseTo(13.08);
  expect(mesh.boundingSphere).toBeInstanceOf(Sphere);
});
