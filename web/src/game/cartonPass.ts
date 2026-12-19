import { MathUtils, Quaternion, Vector3, type Object3D, type Scene } from 'three';
import type { Point } from '../../../shared/game.ts';

const { smoothstep } = MathUtils;
const facing = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI);
const lip = new Vector3(-0.061, 0.041, 0.126);
const duration = 1.38;
export type MealReach = { kind: 'meal'; reach: number; palm: Vector3 };

// Capture the selected carton once, in world space. A turn, a step back or a
// camera change after pressing Serve must never tow the carton off the table.
export function cartonPass(scene: Scene, tray: Object3D, food: Object3D, place: Point) {
  const start = new Vector3(),
    rotation = new Quaternion(),
    goal = new Vector3();
  const pose: MealReach = { kind: 'meal', palm: new Vector3(), reach: 0 };
  let seconds = 0;
  return {
    get contact() {
      return smoothstep(seconds, 0.76, 1.02);
    },
    get landed() {
      return seconds >= 1.02;
    },
    get lower() {
      return smoothstep(seconds, 0.3, 0.66);
    },
    get offer() {
      return smoothstep(seconds, 0, 0.19) - smoothstep(seconds, 0.19, 0.54);
    },
    get withdraw() {
      return smoothstep(seconds, 0.18, 0.59) - smoothstep(seconds, 0.97, duration);
    },
    get release() {
      return smoothstep(seconds, 0, 0.29) - smoothstep(seconds, 0.32, 0.82);
    },
    update(height: number, dt: number) {
      if (food.parent === tray) {
        const carry = tray.visible;
        scene.attach(food);
        start.copy(food.position);
        rotation.copy(food.quaternion);
        if (!carry) seconds = duration;
      }
      seconds = dt > 0 ? Math.min(duration, seconds + dt) : duration;
      const give = smoothstep(seconds, 0, 0.57),
        take = smoothstep(seconds, 0.57, 1.02);
      goal.set(place.x, height + 0.788 + 0.112 * (1 - take), place.z + 0.089 * (1 - take));
      food.position.lerpVectors(start, goal, give);
      food.position.y += 0.026 * 4 * give * (1 - give);
      food.quaternion.slerpQuaternions(rotation, facing, give);
      if (seconds >= duration) return 'seated' as const;
      pose.reach = smoothstep(seconds, 0.035, 0.43) - smoothstep(seconds, 1.025, duration);
      // The guest meets the near edge of the box and draws it back.
      pose.palm.copy(lip).applyQuaternion(food.quaternion).add(food.position);
      return pose;
    },
  };
}
