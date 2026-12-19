import { expect, it, vi } from 'vitest';
import { Group, Mesh, Scene, Vector2 } from 'three';
import { chipTray } from '../../../web/src/game/chipTray.ts';
import { diners } from '../../../web/src/game/benchOrders.ts';
import { shopPoint } from '../../../shared/pepas.ts';

vi.mock('../../../web/src/game/pedestrian.ts', () => ({
  pedestrian: () => {
    const root = new Group();
    return {
      root,
      update() {},
      dispose() {
        root.removeFromParent();
      },
    };
  },
}));

it.each([0, 1])('moves only the delivered shadow for table %i and removes both on exit', (i) => {
  const scene = new Scene(),
    served = new Vector2();
  const tray = chipTray(
    scene,
    [
      [0, 0, 0],
      [1, 1, 1],
    ],
    served,
  );
  const height = 32,
    done = [false, false];
  tray.update(height, 0, done, 0);
  expect(served.toArray()).toEqual([0, 0]);
  const count = () => {
    let n = 0;
    scene.traverse((o) => {
      if (o instanceof Mesh) n++;
    });
    return n;
  };
  const before = count();
  done[i] = true;
  tray.update(height, 1 / 60, done, 1 - i);
  expect(served.getComponent(i)).toBe(1);
  expect(served.getComponent(1 - i)).toBe(0);
  const spot = shopPoint(1.974, diners[i].table);
  expect(scene.getObjectByName('Pepas order · ' + diners[i].name)?.position.toArray()).toEqual([
    spot.x,
    height + 0.788,
    spot.z,
  ]);
  done[1 - i] = true;
  tray.update(height, 1 / 60, done, 1 - i);
  expect(served.toArray()).toEqual([1, 1]);
  expect(count()).toBe(before);
  tray.dispose();
  expect(served.toArray()).toEqual([0, 0]);
  expect(scene.children).toHaveLength(0);
});
