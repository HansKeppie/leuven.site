import * as T from 'three';
import type { SharedVehicle, Pose } from '../../../shared/presence.ts';
import { placeOccupant, placePlayer } from './parkedCar.ts';
import { trafficCar } from './trafficCar.ts';
import { carPose } from './carPose.ts';
import { takeCarPose } from './takeCar.ts';
import { takeVanPose, vanPose } from './vanPose.ts';
import { motorFromKey, motorsReady } from './motorcycles.ts';
import { frameShape, cyclist } from './cyclist.ts';
import { cyclistWalk } from './cyclistWalk.ts';
import { pullCyclist, type Plant } from './pullCyclist.ts';
import { board } from './takeBike.ts';
import { propMaterial } from './livingFinish.ts';
import { modelFile, type pedestrian } from './pedestrian.ts';

type Floor = (x: number, z: number) => number;
type Actor = ReturnType<typeof pedestrian>;

function remoteCar(scene: T.Scene, slot: number, floor: Floor, key: string) {
  const variant = key.startsWith('driving:-70000004:') ? 4 : key.startsWith('driving:-70000003:') ? 5 : slot;
  const occupied = trafficCar(slot, floor, () => false, undefined, variant);
  const { car, driver } = occupied;
  const { root, body } = car;
  const npc = driver.root;
  const high = slot === 3;
  scene.add(root, npc);
  const ground = (x: number, z: number) => {
    const spot = body.localToWorld(new T.Vector3(x, 0, z));
    spot.y = floor(spot.x, spot.z);
    return body.worldToLocal(spot).y;
  };
  return {
    root,
    dispose: occupied.dispose,
    draw(v: SharedVehicle, p: Pose, player: Actor, dt: number, stride: number, shadows: T.Object3D[]) {
      // The network carries body angles. Rebuild vertical travel from
      // the four local wheel contacts while following the remote van.
      car.update(v.x, v.z, high ? dt : 0, { yaw: v.yaw, steer: v.steer, reverse: p.speed < 0 });
      root.position.y = v.y;
      body.rotation.set(v.bank, 0, v.grade);
      for (const tyre of root.children) if (tyre !== body) tyre.rotation.z = v.wheel;
      const steering = v.steer * 1.41;
      const pair =
        v.phase === 'exchange'
          ? high
            ? takeVanPose(v.time, steering, ground)
            : takeCarPose(v.time, steering, ground, car.drop)
          : undefined;
      const time = pair?.time ?? v.time;
      npc.visible = !!(pair || v.walker);
      if (v.walker) {
        const [x, z, yaw, age, pace] = v.walker;
        npc.position.set(x, floor(x, z), z);
        npc.rotation.set(0, yaw, 0);
        driver.update(dt, pace, false, age < 1.98 ? { kind: 'protest', time: age } : undefined);
      } else if (pair) placeOccupant(car, driver, pair, floor, dt);
      if (npc.visible) shadows.push(npc);
      if (v.phase === 'park' || time <= 0) {
        car.controls(0, steering);
        if (v.phase === 'park') return false;
        player.root.position.set(p.x, floor(p.x, p.z), p.z);
        player.root.rotation.set(0, p.yaw + Math.PI, 0, 'YXZ');
        player.update(dt, stride, v.backwards);
        return true;
      }
      const frame =
        pair?.player ?? (high ? vanPose(time, steering, ground) : carPose(time, steering, ground, car.drop));
      car.controls(frame.angle, steering);
      placePlayer(car, player, frame, floor, dt);
      return true;
    },
  };
}
function remoteBike(scene: T.Scene, slot: number, floor: Floor, key: string) {
  const material = propMaterial(),
    shape = frameShape(
      slot,
      key.startsWith('cycling:-7000000'),
      key.startsWith('cycling:-70000002:'),
      motorFromKey(key),
    );
  const bike = cyclist(shape, material, 0),
    { root, rider } = bike;
  root.rotation.order = 'YZX';
  scene.add(root);
  const plane = new T.Quaternion(),
    playerTurn = new T.Quaternion();
  const ground: Plant = (x, z, height) => {
    const p = new T.Vector3(x, 0, z),
      world = p.clone().applyQuaternion(plane).add(root.position);
    p.y = (floor(world.x, world.z) - world.y + height) / Math.cos(root.rotation.z);
    return p;
  };
  let pull: ReturnType<typeof pullCyclist> | undefined;
  let walking: ReturnType<typeof cyclistWalk> | undefined;
  let age = 0;
  return {
    root,
    dispose() {
      root.removeFromParent();
      root.skeleton.dispose();
      shape.geometry.dispose();
      material.dispose();
    },
    draw(v: SharedVehicle, p: Pose, player: Actor, dt: number, stride: number, _shadows: T.Object3D[]) {
      const pair = v.phase === 'exchange';
      root.position.set(v.x, v.y, v.z);
      root.rotation.set(v.bank, v.yaw, v.grade);
      plane.setFromEuler(new T.Euler(0, v.yaw, v.grade, 'YZX'));
      bike.drive(v.wheel, v.crank, v.steer, v.dive, v.bump);
      let shoulder: T.Vector3 | undefined;
      if (pair && !pull) bike.seat(v.steer, v.support ?? 1);
      if (pair && (v.time >= 0 || pull)) {
        pull ??= pullCyclist(bike, v.side, ground);
        shoulder = pull(Math.max(0, v.time));
      } else if (v.walker) {
        const [x, z, yaw, t, pace] = v.walker;
        if (!walking) {
          // For a late arrival the bicycle can be far from the original
          // stop. Plant the feet beside the walker before blending in.
          const start = root.position.clone();
          root.position.set(x, floor(x, z), z);
          const landing = new T.Vector3(-0.58, 0, 1.145 * v.side).applyQuaternion(plane);
          root.position.sub(landing);
          pullCyclist(bike, v.side, ground)(2.64);
          walking = cyclistWalk(bike, v.side, floor);
          root.position.copy(start);
        }
        walking.root.position.set(x, floor(x, z), z);
        walking.root.rotation.y = yaw;
        walking.update(Math.max(0, t - age), pace);
        age = t;
      }
      rider.scale.setScalar(pair || v.walker ? 1 : 0);
      root.boundingSphere!.radius = rider.position.length() + 3.2;
      if (v.phase === 'park') return false;
      const frame = board(bike, pair ? v.time : Math.max(1.42, v.time), v.side, ground, shoulder);
      const actor = player.root;
      actor.position.copy(frame.place).applyQuaternion(plane).add(root.position);
      actor.quaternion.copy(plane).multiply(frame.turn);
      if (v.weight < 1) {
        actor.position.set(p.x, floor(p.x, p.z), p.z);
        actor.quaternion.slerp(playerTurn.setFromEuler(new T.Euler(0, p.yaw + Math.PI, 0)), 1 - v.weight);
      }
      frame.pose.weight = v.weight;
      player.update(dt, v.weight < 1 ? stride : 0, v.backwards, frame.pose);
      return true;
    },
  };
}
export function sharedRide(scene: T.Scene, floor: Floor, id: number) {
  let active: ReturnType<typeof remoteCar> | ReturnType<typeof remoteBike> | undefined;
  let key = '',
    slot = -1;
  function dispose() {
    active?.dispose();
    active = undefined;
  }
  return {
    dispose,
    draw(p: Pose, player: Actor, dt: number, stride: number, shadows: T.Object3D[]) {
      const v = p.vehicle;
      if (!v || (motorFromKey(v.key) && !motorsReady(modelFile))) {
        dispose();
        return false;
      }
      if (!active || key !== v.key || slot !== v.slot) {
        dispose();
        key = v.key;
        slot = v.slot;
        active = key.startsWith('cycling:') ? remoteBike(scene, slot, floor, key) : remoteCar(scene, slot, floor, key);
        active.root.name = 'Vehicle ' + id;
        active.root.userData.trafficId = key;
      }
      active.root.userData.phase = v.phase;
      active.root.userData.time = v.time;
      shadows.push(active.root);
      return active.draw(v, p, player, dt, stride, shadows);
    },
  };
}
