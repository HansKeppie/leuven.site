import type { Cycle } from './cycling.ts';
import { playerBike } from './playerBike.ts';
import * as T from 'three';
import { launch, type Flight } from './excursions.ts';
import type { WalkGrid } from '../../../shared/game.ts';
import { pedestrian } from './pedestrian.ts';
import { electricBoard } from './longboard.ts';

export function followCamera(scene: T.Scene, floor: (x: number, z: number) => number) {
  const model = pedestrian(3);
  model.root.name = 'Local player';
  const board = electricBoard(floor);
  const bike = playerBike(scene);
  scene.add(model.root, board.root);
  const origin = new T.Vector3(),
    boom = new T.Vector3(),
    target = new T.Vector3();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let length = 1,
    gait = 0,
    stride = 0,
    extension = 0,
    boardView = 0,
    lean = 0,
    lastYaw = 0;
  return {
    model,
    bike,
    board,
    update(
      cam: T.PerspectiveCamera,
      nav: WalkGrid | undefined,
      dt: number,
      lift: number,
      speed: number,
      backwards: boolean,
      enabled: boolean,
      riding: boolean,
      rolling: number,
      flight: Flight | undefined,
      facing = cam.rotation.y,
      cycle?: Cycle,
      obstructed?: (point: T.Vector3) => boolean,
    ) {
      origin.copy(cam.position);
      if (!riding) board.dismount();
      bike.root.visible = board.root.visible = model.root.visible = false;
      if (cycle) bike.update(cycle, origin.x, floor(origin.x, origin.z), origin.z, still);
      if (!enabled || !nav) {
        lastYaw = cam.rotation.y;
        return;
      }
      const yaw = cam.rotation.y;
      const turn = Math.atan2(Math.sin(yaw - lastYaw), Math.cos(yaw - lastYaw));
      lastYaw = yaw;
      lean +=
        ((riding && !still ? T.MathUtils.clamp((turn * speed * 0.022) / Math.max(dt, 0.01), -0.14, 0.14) : 0) - lean) *
        (1 - Math.exp(-dt * 7));
      extension += ((cycle ? 0.74 : riding ? -0.2 : 0) - extension) * (1 - Math.exp(-dt * 6));
      // Frame the tail above the help strip and away from the touch stick.
      boardView = T.MathUtils.damp(boardView, riding ? 1 : 0, 7, dt);
      const walk = !still && lift < 0.04 && !riding && !cycle ? Math.min(speed, 7) : 0;
      stride += dt * walk * 2.7;
      boom
        .set(
          Math.min(0.67, cam.aspect * (0.82 - 0.51 * boardView)) + walk * 0.004 * Math.sin(stride),
          (flight ? 2.45 : 0.42 - 0.52 * boardView) + walk * 0.003 * Math.cos(2 * stride),
          flight ? 10.1 : 3.94 + extension,
        )
        .applyQuaternion(cam.quaternion);
      let clear = 1;
      for (let i = 1; i <= 19; i++) {
        target.copy(origin).addScaledVector(boom, i / 19);
        if (
          (!flight && (!nav.positionOpen(target) || obstructed?.(target))) ||
          floor(target.x, target.z) + 0.32 > target.y
        ) {
          clear = Math.max(0, (i - 2) / 19);
          break;
        }
      }
      if (flight) {
        const travelled = Math.hypot(origin.x - launch.x, origin.z - launch.z);
        clear = Math.min(clear, (3.8 + travelled * 0.76) / 10.1);
      }
      length = Math.min(clear, length + dt * 2.7);
      if (length < 0.31) return;
      cam.position.addScaledVector(boom, length);
      model.root.visible = true;
      if (cycle) {
        model.root.position.copy(bike.root.position);
        model.root.rotation.copy(bike.root.rotation);
        model.update(dt, 0, false, 'cycle', cycle.crank);
        return;
      }
      if (riding) {
        board.update(model.root, origin.x, origin.z, yaw + Math.PI, lift, lean, rolling);
        model.update(dt, 0, false, 'board');
        return;
      }
      model.root.position.set(origin.x, floor(origin.x, origin.z) + lift, origin.z);
      model.root.rotation.set(0, facing + Math.PI, 0, 'YXZ');
      gait += (Math.min(7, speed) - gait) * (1 - Math.exp(-dt * 12));
      model.update(dt, lift > 0.04 ? 0 : gait, backwards, flight);
    },
    dispose() {
      model.dispose();
      bike.dispose();
      board.dispose();
    },
  };
}
