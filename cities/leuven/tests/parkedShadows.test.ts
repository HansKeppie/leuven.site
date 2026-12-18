import { expect, it } from 'vitest';
import { BufferGeometry, MeshBasicMaterial, Group, InstancedMesh, LOD, Mesh, MeshDepthMaterial } from 'three';
import { parkedShadows } from '../../../web/src/game/parkedShadows.ts';
import type { StreetProp } from '../../../web/src/game/nearbyProps.ts';

function bike(x: number) {
  const root = new Group();
  root.position.set(x, 20, 7);
  const close = new Mesh(),
    far = new Mesh();
  const lod = new LOD();
  lod.addLevel(close, 0);
  lod.addLevel(far, 16);
  root.add(lod);
  return { root, close, far };
}
it('casts nearby bicycle meshes with their placed transform and leaves LOD selection alone', () => {
  const a = bike(0),
    b = bike(33);
  a.close.visible = false;
  const visible = new Map([
    [0, a.root],
    [1, b.root],
  ]);
  const sites: StreetProp[] = [
    ['bike', 0, 7, 0],
    ['bike', 33, 7, 0],
  ];
  const sun = parkedShadows();
  try {
    expect(sun.updateProps(visible, sites, 0, 7)).toBe(true);
    expect(sun.props).toEqual([a.close]);
    expect(a.close.visible).toBe(false);
    expect(a.close.matrixWorld.elements.slice(12, 15)).toEqual([0, 20, 7]);
    expect(a.close.userData.depth).toBeInstanceOf(MeshDepthMaterial);
    expect(sun.updateProps(visible, sites, 0, 7)).toBe(false);
    expect(sun.updateProps(visible, sites, 33, 7)).toBe(true);
    expect(sun.props).toEqual([b.close]);
    visible.delete(1);
    expect(sun.updateProps(visible, sites, 33, 7)).toBe(true);
    expect(sun.props).toHaveLength(0);
  } finally {
    sun.dispose();
  }
});
it('invalidates the atlas on rack edits and removes the last parked bike', () => {
  const sun = parkedShadows();
  const rack = new InstancedMesh(new BufferGeometry(), new MeshBasicMaterial(), 2);
  try {
    expect(sun.updateBatches([])).toBe(false);
    expect(sun.updateBatches([rack])).toBe(true);
    rack.count = 1;
    expect(sun.updateBatches([rack])).toBe(true);
    expect(sun.batches[0]).toBe(rack);
    expect(sun.updateBatches([])).toBe(true);
    expect(sun.batches).toHaveLength(0);
  } finally {
    sun.dispose();
    rack.dispose();
  }
});
