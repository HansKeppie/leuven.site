import { expect, it, vi } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { Group, InstancedMesh, Scene, Matrix4, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tilesDir, tilesCity } from '../../../server/src/core/load.ts';
import { decodeTile } from '../../../shared/tileCodec.ts';
import { packedMesh, tracePackedMesh } from '../../../shared/packedMesh.ts';
import { vaartstraatPoint } from '../../../shared/vaartstraatBridge.ts';
import { inBasin, atPier, landing, localQuay, moorings, quay, slip, waterline } from '../../../shared/vaartkom.ts';
import { afloat, boatYaw, castOff, steer, gates, recoverBoat, cruiseStatus } from '../../../web/src/game/boating.ts';
import * as loader from '../../../web/src/game/pedestrian.ts';
import { vaartkom } from '../../../web/src/game/vaartkom.ts';

const captain = () => ({ ...quay(slip.u, slip.d), yaw: boatYaw(slip.heading), pitch: 0, riding: false, velocity: 0 });
const keys = (forward = 1, strafe = 0) => ({ forward, strafe, yaw: 0, pitch: 0, sprint: true });
it('keeps the dock accessible and avoids the pier, boats and quays at any angle', () => {
  expect(atPier(landing)).toBe(true);
  expect(inBasin(landing.x, landing.z)).toBe(false);
  expect(afloat(slip.u, slip.d, slip.heading)).toBe(true);
  expect(afloat(slip.u, slip.d, Math.PI / 2)).toBe(false);
  for (const { u, d } of moorings) expect(afloat(u, d, 0)).toBe(false);
  for (const heading of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) {
    const boat = { ...castOff(), u: 263, d: 14, heading };
    const p = captain();
    for (let i = 0; i < 320; i++) steer(boat, p, keys(), 0.1);
    expect(boat.blocked).toBeGreaterThan(0);
    expect(afloat(boat.u, boat.d, heading)).toBe(true);
    const end = localQuay(p.x, p.z);
    steer(boat, p, keys(-1), 2);
    expect(Math.hypot(end.u - boat.u, end.d - boat.d)).toBeGreaterThan(3);
    expect(boat.blocked).toBe(0);
  }
});
it('recovers in clear water off either quay and cancels the run with the best intact', () => {
  const p = captain();
  for (let u = 8; u <= 293; u++) {
    const reset = recoverBoat({ ...castOff(true), u, gate: 4, started: true, speed: -2, time: 12, blocked: 0.6 }, p);
    for (let i = 0; i < 36; i++) expect(afloat(reset.u, reset.d, (i * Math.PI) / 18)).toBe(true);
    expect(reset).toMatchObject({ speed: 0, heading: 0, turn: 0, blocked: 0, gate: -1, time: 0, started: false });
    expect(cruiseStatus(reset, 25.2)).toContain('Best 25.2 s');
    expect(p).toMatchObject({ ...quay(reset.u, reset.d), yaw: boatYaw(0) });
  }
});
it('starts on throttle, counts gates in order and freezes the finish time at low and high frame rates', () => {
  for (const hz of [15, 30, 60, 120]) {
    const p = captain(),
      boat = castOff(true);
    steer(boat, p, keys(0), 2);
    expect(boat.time).toBe(0);
    for (let i = 0; i < hz * 30 && boat.gate < gates.length; i++) {
      const goal = gates[boat.gate];
      const error = Math.atan2(goal.d - boat.d, Math.max(3, goal.u - boat.u)) - boat.heading;
      steer(boat, p, keys(1, Math.sign(error) * Number(Math.abs(error) > 0.07)), 1 / hz);
    }
    expect(boat.gate).toBe(7);
    const finish = boat.time;
    expect(finish).toBeGreaterThan(24);
    expect(finish).toBeLessThan(26);
    steer(boat, p, keys(0), 1);
    expect(boat.time).toBe(finish);
    expect(p.yaw).toBeCloseTo(boatYaw(boat.heading), 4);
  }
  const skipped = { ...castOff(true), u: gates[1].u, d: gates[1].d };
  steer(skipped, captain(), keys(), 0.1);
  expect(skipped.gate).toBe(0);
});
it('keeps free navigation untimed and permits looking around at rest', () => {
  const trip = castOff(),
    p = captain();
  p.yaw += 1;
  const look = p.yaw;
  steer(trip, p, keys(0), 4);
  expect(p.yaw).toBe(look);
  steer(trip, p, keys(), 5);
  expect(p.yaw).toBeCloseTo(boatYaw(trip.heading), 4);
  expect(trip.time).toBe(0);
  expect(trip.gate).toBe(-1);
  expect(trip.u).toBeGreaterThan(gates[0].u);
});

const surface = join(tilesDir(), 'g/0_0.bin.gz');
it.skipIf(!existsSync(surface) || tilesCity() !== 'leuven')(
  'matches the playable channel to the surveyed water surface',
  () => {
    const { s } = decodeTile(Uint8Array.from(gunzipSync(readFileSync(surface))).buffer, true);
    const water = packedMesh(s, 'w')!;
    const points = [...moorings, ...gates, slip];
    for (let u = 4; u < 293; u += 10) for (let d = 2; d < 35; d += 3) if (afloat(u, d, 0)) points.push({ u, d });
    for (const { u, d } of points) {
      const point = quay(u, d);
      expect(inBasin(point.x, point.z)).toBe(true);
      const hit = tracePackedMesh(water, 500, -500, { ...point, y: 60 }, { x: 0, y: -1, z: 0 }, 70);
      expect(hit?.point.y, JSON.stringify({ u, d })).toBeCloseTo(waterline, 2);
    }
  },
);
it('loads the Blender marina once, floats all 21 boats and the launch, and releases the harbour on exit', async () => {
  const file = readFileSync('cities/leuven/static/game/Haven.glb');
  const asset = await new GLTFLoader().parseAsync(Uint8Array.from(file).buffer, '');
  const load = vi.spyOn(loader, 'modelFile').mockResolvedValue(asset);
  const crew = vi.spyOn(loader, 'pedestrian').mockImplementation(() =>
    ({ root: new Group(), update: vi.fn(), dispose: vi.fn() }) as unknown as ReturnType<typeof loader.pedestrian>,
  );
  vi.stubGlobal('document', {
    createElement: () => ({
      getContext: () => ({ translate() {}, scale() {}, measureText: () => ({ width: 562 }), fillText() {} }),
    }),
  });
  const scene = new Scene(),
    harbour = vaartkom(scene, () => {}, true);
  const refresh = () => harbour.update(landing.x, landing.z, undefined, 0.016);
  try {
    harbour.update(97, 100, undefined, 1);
    expect(load).not.toHaveBeenCalled();
    refresh();
    refresh();
    await vi.waitFor(() => expect(harbour.ready).toBe(true));
    refresh();
    expect(load).toHaveBeenCalledTimes(1);
    expect(crew).toHaveBeenCalledTimes(2);
    // Check the whole return, including roof trim, in rendered world space.
    // The former rectangular mill stuck more than 3 m past the railing.
    const origin = vaartstraatPoint(0), normal = vaartstraatPoint(0, 1);
    const mill = scene.getObjectByName('H_Artois') as import('three').Mesh;
    const corners = mill.geometry.getAttribute('position');
    const vertex = new Vector3();
    mill.updateWorldMatrix(true, false);
    let nearest = -Infinity;
    for (let i = 0; i < corners.count; i++) {
      vertex.fromBufferAttribute(corners, i).applyMatrix4(mill.matrixWorld);
      nearest = Math.max(nearest, (vertex.x - origin.x) * (normal.x - origin.x) + (vertex.z - origin.z) * (normal.z - origin.z));
    }
    expect(nearest).toBeLessThan(-10.5);
    const left = new Set(moorings);
    for (const name of ['Jacht0', 'Jacht1', 'Jacht2']) {
      const batch = scene.getObjectByName(name) as InstancedMesh;
      for (let i = 0; i < batch.count; i++) {
        const local = new Matrix4();
        batch.getMatrixAt(i, local);
        const pos = new Vector3().setFromMatrixPosition(local.premultiply(batch.matrixWorld));
        expect(pos.y).toBeCloseTo(waterline);
        const { u, d } = localQuay(pos.x, pos.z);
        const match = Array.from(left).find((m) => Math.hypot(m.u - u, m.d - d) < 0.01);
        expect(match).toBeDefined();
        left.delete(match!);
      }
    }
    expect(left.size).toBe(0);
    const pos = scene.getObjectByName('Sloep')!.getWorldPosition(new Vector3());
    expect(pos.y).toBeCloseTo(waterline);
    expect(pos.x).toBeCloseTo(captain().x);
    expect(pos.z).toBeCloseTo(captain().z);
    for (const name of ['H_Entrepot', 'OPENBAAR ENTREPOT', 'OPEK', 'P_Steiger']) {
      expect(harbour.reflections).toContain(scene.getObjectByName(name));
    }
    expect(harbour.height(-19, -874)).toBeCloseTo(31.46, 2);
    expect(harbour.height(-26.64, -873.36)).toBeCloseTo(32.975, 2);
    const tower = quay(132, 61);
    expect(harbour.height(tower.x, tower.z)).toBeGreaterThan(75);
    harbour.update(97, 100, undefined, 1);
    expect(scene.children[0].visible).toBe(false);
    expect(harbour.reflections).toHaveLength(0);
  } finally {
    harbour.dispose();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  }
  expect(scene.children).toHaveLength(0);
});
