import { describe, it, expect } from 'vitest';
import { InstancedMesh, Matrix4, Raycaster, Scene, Vector3 } from 'three';
import { WalkGrid, jumpLift, moveRunner, type Fixture } from '../shared/game.ts';
import { contactShadows } from '../web/src/game/contact.ts';

const grid = (open = (x: number, z: number) => x >= 0 && z >= 0, fixtures: Fixture[] = []) => {
  const size = 64,
    bits = new Uint8Array((size * size) / 8);
  for (let z = 0; z < size; z++)
    for (let x = 0; x < size; x++) {
      const i = z * size + x;
      if (open(x, z)) bits[i >> 3] |= 1 << (i & 7);
    }
  return new WalkGrid({ width: size, height: size, x0: 0, z0: 0, step: 1 }, bits, fixtures);
};

describe('actor contact shadows', () => {
  it('keeps the edges of a shoe shadow equally close to a tilted street', () => {
    const scene = new Scene();
    const grade = (x: number, z: number) => x * .19 + z * .024;
    const shadows = contactShadows(scene, grade);
    shadows.add(2, grade(2, 4), 4, .73, false, 1, .23, .42);
    const mesh = scene.getObjectByName('Actor contact shadows') as InstancedMesh;
    const matrix = new Matrix4();
    mesh.getMatrixAt(0, matrix);
    for (const [x, z] of [[-.5, 0], [.5, 0], [0, -.5], [0, .5]]) {
      const sample = new Vector3(x, 0, z).applyMatrix4(matrix);
      expect(sample.y - grade(sample.x, sample.z)).toBeCloseTo(.022, 5);
    }
    shadows.dispose();
  });

  it('draws the shadow on the supporting side of a step', () => {
    const scene = new Scene();
    const shadows = contactShadows(scene, (x) => x > .10 ? .14 : 0);
    shadows.add(0, 0, 0, 0, false);
    const mesh = scene.getObjectByName('Actor contact shadows') as InstancedMesh;
    const extent = mesh.geometry.getAttribute('contactExtent');
    expect(extent.getX(0)).toBe(1);
    expect(extent.getY(0)).toBeCloseTo(.1);
    expect(mesh.instanceMatrix.getY(0)).toBeCloseTo(0);
    shadows.dispose();
  });
});

describe('street movement', () => {
  it('finds the nearest walkable drop and collides while sliding', () => {
    const nav = grid((x, z) => x < 22 && z < 48);
    expect(nav.nearest({ x: 1000, z: 1000 })).toEqual({ x: 21.5, z: 47.5 });
    const p = { x: 21, z: 18, yaw: 0, pitch: 0, riding: false, velocity: 0 };
    moveRunner(nav, p, { yaw: 0, pitch: 0, sprint: false, strafe: 1, forward: 1 }, 1);
    expect(p.x).toBeLessThan(22);
    expect(p.z).toBeLessThan(18);
  });
  it('does not cross narrow obstacles during a long update', () => {
    const nav = grid((x) => x !== 32);
    const p = { x: 30, z: 15 };
    nav.move(p, 30, 0);
    expect(p.x).toBeGreaterThan(31);
    expect(p.x).toBeLessThan(32);
    expect(nav.open(nav.index(p))).toBe(true);
  });
  it('jumps and lands', () => {
    expect(jumpLift(0, 375)).toBeCloseTo(.85);
    expect(jumpLift(0, 750)).toBe(0);
  });
});
