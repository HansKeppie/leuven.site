import type { Greeting } from './greeting.ts';
import { coinSleeve } from './coinSleeve.ts';
import { basinZip, cableAt } from './zipMotion.ts';
import { zipline } from './zipline.ts';
import { paraglider } from './paraglider.ts';
import type { Wing } from '../../../shared/presence.ts';
import type { Cycle } from './cycling.ts';
import { playerBike } from './playerBike.ts';
import * as T from 'three';
import { launch, type Flight } from './excursions.ts';
import type { WalkGrid } from '../../../shared/game.ts';
import { pedestrian } from './pedestrian.ts';
import { electricBoard } from './longboard.ts';
import type { StairFrame } from './churchStairs.ts';
import { walkCamera } from './walkCamera.ts';

export function followCamera(scene: T.Scene, floor: (x: number, z: number) => number) {
  const model = pedestrian(3, undefined, true);
  model.root.name = 'Local player';
  const sleeve = coinSleeve(scene, model.root);
  const left = coinSleeve(scene, model.root, 'left');
  const grips = coinSleeve(scene, model.root, 'both');
  const up = new T.Vector3(0, 1, 0);
  const board = electricBoard(floor);
  const glider = paraglider(scene);
  const trolley = zipline(scene, floor);
  const bike = playerBike(scene, floor);
  const walking = walkCamera();
  scene.add(model.root, board.root);
  const origin = new T.Vector3(),
    boom = new T.Vector3(),
    target = new T.Vector3();
  let length = 1,
    stride = 0,
    extension = 0,
    boardView = 0;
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
      phase?: number,
      wing?: Wing,
      carPose = false,
      stairs?: StairFrame,
      passage?: { length: number; open: (p: T.Vector3) => boolean | undefined },
      still = false,
      coinTime?: number,
      reply?: Greeting,
    ) {
      // Keep the full wave in view on a narrow portrait screen.
      if (reply) {
        reply.span = enabled ? 1 : Math.min(1, cam.aspect * .91);
        reply.twoHands?.update(dt, speed, still, !enabled);
        reply.carry?.update(dt, speed, facing, still, !enabled, reply.span);
      }
      origin.copy(cam.position);
      if (!riding) board.dismount();
      bike.root.visible = board.root.visible = model.root.visible = false;
      trolley.root.visible = glider.root.visible = false;
      const ride = flight === 'zip' ? trolley.update(model.root, origin.x, origin.z) : undefined;
      if (wing) glider.update(model.root, origin.x, floor(origin.x, origin.z) + lift, origin.z, facing, wing);
      if (cycle && !cycle.taken) bike.update(cycle, origin.x, floor(origin.x, origin.z), origin.z, still);
      sleeve.hide();
      left.hide();
      grips.hide();
      if (!enabled || !nav) {
        walking.resetReturn();
        if (cycle?.engine && cycle.taken && !cycle.taken.busy && nav) {
          const take = cycle.taken;
          model.root.position.copy(take.position);
          model.root.quaternion.copy(take.rotation);
          model.update(dt, 0, false, take.pose);
          grips.show();
          // Aim from above the saddle. The fork turns under the rider,
          // while the eye follows only part of the roll through bends.
          const mx = cycle.engine.kind === 'mx';
          cam.position.set(-0.12, mx ? 1.5 : 1.45, still ? 0 : 1.16 * cycle.bank);
          cam.position.applyAxisAngle(up, take.bike.root.rotation.y).add(take.bike.root.position);
          cam.rotation.x += (still ? 0 : cycle.grade * 0.55) - 0.085;
        } else if ((coinTime !== undefined || reply) && nav) {
          model.root.position.set(origin.x, floor(origin.x, origin.z) + lift, origin.z);
          model.root.rotation.set(0, facing + Math.PI, 0, 'YXZ');
          model.update(dt, 0, false, coinTime !== undefined ? { kind: 'coin', time: coinTime } : reply);
          if (coinTime !== undefined || reply?.wave) sleeve.show();
          if (reply?.twoHands && coinTime === undefined) grips.show();
          if (reply?.carry && coinTime === undefined) left.show();
        }
        return;
      }
      const yaw = cam.rotation.y;
      const motor = cycle?.engine;
      const rush = still ? 0 : T.MathUtils.smoothstep(speed, 3, 33);
      extension +=
        ((motor ? 1.07 + rush * (motor.boosting ? 1.29 : 0.62) : cycle ? 0.74 : riding ? -0.2 : 0) - extension) *
        (1 - Math.exp(-dt * 6));
      // Frame the tail above the help strip and away from the touch stick.
      boardView = T.MathUtils.damp(boardView, riding ? 1 : 0, 7, dt);
      const walk = !still && lift < 0.04 && !riding && !cycle ? Math.min(speed, 7) : 0;
      stride += dt * walk * 2.7;
      // Bring the lens to walking distance and height before the harness
      // comes off. The rider and the trolley keep their normal timing.
      const dismount = still && ride ? T.MathUtils.smoothstep(ride.motion.progress, 0.7, 1) : 0;
      // Preserve room for both tips of the ten-metre wing on narrow screens.
      const distance = wing
        ? Math.max(10.1, Math.min(26, 6.92 / (cam.aspect * Math.tan((cam.fov * Math.PI) / 360))))
        : ride
          ? T.MathUtils.lerp(5.8, 3.94, dismount)
          : 10.1;
      boom
        .set(
          motor
            ? 0.22 + (still ? 0 : motor.turn * 1.6)
            : wing
              ? 0
              : Math.min(0.67, cam.aspect * (0.82 - 0.51 * boardView)) + walk * 0.004 * Math.sin(stride),
          (ride ? T.MathUtils.lerp(1.15, 0.42, dismount) : flight ? 2.45 : 0.42 - 0.52 * boardView) +
            walk * 0.003 * Math.cos(2 * stride),
          flight ? distance : 3.94 + extension,
        )
        .applyQuaternion(cam.quaternion);
      const streetView = !flight && !carPose;
      let clear = 1;
      if (streetView) {
        const radius = Math.max(0.1, cam.near * Math.tan((cam.fov * Math.PI) / 360) * Math.hypot(1, cam.aspect));
        clear = walking.clearance(
          origin,
          boom,
          radius,
          (p) => !(passage?.open(p) ?? nav.positionOpen(p)) || !!obstructed?.(p) || floor(p.x, p.z) + 0.32 > p.y,
        );
        if (passage) clear = Math.min(clear, passage.length);
      } else
        for (let i = 1; i <= 19; i++) {
          target.copy(origin).addScaledVector(boom, i / 19);
          if (
            (carPose && (!nav.positionOpen(target) || obstructed?.(target))) ||
            floor(target.x, target.z) + 0.32 > target.y
          ) {
            clear = Math.max(0, (i - 2) / 19);
            break;
          }
        }
      if (flight) {
        const start = ride && cableAt(origin.z) === basinZip ? basinZip.start : launch;
        const travelled = Math.hypot(origin.x - start.x, origin.z - start.z);
        clear = Math.min(clear, (3.8 + travelled * (wing ? 0.98 : 0.76)) / distance);
      }
      length = walking.extend(length, clear, dt, streetView && !still);
      if (!streetView && length < 0.31) return;
      cam.position.addScaledVector(boom, length);
      if (streetView && !walking.showBody(length * boom.length(), dt)) return;
      if (carPose) return;
      model.root.visible = true;
      if (ride) {
        model.update(dt, 0, false, ride);
        return;
      }
      if (wing) {
        model.update(dt, 0, false, { kind: 'glide', wing });
        return;
      }
      if (cycle?.taken) {
        const take = cycle.taken;
        model.root.position.copy(take.position);
        model.root.quaternion.copy(take.rotation);
        model.update(dt, take.busy ? speed : 0, take.pose?.backwards, take.pose);
        return;
      }
      if (cycle) {
        model.root.position.copy(bike.root.position);
        model.root.rotation.copy(bike.root.rotation);
        model.update(dt, 0, false, 'cycle', cycle.crank, undefined, bike.steering);
        return;
      }
      if (riding) {
        const stance = board.update(
          model.root,
          origin.x,
          origin.z,
          yaw + Math.PI,
          lift,
          dt,
          rolling,
          undefined,
          still,
          phase,
        );
        model.update(dt, 0, false, 'board', 0, stance);
        return;
      }
      model.root.position.set(origin.x, floor(origin.x, origin.z) + lift, origin.z);
      model.root.rotation.set(0, facing + Math.PI, 0, 'YXZ');
      model.update(
        dt,
        phase === undefined && lift > 0.04 && !stairs && !passage ? 0 : Math.min(7, speed),
        backwards,
        coinTime !== undefined
          ? { kind: 'coin', time: coinTime }
          : phase !== undefined && (reply?.carry || reply?.twoHands) ? { phase, floor, parcel: reply }
          : reply ? reply : stairs ? { stairs } : (flight ?? (phase === undefined ? undefined : { phase, floor })),
      );
    },
    dispose() {
      sleeve.dispose();
      left.dispose();
      grips.dispose();
      model.dispose();
      bike.dispose();
      board.dispose();
      glider.dispose();
      trolley.dispose();
    },
  };
}
