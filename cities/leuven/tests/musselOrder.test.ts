import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { modelFile, pedestrian } from '../../../web/src/game/pedestrian.ts';
import { Group, Scene, Texture, Vector3 } from 'three';
import { expect, it, vi } from 'vitest';
import { musselRoom, valckPlan } from '../../../shared/valck.ts';
import { MusselOrder, settings, servicePoint } from '../../../web/src/game/musselOrder.ts';
import { chipTray } from '../../../web/src/game/chipTray.ts';
import { musselPot } from '../../../web/src/game/musselPot.ts';

const near = (x: number, d: number) => servicePoint(musselRoom.local(musselRoom.at(x, d)));

it('makes every bouquet reachable and keeps the order at a wrong table', () => {
  expect(new Set(settings).size).toBe(valckPlan.tables.length);
  for (const [table, d] of valckPlan.tables.entries()) {
    const current = near(0.08, d);
    expect(current).toBe(table);
    const order = new MusselOrder();
    expect(order.confirm('bar')).toBe(false);
    expect(order.confirm(current)).toBe(true);
    expect(order.confirm(current)).toBe(false);
    expect(order.confirm(near(0.08, -9.41))).toBe(true);
    expect(order.confirm(near(0.08, -8.22))).toBe(false);
    expect(order.confirm((table + 1) % 4)).toBe(false);
    expect(order.phase).toBe('carry');
    expect(order.table).toBe(table);
    expect(order.confirm(current)).toBe(true);
    expect(order.phase).toBe('served');
    expect(order.confirm(current)).toBe(true);
    expect(order.table).toBeUndefined();
  }
});

it('keeps the grips on the same pair of handles through turns and rests the pot between the plates', () => {
  const rig = new Group();
  const dish = musselPot();
  for (const hz of [15, 30, 60]) {
    for (let i = 0; i < hz; i++) {
      rig.position.set(182 + i / hz, 1.027, 135);
      rig.rotation.y = (2 * Math.PI * i) / hz;
      dish.update(1 / hz, 3, false, i % 2 === 0);
      dish.grip(rig);
      for (const s of [-1, 1]) {
        const palm = rig.localToWorld(dish.palm(s, new Vector3()));
        expect(dish.pot.localToWorld(new Vector3(0.188 * s, 0.13, 0)).distanceTo(palm)).toBeLessThan(1e-6);
      }
    }
  }
  dish.update(1 / 15, 3, true, false);
  dish.grip(rig);
  const end = dish.pot.position.clone();
  dish.update(1 / 15, 3, true, false);
  dish.grip(rig);
  expect(end.distanceTo(dish.pot.position)).toBe(0);
  dish.place(1.027, 1);
  const table = musselRoom.at(2.163, valckPlan.tables[1]);
  expect(dish.pot.position.distanceTo(new Vector3(table.x, 1.812, table.z))).toBeLessThan(0.02);
  dish.dispose();
});

it.each(['pot', 'tray'])('keeps the player’s palms on the %s through a turn in each camera', async (kind) => {
  const loader = new GLTFLoader();
  loader.register(() => ({ name: 'GeometryOnly', loadTexture: async () => new Texture() }));
  const gltf = await loader.parseAsync(
    Uint8Array.from(readFileSync('cities/leuven/static/game/Survivor.glb')).buffer,
    '',
  );
  vi.stubGlobal('__GAME_ASSET_REVISIONS__', {});
  const load = vi.spyOn(GLTFLoader.prototype, 'loadAsync').mockResolvedValue(gltf);
  try {
    await modelFile('Survivor');
    const player = pedestrian(3, undefined, true);
    await Promise.resolve();
    const scene = new Scene();
    const item =
      kind === 'pot'
        ? musselPot()
        : chipTray(scene, [
            [0, 0, 0],
            [1, 1, 1],
          ]);
    const pose =
      'pot' in item ? { kind: 'greeting' as const, look: 0, wave: 0, sweep: 0, reach: 0, twoHands: item } : item.hands;
    const model = 'pot' in item ? item.pot : scene.getObjectByName('Pepas divided tray')!;
    const offset = 'pot' in item ? new Vector3(0.188, 0.13, 0) : new Vector3(0.219, 0, 0);
    for (const first of [true, false]) {
      let error = 0;
      for (let i = 0; i < 60; i++) {
        const yaw = i / 20;
        player.root.rotation.y = yaw;
        player.root.position.set(182 - i / 20, 1.027, 135);
        pose.twoHands!.update(1 / 30, 2.4, false, first);
        player.update(1 / 30, first ? 0 : 2.4, false, pose);
        player.root.updateMatrixWorld(true);
        for (const s of [-1, 1]) {
          const bone = player.root.getObjectByName(s > 0 ? 'armloL' : 'armloR')!;
          const grip = bone.localToWorld(
            s > 0 ? new Vector3(-0.05271, 0.53703, -0.03821) : new Vector3(0.03943, 0.58793, 0.01044),
          );
          const handle = model.localToWorld(new Vector3(offset.x * s, offset.y, 0));
          error = Math.max(error, grip.distanceTo(handle));
        }
      }
      expect(error, first ? 'first person' : 'over shoulder').toBeLessThan(0.028);
    }
    player.dispose();
    item.dispose();
  } finally {
    load.mockRestore();
    vi.unstubAllGlobals();
  }
});

it('keeps the first course while exchanging a side, even at consecutive tables with different requests', () => {
  const order = new MusselOrder();
  for (const table of [1, 2, 3, 0]) {
    expect(order.extra()).toBe(false);
    expect(order.confirm(table)).toBe(true);
    expect(order.skip()).toBe(false);
    expect(order.confirm('bar')).toBe(true);
    expect(order.confirm(table)).toBe(true);
    expect(order.extra()).toBe(true);
    const wanted = table % 2 ? 'Lemon' : 'Bread';
    expect(order.request).toBe(wanted);
    expect(order.confirm(table)).toBe(false);
    expect(order.confirm('bar', wanted === 'Bread' ? 'Lemon' : 'Bread')).toBe(true);
    expect(order.confirm(table)).toBe(false);
    expect(order.delivered).toBe(true);
    expect(order.table).toBe(table);
    expect(order.confirm('bar', wanted)).toBe(true);
    expect(order.confirm((table + 1) % 4)).toBe(false);
    expect(order.holding).toBe(wanted);
    expect(order.confirm(table)).toBe(true);
    expect(order.phase).toBe('finished');
    expect(order.skip()).toBe(false);
    expect(order.confirm(table)).toBe(true);
    expect(order.delivered).toBe(false);
    expect(order.holding).toBeUndefined();
  }
});
it('can decline a side without taking the pot away or leaving a stale side on the plate', () => {
  const order = new MusselOrder();
  for (const point of [2, 'bar', 2] as const) order.confirm(point);
  order.extra();
  order.confirm('bar', 'Lemon');
  expect(order.skip()).toBe(true);
  expect(order.delivered).toBe(true);
  expect(order.holding).toBeUndefined();
  const dish = musselPot();
  for (const side of ['Bread', 'Lemon'] as const) {
    dish.serve(side);
    expect(dish.pot.getObjectByName(side)?.visible).toBe(true);
    dish.close();
    expect(dish.pot.getObjectByName(side)).toBeUndefined();
  }
  dish.dispose();
});
