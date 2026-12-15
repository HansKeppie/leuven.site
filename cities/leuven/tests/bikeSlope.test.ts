import { expect, it } from 'vitest';
import { tilesCity, tilesDir } from '../../../server/src/core/load.ts';
import { readStreetGround } from '../../../server/src/game/streetGround.ts';
import { crossingTyreHeight, heverleeGrade } from '../../../shared/heverlee.ts';
import { SurfaceTriangles } from '../../../shared/streetGround.ts';
import { heverleeCrossing } from '../../../web/src/game/heverlee.ts';
import { bikePose } from '../../../web/src/game/playerBike.ts';

it('matches both triangles of the rendered crossing and keeps the separate ramp surface', () => {
  const grade = heverleeGrade((x, z) => 34.3 + 0.02 * Math.cos(x * 1.8) - 0.03 * Math.sin(z * 2.4));
  const crossing = heverleeCrossing(grade);
  const geo = crossing.surface.geometry;
  const vertices = geo.attributes.position;
  const triangles = [];
  for (const i of geo.index!.array) triangles.push(vertices.getX(i), vertices.getZ(i), vertices.getY(i));
  const mesh = new SurfaceTriangles(Float32Array.from(triangles));
  crossing.dispose();
  for (const x of [-330.3, -329.88, -328.52]) {
    for (let z = 1913.05; z < 1917; z += 0.13) {
      expect(crossingTyreHeight(grade.pavement, x, z)).toBeCloseTo(mesh.elevation(x, z)!, 4);
    }
  }
  expect(crossingTyreHeight(grade.pavement, -335, 1941.3)).toBeUndefined();
});

it('places both contacts on an incline even with stale pitch after a turn', () => {
  const floor = (_x: number, z: number) => 24 + 0.26 * z;
  for (const yaw of [0, Math.PI]) {
    const { pitch, base } = bikePose(floor, 0, 24, 0, yaw, 0);
    for (const axle of [-0.53, 0.55]) {
      const expected = floor(0, axle * Math.cos(pitch) * Math.cos(yaw)) + 0.003;
      expect(Math.abs(base + axle * Math.sin(pitch) - expected)).toBeLessThan(0.0005);
    }
  }
});

it.runIf(tilesCity() === 'leuven')('holds the saddle steady on the steep Heverlee approach in either direction', () => {
  const floor = readStreetGround(tilesDir());
  const x = -330.3;
  for (const yaw of [0, Math.PI]) {
    let pitch = 0, last = 0, peak = 0;
    for (let z = 1906; z < 1922; z += 0.025) {
      const pose = bikePose(floor, x, floor(x, z), z, yaw, pitch);
      pitch = pose.pitch;
      peak = Math.max(peak, Math.abs(pitch));
      const seat = pose.base - 0.169 * Math.sin(pitch) + 0.848 * Math.cos(pitch);
      if (last && Math.abs(last - seat) > 0.004) throw Error('Saddle jump at ' + z);
      last = seat;
      const still = bikePose(floor, x, floor(x, z), z, yaw, pitch);
      if (Math.abs(still.base - pose.base) > 0.0001) throw Error('Unstable while stopped at ' + z);
    }
    expect(peak).toBeGreaterThan(0.09);
  }
});
