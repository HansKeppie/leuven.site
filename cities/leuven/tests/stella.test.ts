import { readFileSync } from 'node:fs';
import { DoubleSide, Mesh, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { expect, it } from 'vitest';
import {
  breweryArrival,
  galleryEnd,
  inBrewery,
  localBrewery,
  stella,
  visitorAccess,
  visitorCamera,
  visitorPoint as point,
  visitorWalk,
} from '../../../shared/stella.ts';
import { checkBlender } from './checkBlender.ts';
import { playableGrid } from './playableGrid.ts';

const nav = playableGrid();

it('fits two visits to the brewery inside the street block, without changing street navigation', () => {
  const p = { ...breweryArrival };
  expect(nav.positionOpen(p)).toBe(true);
  expect(nav.positionOpen(point(0, 3.8))).toBe(false);
  for (let visit = 0; visit < 2; visit++) {
    for (const depth of [3.8, galleryEnd - 1, 3.8, -4.58]) {
      const q = point(0, depth);
      visitorWalk(nav, p, q.x - p.x, q.z - p.z);
      expect(localBrewery(p).depth).toBeCloseTo(depth);
      expect(inBrewery(p)).toBe(depth > 0);
    }
    expect(nav.positionOpen(p)).toBe(true);
  }
  for (const u of [-2, 2]) {
    const p = point(u, -4.58),
      q = point(u, 3.8);
    visitorWalk(nav, p, q.x - p.x, q.z - p.z);
    expect(localBrewery(p).depth).toBeLessThan(0);
  }
});
it('keeps walkers inside the gallery and the camera out of the hall', () => {
  for (const [u, d] of [
    [2.3, 4],
    [-3, 4],
    [1.8, 7.3],
    [-2.4, 11],
    [2.29, 13],
    [0, galleryEnd],
  ]) {
    expect(visitorAccess(u, d)).toBe(false);
    expect(visitorCamera(point(0, d))?.open({ ...point(u, d), y: stella.y + 1.65 })).toBe(false);
  }
});
it('keeps the sightline through the Blender entrance and gallery clear in both directions', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Stella.glb')).buffer,
    '',
  );
  checkBlender(scene, {
    metres: [33.74, 18.815, 27.972],
    tolerance: 0.02,
    parts: { Silo: 1, Bezoekers: 1, Onthaal: 1, Bezoekersgang: 1, Brouwzaal: 1, Kijkglas: 1 },
  });
  // The GLB contains the source rotor at its pivot. The game places
  // copies behind the gallery glass on the four kettle covers.
  const rotor = scene.getObjectByName('Kijkglas')!;
  rotor.position.set(-5.71 + 1.411, 1.484, -15.72);
  rotor.rotation.z = 1.088;
  scene.updateMatrixWorld(true);
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material.side = DoubleSide;
  });
  for (const x of [-0.68, 0, 0.68])
    for (const y of [0.22, 1.66, 2.1]) {
      const ray = new Raycaster(new Vector3(x, y, 2.45), new Vector3(0, 0, -1), 0, galleryEnd + 1.8);
      expect(ray.intersectObject(scene).map((hit) => hit.object.name)).toEqual([]);
      ray.set(new Vector3(x, y, -galleryEnd + .65), new Vector3(0, 0, 1));
      expect(ray.intersectObject(scene).map((hit) => hit.object.name)).toEqual([]);
    }
});
