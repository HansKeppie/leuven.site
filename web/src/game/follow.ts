import type { Cycle } from './cycling.ts';
import { playerBike } from './playerBike.ts';
import * as T from 'three';
import { launch, type Flight } from './excursions.ts';
import type { WalkGrid } from '../../../shared/game.ts';
import { pedestrian } from './pedestrian.ts';
import { receiveStreetSun } from './streetLighting.ts';

function courierBoard() {
  const group = new T.Group();
  const steel = new T.MeshStandardMaterial({ color: 0x353934 });
  const rubber = new T.MeshStandardMaterial({ color: 0x15191d });
  const lamp = new T.MeshBasicMaterial({ color: new T.Color(4, 0.05, 0.01) });
  const deck = new T.Mesh(new T.BoxGeometry(0.55, 0.103, 1.08), steel);
  deck.position.y = 0.14;
  group.add(deck);
  const wheel = new T.CylinderGeometry(0.123, 0.123, 0.085, 18).rotateZ(Math.PI / 2);
  for (const x of [-0.29, 0.29]) {
    const light = new T.Mesh(new T.BoxGeometry(0.12, 0.042, 0.03), lamp);
    light.position.set(0.66 * x, 0.153, 0.54);
    group.add(light);
    for (const z of [-0.4, 0.4]) {
      const tyre = new T.Mesh(wheel, rubber);
      tyre.position.set(x, 0.12, z);
      group.add(tyre);
    }
  }
  receiveStreetSun(group);
  return group;
}

export function followCamera(scene: T.Scene, floor: (x: number, z: number) => number) {
  const model = pedestrian(3);
  const board = courierBoard();
  const bike = playerBike(scene);
  scene.add(model.root, board);
  const origin = new T.Vector3(),
    boom = new T.Vector3(),
    target = new T.Vector3();
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let length = 1,
    gait = 0,
    stride = 0,
    extension = 0,
    lean = 0,
    lastYaw = 0;
  return {
    model,
    bike,
    update(
      cam: T.PerspectiveCamera,
      nav: WalkGrid | undefined,
      dt: number,
      lift: number,
      speed: number,
      backwards: boolean,
      enabled: boolean,
      riding: boolean,
      flight: Flight | undefined,
      facing = cam.rotation.y,
      cycle?: Cycle,
      obstructed?: (point: T.Vector3) => boolean,
    ) {
      origin.copy(cam.position);
      bike.root.visible = board.visible = model.root.visible = false;
      if (cycle) bike.update(cycle, origin.x, floor(origin.x, origin.z), origin.z, still);
      if (!enabled || !nav) {
        lastYaw = cam.rotation.y;
        return;
      }
      const yaw = cam.rotation.y;
      const turn = Math.atan2(Math.sin(yaw - lastYaw), Math.cos(yaw - lastYaw));
      lastYaw = yaw;
      lean += ((riding ? T.MathUtils.clamp(turn * speed, -0.13, 0.13) : 0) - lean) * (1 - Math.exp(-dt * 7));
      extension += ((riding || cycle ? 0.74 : 0) - extension) * (1 - Math.exp(-dt * 6));
      const walk = !still && lift < 0.04 && !riding && !cycle ? Math.min(speed, 7) : 0;
      stride += dt * walk * 2.7;
      boom
        .set(
          Math.min(0.67, cam.aspect * 0.82) + walk * 0.004 * Math.sin(stride),
          (flight ? 2.45 : 0.42) + walk * 0.003 * Math.cos(2 * stride),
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
      board.visible = riding;
      board.position.set(origin.x, floor(origin.x, origin.z) + lift, origin.z);
      board.rotation.set(0, yaw, lean * 0.5, 'YXZ');
      model.root.position.copy(board.position);
      if (riding) model.root.position.y += 0.19;
      model.root.rotation.set(riding ? Math.min(speed, 15) * 0.006 : 0, facing + Math.PI, -lean, 'YXZ');
      gait += (Math.min(7, speed) - gait) * (1 - Math.exp(-dt * 12));
      model.update(dt, riding || lift > 0.04 ? 0 : gait, backwards, flight);
    },
    dispose() {
      model.dispose();
      bike.dispose();
      board.removeFromParent();
      board.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.material.dispose();
          o.geometry.dispose();
        }
      });
    },
  };
}
