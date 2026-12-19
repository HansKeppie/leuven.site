import { Vector3 } from 'three';
import { expect, it } from 'vitest';
import { bikeParking } from '../../../web/src/game/campusDetails.ts';
import { clinicShelter } from '../../../web/src/game/clinicShelter.ts';
import { roofPlane } from '../../../web/src/game/shelterMetal.ts';
import { rackRoof, slabRise } from '../../../web/src/game/bikeRack.ts';
import { clinicRoof } from '../../../shared/gasthuisberg.ts';

it.each([false, true])('isolates zinc rails below the rack roof, west = %s', (west) => {
  const g = bikeParking(west);
  const position = g.getAttribute('position'),
    tag = g.getAttribute('finishKind');
  const limits = new Set<number>();
  for (let i = 0; i < position.count; i++) {
    if (tag.getX(i) >= 0) continue;
    expect(tag.getX(i)).toBe(west ? -2 : -1);
    const x = position.getX(i),
      z = position.getZ(i),
      h = position.getY(i) - slabRise(west, x, z);
    expect(h).toBeGreaterThan(0.05);
    expect(h).toBeLessThan(1.09);
    expect(Math.abs(z)).toBeLessThan(1);
    limits.add(Math.round(x / 0.595));
  }
  g.dispose();
  expect(limits.size).toBe(11);
});

it('keeps reflection tags on the sloping platform rails and off the timber', () => {
  const { frame, glass, strips, boards } = clinicShelter();
  const pos = frame.getAttribute('position'),
    tag = frame.getAttribute('finishKind');
  let count = 0;
  for (let i = 0; i < tag.count; i++) {
    if (tag.getX(i) >= 0) continue;
    expect(tag.getX(i)).toBe(-3);
    expect(Math.abs(pos.getX(i))).toBeLessThan(clinicRoof.half);
    expect(Math.abs(pos.getZ(i))).toBeLessThan(clinicRoof.width / 2);
    expect(pos.getY(i) + 0.045 * pos.getX(i)).toBeLessThan(1.4);
    count++;
  }
  for (const g of [frame, glass, strips, ...boards]) g.dispose();
  expect(count).toBeGreaterThan(100);
});

it.each([false, true])('matches both triangles on the actual underside, west = %s', (west) => {
  const g = bikeParking(west),
    pos = g.getAttribute('position'),
    normals = g.getAttribute('normal');
  const planes = [roofPlane(west, 1), roofPlane(west, -1)];
  let count = 0;
  for (let i = 0; i < g.index!.count; i += 3) {
    const ids = [0, 1, 2].map((n) => g.index!.getX(i + n));
    if (!ids.every((n) => Math.abs(Math.abs(pos.getX(n)) - rackRoof.half) < 1e-5 && normals.getY(n) < -0.9)) continue;
    const centroid = ids
      .reduce((v, n) => v.add(new Vector3().fromBufferAttribute(pos, n)), new Vector3())
      .divideScalar(3);
    expect(Math.max(...planes.map(([a, b, c]) => a * centroid.x + b * centroid.z + c))).toBeCloseTo(centroid.y, 5);
    count++;
  }
  g.dispose();
  expect(count).toBe(2);
});
