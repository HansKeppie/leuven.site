import * as T from 'three';
import { expect, it } from 'vitest';
import { poseQueue } from '../../../web/src/game/poseQueue.ts';
it('prepares nearby shadows and visible walkers before yielding to a turn', () => {
  const eye = new T.PerspectiveCamera(60, 1, 0.05, 110);
  const view = new T.Frustum();
  const turn = (angle: number) => {
    eye.rotation.y = angle;
    eye.updateMatrixWorld(true);
    view.setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse));
  };
  turn(0);
  let time = 0;
  const queue = poseQueue(eye.position, view, () => time);
  const done: string[] = [];
  function walker(name: string, x: number, z: number) {
    const root = new T.Group();
    root.position.set(x, 0, z);
    queue.add(root, () => {
      done.push(name);
      time += 2;
    });
    return root;
  }
  walker('close', 0, 20);
  walker('visible', 0, -52);
  walker('first', 50, 1);
  walker('second', 52, 1);
  walker('turn', 0, 55);
  walker('turn too', 5, 42);
  const lost = walker('removed', 48, 43);
  expect(done).toEqual(['close', 'visible']);
  queue.cancel(lost);
  turn(Math.PI);
  queue.update();
  expect(done).toEqual(['close', 'visible', 'first', 'turn', 'turn too']);
  queue.update();
  queue.update();
  expect(done).toEqual(['close', 'visible', 'first', 'turn', 'turn too', 'second']);
});
