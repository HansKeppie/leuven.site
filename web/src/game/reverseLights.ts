import * as T from 'three';
import { U } from '../engine/env.ts';
import type { estate } from './estate.ts';

type Vehicle = Pick<ReturnType<typeof estate>, 'body' | 'brakes'>;

// Only the local driver can select reverse. Carry one pair of inserts
// between vehicles, below the independent red brake strips.
export function reverseLights() {
  const shape = new T.BoxGeometry(0.014, 0.038, 0.146);
  const led = new T.MeshBasicMaterial({ color: new T.Color(2.4, 2.64, 2.8) });
  const pair = new T.Group();
  pair.name = 'Reversing lights';
  const left = new T.Mesh(shape, led),
    right = new T.Mesh(shape, led);
  pair.add(left, right);
  function off() {
    U.uReverseLeft.value.w = 0;
    pair.removeFromParent();
  }
  return {
    update(car?: Vehicle) {
      if (!car) return off();
      if (pair.parent !== car.body) {
        for (const [i, lens] of pair.children.entries()) {
          lens.position.copy(car.brakes.children[i].position);
          lens.position.y -= 0.051;
          lens.position.z *= 0.9;
        }
        car.body.add(pair);
      }
      pair.updateWorldMatrix(true, true);
      const a = U.uReverseLeft.value,
        b = U.uReverseRight.value;
      a.setFromMatrixPosition(left.matrixWorld);
      a.w = 1;
      b.setFromMatrixPosition(right.matrixWorld);
      U.uReverseDir.value.set(-1, -0.21, 0).transformDirection(pair.matrixWorld);
    },
    dispose() {
      off();
      shape.dispose();
      led.dispose();
    },
  };
}
