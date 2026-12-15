import { Group, MathUtils, Vector3, type Scene } from 'three';
import type { Point } from '../../../shared/game.ts';
import { busPose } from './busMotion.ts';
import { BusTrip } from './busTrip.ts';
import { pedestrian } from './pedestrian.ts';
import { Path, type BusRoute } from './routes.ts';

const { smoothstep, lerp } = MathUtils;
type Rider = ReturnType<typeof pedestrian>;
type Service = BusTrip & { model?: Group; motion: { lean: number } };

// Times start when the real sliding panels have cleared the middle entrance.
// The queue is on the kerb, behind the player's position in the front aisle.
export function boardingPose(index: number, elapsed: number) {
  const side = index ? 1 : -1;
  const t = Math.max(0, elapsed - index * 0.94);
  const x = Math.max(0, 2.46 + 0.91 * index - t * 1.53);
  const corner = t - (2.46 + 0.91 * index) / 1.53;
  const turn = smoothstep(corner, -0.22, 0.21);
  const aisle = smoothstep(corner, -0.12, 1.09);
  const across = smoothstep(corner, 0.82, 1.53);
  const sit = smoothstep(corner, 1.35, 1.99);
  return {
    x: x + side * across * 0.518,
    z: 0.47 - index * 0.34 * (1 - smoothstep(t, 0, 0.82)) + 1.2 * aisle + 0.309 * sit,
    rise: smoothstep(1.82 - x, 0, 0.73),
    yaw: (-Math.PI / 2) * (1 - turn) + side * Math.PI * smoothstep(corner, 0.65, 1.63),
    sit,
  };
}

// A closed or closing door cannot admit a late arrival. Leave enough
// dwell time for the second walker to get fully inside before closing.
export function admitQueue(opening: number, wait: number) {
  return opening > 0.56 && wait > 6.05;
}

function doorGap(model: Group) {
  return Math.min(-model.getObjectByName('DoorFront')!.position.z, model.getObjectByName('DoorBack')!.position.z);
}

export function stationQueue(scene: Scene, route: BusRoute, floor: (x: number, z: number) => number) {
  const stop = 'Station perron 4';
  const preview = new BusTrip(route, new Path(route.points), 0);
  preview.arrive(route.stops.findIndex(([, name]) => name === stop));
  const anchor = new Group();
  anchor.name = 'Station perron 4';
  const { x, z } = preview.position;
  const ground = busPose(preview.position, floor, anchor.rotation);
  anchor.position.set(x, ground, z);
  const foot = new Vector3();
  const waiting: Rider[] = [];
  let aboard: Rider[] = [];
  let owner: Service | undefined;
  let elapsed = 0;
  let lastWait = 0;
  let sequence = 0;
  const clear = (group: Rider[]) => {
    for (const rider of group) {
      rider.root.removeFromParent();
      rider.dispose();
    }
    group.length = 0;
  };
  function reset() {
    clear(aboard);
    owner = undefined;
    lastWait = 0;
    elapsed = 0;
  }
  function update(p: Point, visible: Service[], dt: number) {
    const near = Math.hypot(p.x - x, p.z - z) < 95;
    const service = near ? visible.find((b) => b.route === route && b.here === stop && b.model?.visible) : undefined;
    if (owner && (!owner.model?.parent || (service && (service !== owner || service.wait > lastWait + 0.01)))) reset();
    if (owner) lastWait = owner.wait;
    if (!near && !waiting.length && !owner) return;
    // Keep a boarded pair on the same chassis even if the player gets off.
    // Once that bus has left the stand, the next pair can wait on the kerb.
    if (near && !waiting.length && (!owner || Math.hypot(owner.position.x - x, owner.position.z - z) > 14)) {
      if (!anchor.parent) scene.add(anchor);
      for (let i = 0; i < 2; i++) {
        const rider = pedestrian(8 + 2 * sequence + i, 'boarding');
        rider.root.name = 'Perronreiziger ' + (i + 1);
        anchor.add(rider.root);
        waiting.push(rider);
      }
      sequence = (sequence + 1) % 5;
    }
    if (!near && waiting.length) clear(waiting);
    if (!owner && service && waiting.length && admitQueue(doorGap(service.model!), service.wait)) {
      owner = service;
      lastWait = service.wait;
      aboard = waiting.splice(0);
    }
    function place(rider: Rider, i: number, t: number) {
      const pose = boardingPose(i, t);
      const root = rider.root;
      const walked = Math.hypot(root.position.x - pose.x, root.position.z - pose.z);
      if (t && pose.x < 0.89 && root.parent === anchor) owner!.model!.add(root);
      let y = 0.38;
      if (pose.rise < 1) {
        foot.set(pose.x, 0, pose.z).applyQuaternion(anchor.quaternion).add(anchor.position);
        y = lerp(floor(foot.x, foot.z) - foot.y, 0.38, pose.rise);
      }
      root.position.set(pose.x, y, pose.z);
      root.rotation.y = pose.yaw;
      const speed = t > 0 && dt > 0 && !pose.sit ? Math.min(1.65, walked / dt) : 0;
      rider.update(
        dt,
        speed,
        false,
        pose.sit
          ? { kind: 'passenger', seat: 'bus', lean: owner!.motion.lean, size: rider.size, weight: pose.sit }
          : undefined,
      );
    }
    waiting.forEach((rider, i) => place(rider, i, 0));
    if (!owner) return;
    if (elapsed < 5.2 && owner.here === stop && doorGap(owner.model!) > 0.56) elapsed += dt;
    else if (elapsed < 5.2) {
      // A skip advances the whole trip. People still on the platform
      // stay there, while those already across the sill take their seats.
      for (let i = aboard.length - 1; i >= 0; i--)
        if (aboard[i].root.parent === anchor) {
          const rider = aboard.splice(i, 1)[0];
          if (near) waiting.unshift(rider);
          else {
            rider.root.removeFromParent();
            rider.dispose();
          }
        }
      elapsed = 5.2;
    }
    aboard.forEach((rider, i) => place(rider, i, elapsed));
  }
  return {
    update,
    dispose() {
      reset();
      clear(waiting);
      anchor.removeFromParent();
    },
  };
}
