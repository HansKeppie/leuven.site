import { expect, it } from 'vitest';
import { Frustum, Group, Matrix4, PerspectiveCamera } from 'three';
import type { Point } from '../../../shared/game.ts';
import { deWerf } from '../../../shared/werf.ts';
import { chipShop } from '../../../shared/pepas.ts';
import { bookshop } from '../../../shared/barboek.ts';
import { taproom } from '../../../shared/domus.ts';
import { chipWindows, nextWindow, roomDisplay, roomVisible, streetHidden, type StreetView } from '../../../web/src/game/roomVisibility.ts';

function view(from: Point, to: Point, aspect = 375 / 760, lift = 1.6) {
  const cam = new PerspectiveCamera(72, aspect, 0.06, 2300);
  cam.position.set(from.x, 34 + lift, from.z);
  cam.lookAt(to.x, 35.6, to.z);
  cam.updateMatrixWorld(true);
  return {
    eye: cam.position,
    frustum: new Frustum().setFromProjectionMatrix(
      new Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse),
    ),
  };
}

it('skips both solid walls, keeps every window, and checks the actual view from a raised camera', () => {
  expect(roomVisible(deWerf, view(deWerf.point(1.54, 1.52), deWerf.point(1.54, 0)), 34)).toBe(false);
  expect(roomVisible(chipShop, view({ x: -8.74, z: 298.81 }, { x: -8.57, z: 297.14 }), 34)).toBe(false);
  for (const u of [-7.81, -4.773, -2.29, 0, 3.813]) {
    expect(roomVisible(deWerf, view(deWerf.point(u, 2), deWerf.point(u, 0)), 34)).toBe(true);
    expect(roomVisible(deWerf, view(deWerf.point(u, -11), deWerf.point(u, 0)), 34)).toBe(false);
  }
  for (const [a, b] of chipWindows) {
    for (const t of [0, 0.5, 1]) {
      const target = { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
      const eye = { x: target.x - (b.z - a.z), z: target.z + b.x - a.x };
      for (const lift of [1.1, 1.6, 4.2]) expect(roomVisible(chipShop, view(eye, target, 0.49, lift), 34)).toBe(true);
    }
  }
});

it('keeps the room visible for a quick turn on the threshold, inside and at the edge of a wide view', () => {
  for (const room of [deWerf, chipShop]) {
    for (const d of [0.29, -0.07, -1.84]) {
      for (let i = 0; i < 32; i++) {
        const yaw = (Math.PI * i) / 16;
        expect(
          roomVisible(room, view(room.point(0, d), room.point(Math.sin(yaw) * 8, d + Math.cos(yaw) * 8)), 34),
        ).toBe(true);
      }
    }
  }
  expect(roomVisible(deWerf, view(deWerf.point(1.54, 1.52), deWerf.point(1.54, 0), 16 / 9), 34)).toBe(true);
});

it('only hides the interior of this instance and reveals it in the first visible frame', () => {
  const front = new Group();
  for (const name of ['Werf_Room', 'Werf_Led', 'Werf_ShopGlass', 'Werf_Brick']) {
    const mesh = new Group();
    mesh.name = name;
    front.add(mesh);
  }
  const other = front.clone();
  const show = roomDisplay(front, deWerf);
  show(view(deWerf.point(1.54, 1.52), deWerf.point(1.54, 0)), 34);
  expect(front.children.map((m) => m.visible)).toEqual([false, false, true, true]);
  expect(other.children.every((m) => m.visible)).toBe(true);
  show(view(deWerf.approach, deWerf.entry), 34);
  expect(front.children.every((m) => m.visible)).toBe(true);
});

it('only skips city tiles when the room fully hides the street from the actual camera', () => {
  for (const room of [taproom, bookshop]) {
    const hidden = ({ eye, frustum }: ReturnType<typeof view>) => streetHidden(room, eye, frustum, 34);
    const counter = room.at(0.12, -9.6);
    const back = room.at(0.12, -12);
    for (const aspect of [375 / 760, 1, 16 / 9, 2.4]) {
      expect(hidden(view(counter, back, aspect))).toBe(true);
      for (const d of [1.32, 0.42, -0.22, -1.28]) expect(hidden(view(room.point(0, d), back, aspect))).toBe(false);
      for (const x of room === taproom ? [-2.39, 0, 2.39] : [-3.97, -2.97, -0.29, 2.81, 5.96, 8.52]) {
        for (const y of [0.23, 1.54, 2.64]) {
          const target = room.at(x, 0);
          expect(hidden(view(counter, target, aspect, y))).toBe(false);
        }
      }
      expect(hidden(view(counter, back, aspect, 6.1))).toBe(false);
    }
  }
  const passage = view(bookshop.point(0, -4), bookshop.point(0, -8));
  expect(streetHidden(bookshop, passage.eye, passage.frustum, 34)).toBe(false);
});
it('restores the street before any part of a window enters the frame during a turn', () => {
  for (const room of [bookshop, taproom]) {
    const eye = room.at(0, -8);
    const edges = room === bookshop ? [-4.07, 5.99] : [-2.38, 2.38];
    let skipped = 0;
    for (let i = 0; i < 180; i++) {
      const a = (i * Math.PI) / 90;
      const cam = view(eye, room.at(Math.sin(a), -8 + Math.cos(a)), 1.78);
      if (!streetHidden(room, cam.eye, cam.frustum, 34)) continue;
      skipped++;
      for (const x of [...edges, 0]) {
        const p = room.at(x, 0);
        expect(cam.frustum.containsPoint(cam.eye.clone().set(p.x, 35.6, p.z))).toBe(false);
      }
    }
    expect(skipped).toBeGreaterThan(0);
    expect(skipped).toBeLessThan(110);
  }
});

it('predicts a nearby pane only from a blind approach and cancels on a U-turn', () => {
  for (const [room, wall, face, pane] of [
    [deWerf, deWerf.point(1.54, 1.53), deWerf.point(1.54, 0), deWerf.point(3.21, 0)],
    [chipShop, { x: -8.96, z: 298.74 }, { x: -8.57, z: 297.14 }, { x: -6.32, z: 297.79 }],
  ] as const) {
    const model = new Group();
    const mesh = new Group();
    mesh.name = room === chipShop ? 'Pepas_Room' : 'Werf_Room';
    model.add(mesh);
    const reveal = roomDisplay(model, room);
    function watch(from: Point, to: Point) {
      const current: StreetView = { ...view(from, to), hiddenWindows: [] };
      reveal(current, 34);
      return nextWindow(current);
    }
    const turn = watch(wall, face);
    expect(turn).toBeDefined();
    expect(mesh.visible).toBe(false);
    expect(watch(wall, { x: 2 * wall.x - face.x, z: 2 * wall.z - face.z })).toBeUndefined();
    expect(watch(wall, face)).toBe(turn);
    expect(watch(wall, pane)).toBeUndefined();
    expect(mesh.visible).toBe(true);
    expect(watch({ x: wall.x + 14, z: wall.z + 12 }, wall)).toBeUndefined();
  }
});

it('only predicts the pier when the right pane fills a nearby narrow view', () => {
  const update = roomDisplay(new Group(), deWerf);
  function watch(from: Point, to: Point, aspect?: number) {
    const current: StreetView = { ...view(from, to, aspect), hiddenWindows: [] };
    update(current, 34);
    return current.returnView;
  }
  const pier = deWerf.point(1.54, 1.53);
  const window = deWerf.point(3.21, 0);
  const target = watch(pier, window);
  expect(target).toBeDefined();
  expect(deWerf.local(target!).u).toBeCloseTo(1.55, 2);
  expect(watch(pier, window)).toBe(target);
  expect(watch(pier, window, 16 / 9)).toBeUndefined();
  expect(watch(pier, deWerf.point(1.54, 0))).toBeUndefined();
  expect(watch(pier, deWerf.point(5.1, 1.53))).toBeUndefined();
  expect(watch(deWerf.point(1.54, 5), window)).toBeUndefined();
  expect(watch(deWerf.point(1.54, -3), window)).toBeUndefined();
});
