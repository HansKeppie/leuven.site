import * as T from 'three';
import { bevel, finish, propModel } from './livingFinish.ts';

// The estate faces +X with the ignition on the right of the column.
const pivot = new T.Vector3(0.532, 0.959, -0.318);
const down = new T.Vector3(0, -1, 0);
const silver = '#d9e3de';

export function keyBarrel(cabin: ReturnType<typeof propModel>) {
  const { x, y, z } = pivot;
  cabin.rod([0.557, 0.89, -0.432], [x, y, z - 0.049], 0.026, '#273033', 14);
  cabin.rod([x, y, z - 0.051], [x, y, z - 0.046], 0.02, silver, 14);
  cabin.rod([x, y, z - 0.047], [x, y, z - 0.027], 0.005, '#7f8e98', 8);
  cabin.paint(bevel(0.016, 0.03, 0.033, 0.005).translate(x, y, z - 0.016), '#232b33', finish.rubber);
}

// Integrate a damped spherical pendulum in the cabin frame. Project out
// radial velocity to keep the chain taut, even on a long braking frame.
export function keyMotion() {
  const direction = down.clone(),
    velocity = new T.Vector3(),
    force = new T.Vector3();
  const inverse = new T.Quaternion();
  const length = 0.066;
  return {
    direction,
    reset() {
      direction.copy(down);
      velocity.set(0, 0, 0);
    },
    step(dt: number, forward: number, lateral: number, rotation: T.Quaternion) {
      force.set(-forward, -9.81, -lateral).applyQuaternion(inverse.copy(rotation).invert());
      const n = Math.max(1, Math.ceil(dt * 240)),
        h = dt / n;
      for (let i = 0; i < n; i++) {
        velocity.addScaledVector(force, h / length);
        velocity.addScaledVector(direction, -direction.dot(velocity)).multiplyScalar(Math.exp(-6.8 * h));
        direction.addScaledVector(velocity, h).normalize();
        velocity.addScaledVector(direction, -direction.dot(velocity));
      }
    },
  };
}

export function keyFob(body: T.Mesh) {
  const m = propModel(false);
  const gold = '#ebad3e';
  m.paint(
    new T.TorusGeometry(0.012, 0.0017, 6, 20).rotateY(Math.PI / 2).translate(0, -0.011, 0),
    silver,
    finish.chrome,
  );
  m.paint(new T.TorusGeometry(0.006, 0.0016, 5, 12).translate(0, -0.026, 0), silver, finish.chrome);
  m.paint(bevel(0.012, 0.06, 0.035, 0.005).translate(0, -0.058, 0), '#163943', finish.enamel);
  m.paint(bevel(0.005, 0.051, 0.028, 0.002).translate(-0.005, -0.058, 0), gold, finish.enamel);
  m.box(-0.008, -0.055, -0.005, 0.002, 0.025, 0.004, '#244553');
  m.box(-0.008, -0.066, 0, 0.002, 0.004, 0.014, '#244553');
  m.rod([-0.009, -0.038, 0], [0.007, -0.038, 0], 0.003, silver, 8);
  const key = new T.Mesh(m.finish(), body.material);
  key.name = 'Ignition key ring';
  key.position.copy(pivot);
  body.add(key);
  const pendulum = keyMotion();
  let before = 0,
    heading = 0,
    tracking = false;
  return {
    update(dt: number, speed: number, yaw: number, enabled: boolean, near: boolean) {
      key.visible = near;
      if (!enabled || !near || !tracking || dt <= 0 || dt > 0.2) {
        pendulum.reset();
      } else {
        const turn = Math.atan2(Math.sin(yaw - heading), Math.cos(yaw - heading));
        const forward = T.MathUtils.clamp((speed - before) / dt, -10, 6);
        const lateral = T.MathUtils.clamp((-0.5 * (speed + before) * turn) / dt, -8, 8);
        pendulum.step(dt, forward, lateral, body.quaternion);
      }
      tracking = near && enabled;
      before = speed;
      heading = yaw;
      key.quaternion.setFromUnitVectors(down, pendulum.direction);
    },
    dispose() {
      key.removeFromParent();
      key.geometry.dispose();
    },
  };
}
