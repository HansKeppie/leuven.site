import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DoubleSide, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { emergencyRoom as room, spoedPlan as p, spoedArrival } from '../../../shared/spoed.ts';
import { playableGrid } from './playableGrid.ts';

it('crosses the right-hand lane on foot and keeps both green supports solid', () => {
  const nav = playableGrid();
  const here = { ...room.approach };
  expect(nav.positionOpen(here)).toBe(true);
  for (const goal of [room.entry, room.at(0.6, -5), room.at(0, -10.7), room.entry, room.approach]) {
    room.walk(nav, here, goal.x - here.x, goal.z - here.z);
    expect(Math.hypot(goal.x - here.x, goal.z - here.z)).toBeLessThan(0.005);
    if (goal !== room.approach) expect(spoedArrival(goal)).toBe(goal);
  }
  expect(nav.positionOpen(room.exit)).toBe(true);
  for (const d of [-0.9, -2.36, -7.45]) expect(spoedArrival(room.at(p.divider, d))).toBeUndefined();
  expect(spoedArrival(room.at(-4.57, -2.89))).toBeUndefined();
  expect(spoedArrival(room.at(4, 0))).toBeUndefined();
});

it('keeps the original portal open through the full approach to reception', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Spoed.glb')).buffer,
    '',
  );
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  expect(scene.getObjectByName('Spoed_Room')).toBeTruthy();
  for (const y of [0.65, 1.3, 1.89, 2.27]) {
    const distance = (x: number) =>
      new Raycaster(new Vector3(x, y, 3), new Vector3(0, 0, -1)).intersectObject(scene)[0]?.distance ?? Infinity;
    for (const x of [-0.51, 0, 0.51]) expect(distance(x)).toBeGreaterThan(15);
    expect(distance(p.divider)).toBeLessThan(3);
    expect(distance(3)).toBeLessThan(3);
  }
  for (const z of [-1, -5, -9, -11.4]) {
    const hit = new Raycaster(new Vector3(0.3, 1.57, z), new Vector3(0, -1, 0)).intersectObject(scene)[0];
    expect(hit.point.y).toBeCloseTo(p.floor, 3);
  }
  for (const x of [-5.98, -4.05, -2.9]) {
    const height = (z: number) =>
      new Raycaster(new Vector3(x, 1.57, z), new Vector3(0, -1, 0)).intersectObject(scene)[0].point.y;
    expect(height(-4.25)).toBeCloseTo(p.floor, 3);
    expect(height(-2)).toBeGreaterThan(p.floor);
    expect(height(0.28)).toBeCloseTo(p.floor - 0.28 - 0.16 * x, 1);
  }
  material.dispose();
});

it('takes a clear route between the chairs, the desk and the play table', () => {
  const nav = playableGrid();
  const here = { ...room.approach };
  for (const goal of [
    room.entry,
    room.at(0, -18.3),
    room.at(0, -16.33),
    room.at(-6.48, -16.33),
    room.at(-6.48, -18.61),
    room.at(0, -18.61 + 0.29),
    room.approach,
  ]) {
    room.walk(nav, here, goal.x - here.x, goal.z - here.z);
    expect(Math.hypot(goal.x - here.x, goal.z - here.z)).toBeLessThan(0.005);
  }
  for (const z of p.rows) expect(spoedArrival(room.at(-4.53, z))).toBeUndefined();
  for (const [x, z] of [
    [4.32, -15.65],
    [-8, -15.5],
    [1, -19.11],
    [2.5, -12.52],
  ])
    expect(spoedArrival(room.at(x, z))).toBeUndefined();
  for (let i = 0; i < 24; i++) expect(room.access(Math.cos(i) * 1.1, -16.95 + Math.sin(i) * 1.1)).toBe(true);
});

it('slides the glass and frames together, clears a sprint from either side and holds between arrivals', async () => {
  const { slidingDoors } = await import('../../../web/src/game/spoedLobby.ts');
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Spoed.glb')).buffer,
    '',
  );
  const tick = slidingDoors(scene);
  const a = scene.getObjectByName('Spoed_East_Lobby')!,
    b = scene.getObjectByName('Spoed_West_Screen')!;
  const eye = room.at(0, -5);
  for (const direction of [-1, 1]) {
    tick({ eye, motionStep: 0 });
    expect(a.position.x).toBe(0);
    for (let i = 0; i <= 16; i++) {
      const d = ((8 - i) * 6.8) / 15;
      tick({ eye, visitor: room.at(0.99, p.door + d * direction), motionStep: 1 / 15 });
      expect(a.position.x + b.position.x).toBeCloseTo(0);
      if (Math.abs(d) < 0.83) expect(a.position.x).toBeGreaterThan(1.51);
    }
    tick({ eye, motionStep: 0.33 });
    expect(a.position.x).toBeGreaterThan(1.51);
    for (let i = 0; i < 80; i++) tick({ eye, motionStep: 1 / 20 });
    expect(a.position.x).toBe(0);
    tick({ eye: room.at(0, p.door), motionStep: 0 });
    expect(a.position.x).toBeGreaterThan(1.51);
  }
});

it('rests all eight tyres on the concrete and keeps the foot route around the stretcher', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Spoed.glb')).buffer,
    '',
  );
  const fleet = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/SpoedFleet.glb')).buffer,
    '',
  );
  scene.add(fleet.scene);
  const bay = scene.getObjectByName('Spoed_Room')!;
  const material = new MeshBasicMaterial({ side: DoubleSide });
  scene.traverse((m) => {
    if (m instanceof Mesh) m.material = material;
  });
  for (const [i, x] of p.ambulances.entries()) {
    const unit = scene.getObjectByName('Spoed_Unit' + (i + 1) + '_Fleet')!;
    expect(unit).toBeTruthy();
    for (const side of [-1, 1])
      for (const axle of [1.887, -1.857]) {
        const ray = new Raycaster(
          new Vector3(x + side * 0.848, -0.6, p.vehicleDepth + axle * (i ? -1 : 1)),
          new Vector3(0, 1, 0),
        );
        expect(ray.intersectObject(unit)[0].point.y).toBeCloseTo(p.floor, 3);
        expect(ray.intersectObject(bay).some((hit) => Math.abs(hit.point.y - p.floor) < 0.001)).toBe(true);
      }
    for (const z of [-10.44, -7.64, -4.88]) expect(spoedArrival(room.at(x, z))).toBeUndefined();
  }
  expect(spoedArrival(room.at(p.trolley[0], p.trolley[1]))).toBeUndefined();
  for (let z = 0; z > -12.5; z -= 0.1) for (const x of [-1, 0, 1]) expect(room.access(x, z)).toBe(true);
  for (const z of [-3.74, -11.5]) for (let x = 0; x >= -8.8; x -= 0.1) expect(room.access(x, z)).toBe(true);
  material.dispose();
});

it('matches all twelve overhead strip reflections to the installed fixtures', async () => {
  const { bayStrips } = await import('../../../web/src/game/spoedLobby.ts');
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Spoed.glb')).buffer,
    '',
  );
  const lights = scene.getObjectByName('Spoed_Led')!;
  const mat = new MeshBasicMaterial({ side: DoubleSide });
  (lights as Mesh).material = mat;
  for (const x of bayStrips.x)
    for (let i = 0; i < 4; i++) {
      const z = bayStrips.first - i * bayStrips.step;
      const ray = new Raycaster(new Vector3(x, 1, z), new Vector3(0, 1, 0));
      expect(ray.intersectObject(lights)[0].point.y).toBeCloseTo(p.floor + bayStrips.y - 0.0215, 3);
    }
  mat.dispose();
});

it('shares the repeated window ribbons and seating rows while the bay can load independently', async () => {
  const { scene } = await new GLTFLoader().parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Spoed.glb')).buffer,
    '',
  );
  expect(scene.getObjectByName('Spoed_Rider_Visitor')).toBeUndefined();
  expect(scene.getObjectByName('Spoed_Unit1_Fleet')).toBeUndefined();
  function transforms(name: string) {
    const mesh = scene.getObjectByName('Spoed_' + name);
    if (!(mesh instanceof InstancedMesh)) throw new Error('Missing instances for ' + name);
    return Array.from({ length: mesh.count }, (_, i) => {
      const m = new Matrix4();
      mesh.getMatrixAt(i, m);
      return new Vector3().setFromMatrixPosition(m);
    });
  }
  const seats = transforms('Seats_Lobby');
  expect(seats.map(at => +at.z.toFixed(2)).sort()).toEqual([...p.rows].sort());
  const bays = [-50.6, -40.3, -30, -19.7, -9.4, .75];
  for (const [name, levels] of [['Slats_Front', [5.47]], ['Windows_Front', [9.43, 13.43]]] as const) {
    const windows = transforms(name);
    expect(windows).toHaveLength(bays.length * levels.length);
    for (const y of levels) for (const x of bays)
      expect(windows.some(at => at.distanceTo(new Vector3(x, y, 0)) < 1e-4)).toBe(true);
  }
});
