import { readFileSync } from 'node:fs';
import { BusTrip, streetRoute } from '../../../web/src/game/busTrip.ts';
import { Path, type BusRoute } from '../../../web/src/game/routes.ts';
import { it, expect, afterEach } from 'vitest';
import { Scene, Vector3, type InstancedMesh } from 'three';
import { clinicRoof as roof, platformPoint, platformLocal } from '../../../shared/gasthuisberg.ts';
import { U } from '../../../web/src/engine/env.ts';
import { clinicDrips } from '../../../web/src/game/clinicDrips.ts';

const wind = U.uRainSlope.value.clone(),
  rain = U.uShower.value;
afterEach(() => {
  U.uRainSlope.value.copy(wind);
  U.uShower.value = rain;
});
function trial() {
  const scene = new Scene();
  const floor = (x: number, z: number) => {
    const { u, d } = platformLocal({ x, z });
    return 51.81728 - 0.045 * u - 0.039 * d;
  };
  const flow = clinicDrips(scene, floor);
  const mesh = scene.children[0] as InstancedMesh;
  const point = (i: number) => new Vector3().fromArray(mesh.instanceMatrix.array, 16 * i + 12).add(mesh.position);
  U.uShower.value = 1;
  U.uRainSlope.value.set(0.08, 0.27);
  return { scene, flow, mesh, point, floor };
}
it('collects on the graded board, then follows gravity with the wind captured at release', () => {
  const { flow, mesh, point, floor } = trial();
  const step = (dt: number) => flow.update(dt, roof, false, false, () => false);
  step(0.5);
  const p = point(0),
    start = platformPoint(-15 + 15 / 36, 2.033);
  expect(p.x).toBeCloseTo(start.x, 5);
  expect(p.z).toBeCloseTo(start.z, 5);
  expect(p.y).toBeCloseTo(floor(roof.x, roof.z) + 2.932 + 0.045 * (15 - 15 / 36), 5);
  step(0.06);
  const leaving = point(0).sub(p);
  U.uRainSlope.value.set(-0.2, -0.18);
  step(0.27);
  const fall = 4.905 * 0.3 ** 2,
    delta = point(0).sub(p);
  expect(delta.y).toBeCloseTo(-fall, 5);
  expect(delta.x).toBeGreaterThan(0.08 * fall);
  expect(delta.z).toBeGreaterThan(0.27 * fall);
  expect(delta.x).toBeCloseTo(100 * leaving.x, 3);
  expect(delta.z).toBeCloseTo(100 * leaving.z, 3);
  step(0.54);
  expect(mesh.count).toBeGreaterThan(3);
  for (let i = 0; i < 3; i++) {
    const q = point(i);
    const clearance = q.y - floor(q.x, q.z);
    expect(clearance).toBeGreaterThan(0);
    expect(clearance).toBeLessThan(0.08);
  }
  flow.dispose();
});
it('skips the bus, bounds both tiers and stops after the last few drips', () => {
  const { mesh, flow, point, scene } = trial();
  for (const mini of [false, true]) {
    for (let i = 0; i < 105; i++) {
      flow.update(1 / 30, roof, false, mini, (p) => p.x < roof.x);
      expect(mesh.count).toBeLessThanOrEqual(mini ? 54 : 108);
      for (let j = 0; j < mesh.count; j++) {
        const p = point(j);
        if (p.x < roof.x - 0.14) expect(p.y).toBeGreaterThan(54.7);
      }
    }
  }
  flow.update(0.2, roof, true, true, () => false);
  const stamp = mesh.instanceMatrix.version;
  flow.update(0.2, roof, true, true, () => false);
  expect(mesh.count).toBe(18);
  expect(mesh.instanceMatrix.version).toBe(stamp);
  U.uShower.value = 0;
  flow.update(2, roof, false, true, () => false);
  expect(mesh.visible).toBe(true);
  flow.update(1.5, roof, false, true, () => false);
  expect(mesh.visible).toBe(false);
  U.uShower.value = 1;
  flow.update(0.03, { x: 0, z: 0 }, false, false, () => false);
  expect(mesh.visible).toBe(false);
  flow.dispose();
  expect(scene.children).toHaveLength(0);
});

it('keeps the landing clear of a line 11 bus pulling in and leaving in crosswind', () => {
  const routes: BusRoute[] = JSON.parse(readFileSync('cities/leuven/static/game/buses.json', 'utf8'));
  const route = streetRoute(routes.find((r) => r.line === '11' && r.destination === 'Binnenringbus')!);
  const path = new Path(route.points);
  const stop = new BusTrip(route, path, 0);
  stop.arrive(route.stops.findIndex(([, name]) => name === 'Gasthuisberg Kliniek perron 1'));
  const { flow, mesh, point, floor } = trial();
  const bus = new BusTrip(route, path, stop.s - 18);
  const covers = (p: { x: number; z: number }) => bus.covers(p);
  U.uRainSlope.value.set(0, 0.47);
  let atStop = false,
    hits = 0,
    inside = 0;
  for (let i = 0; i < 20 * 30; i++) {
    bus.step(1 / 30, false);
    if (bus.wait > 0) atStop = true;
    flow.update(1 / 30, roof, false, false, covers);
    for (let j = 0; j < mesh.count; j++) {
      const p = point(j);
      if (bus.covers(p, 0)) inside++;
      const h = p.y - floor(p.x, p.z);
      if (h >= 0 && h < 0.08) hits++;
    }
  }
  expect(atStop).toBe(true);
  expect(bus.s).toBeGreaterThan(stop.s + 8);
  expect(hits).toBeGreaterThan(100);
  expect(inside).toBe(0);
  flow.dispose();
});
