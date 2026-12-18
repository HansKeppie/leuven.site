import { expect, it } from 'vitest';
import { Frustum, Group, Matrix4, PerspectiveCamera } from 'three';
import type { Point } from '../../../shared/game.ts';
import { deWerf } from '../../../shared/werf.ts';
import { chipShop } from '../../../shared/pepas.ts';
import { chipWindows, roomDisplay, roomVisible } from '../../../web/src/game/roomVisibility.ts';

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
