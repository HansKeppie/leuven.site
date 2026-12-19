import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { modelFile } from '../../../web/src/game/pedestrian.ts';
import { Group, Scene, Texture, Vector2, Vector3 } from 'three';
import { beforeAll, afterAll, expect, it, vi } from 'vitest';
import { chipTray } from '../../../web/src/game/chipTray.ts';
import { diners } from '../../../web/src/game/benchOrders.ts';
import { shopPoint } from '../../../shared/pepas.ts';

beforeAll(async () => {
  const loader = new GLTFLoader();
  loader.register(() => ({ name: 'GeometryOnly', loadTexture: async () => new Texture() }));
  const gltf = await loader.parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Survivor.glb')).buffer,
    '',
  );
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockResolvedValue(gltf);
  await modelFile('Survivor');
});
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function setup(i: number, first = true) {
  const scene = new Scene(),
    served = new Vector2(),
    owner = new Group();
  const tray = chipTray(
    scene,
    [
      [0, 0, 0],
      [1, 1, 1],
    ],
    served,
  );
  await Promise.resolve();
  const { name, table } = diners[i],
    spot = shopPoint(1.974, table),
    start = shopPoint(1.265, table);
  const food = scene.getObjectByName('Pepas order · ' + name)!;
  const guest = scene.getObjectByName('Pepas · ' + name)!;
  const base = scene.getObjectByName('Pepas divided tray')!;
  owner.rotation.y = Math.PI;
  owner.position.set(start.x, 32, start.z);
  const done = [false, false],
    hold = tray.hands.twoHands!;
  function step(dt: number) {
    tray.update(32, dt, done, 1 - i);
    hold.update(dt, 0, false, first);
    hold.grip(owner);
    scene.updateMatrixWorld(true);
  }
  for (let frame = 0; frame < 12; frame++) step(1 / 30);
  const final = new Vector3(spot.x, 32.788, spot.z);
  done[i] = true;
  return { scene, food, tray, owner, guest, served, step, final, base };
}

it.each([
  [0, 15],
  [1, 30],
  [0, 60],
  [1, 120],
])('hands carton %i to the seated rig at %i Hz even if the player turns away', async (i, fps) => {
  const { scene, food, tray, owner, guest, served, step, final, base } = await setup(i, i === 0);
  const old = food.getWorldPosition(new Vector3());
  const origin = base.position.y;
  let planted: Vector3 | undefined;
  let drift = 0,
    lip = 0,
    gap = Infinity,
    change = 0,
    peak = 0,
    contact = 0;
  for (let frame = 1; frame <= 2 * fps; frame++) {
    const t = frame / fps;
    if (t > 0.18) owner.rotation.y += 2 / fps;
    step(1 / fps);
    expect(food.parent).toBe(scene);
    expect(food.position.y).toBeGreaterThanOrEqual(final.y - 1e-6);
    peak = Math.max(peak, old.distanceTo(food.position) * fps);
    old.copy(food.position);
    change = Math.max(change, origin - base.position.y);
    if (t < 0.54) expect(served.getComponent(i)).toBe(0);
    if (t < 0.57 || t > 1.01) continue;
    const left = guest.getObjectByName('armloL')!.localToWorld(new Vector3(-0.05271, 0.53703, -0.03821));
    const right = guest.getObjectByName('armloR')!.localToWorld(new Vector3(0.03943, 0.58793, 0.01044));
    planted ??= right.clone();
    drift = Math.max(drift, planted.distanceTo(right));
    const target = food.localToWorld(new Vector3(-0.061, 0.041, 0.126));
    lip = Math.max(lip, left.distanceTo(target));
    for (const palm of [left, right])
      for (const x of [0, 0.1]) gap = Math.min(gap, Math.hypot(palm.x - final.x - x, palm.z - final.z + 0.344));
    contact++;
  }
  expect(peak).toBeLessThan(3.1);
  expect(change).toBeGreaterThan(i === 0 ? 0.27 : 0.08);
  expect(contact).toBeGreaterThan(4);
  expect(lip).toBeLessThan(0.018);
  expect(drift).toBeLessThan(0.004);
  expect(gap).toBeGreaterThan(0.089);
  expect(served.getComponent(i)).toBe(1);
  expect(food.position.distanceTo(final)).toBeLessThan(1e-6);
  tray.dispose();
  expect(scene.children).toHaveLength(0);
});

it.each([0, 1])('can stop partway through passing carton %i or switch to reduced motion', async (i) => {
  for (const stop of [false, true]) {
    const { scene, tray, step, served, food, final } = await setup(i);
    for (let frame = 0; frame < 12; frame++) step(1 / 30);
    expect(food.position.distanceTo(final)).toBeGreaterThan(0.075);
    if (!stop) {
      step(0);
      expect(food.position.distanceTo(final)).toBeLessThan(1e-6);
      expect(served.getComponent(i)).toBe(1);
    }
    tray.dispose();
    expect(scene.children).toHaveLength(0);
    expect(served.toArray()).toEqual([0, 0]);
  }
});
