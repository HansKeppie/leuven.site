import { MathUtils, type Group } from 'three';
import { pedestrian } from './pedestrian.ts';

// Coach 2, the Leuven end. The middle coach is straight and level
// here, so its local axes coincide with those of platform 1.
const door = -7.318;
const { smoothstep } = MathUtils;

export function platformPose(index: number, time: number) {
  // Two people take a step back to leave room for the exit stream.
  if (index >= 2) {
    const shift = smoothstep(time, 0, 0.96);
    return {
      x: door - (index === 2 ? 1.53 : 2.56) - 0.45 * shift,
      z: (index === 2 ? 4.12 : 4.55) + 0.64 * shift,
      y: 0.742,
      yaw: 2.62 - shift * 0.26,
      backwards: true,
    };
  }
  // Start beside the aisle, pass between the two door jambs, step
  // down via the extended tread and turn clear of the player's exit.
  const side = index ? -1 : 1;
  const t = Math.max(0, time - 0.56 * index);
  const ahead = Math.min(1.88, 1.34 * t);
  const turn = smoothstep(t, 1, 1.84);
  const along = Math.max(0, t - 1.13);
  const distance = Math.min(4.7, along * 1.46);
  const z = 0.96 + ahead + 0.28 * turn;
  const step = smoothstep(z, 1.3, 1.63);
  const platform = smoothstep(z, 1.76, 2.14);
  return {
    x: door + side * (0.353 + distance),
    z,
    y: 0.976 - 0.15 * step - 0.084 * platform,
    yaw: side * Math.PI * 0.5 * turn,
    backwards: false,
  };
}

export function leuvenPassengers(platform: Group, car: Group) {
  const people = Array.from({ length: 4 }, (_, i) => {
    const actor = pedestrian(74 + i, 'bystander');
    actor.root.name = (i < 2 ? 'Alighting ' : 'Platform queue ') + ((i % 2) + 1);
    (i < 2 ? car : platform).add(actor.root);
    return actor;
  });
  let elapsed = 0;
  let inbound = false;
  let opening = false;
  function reset() {
    elapsed = 0;
    opening = inbound = false;
    for (const rider of people.slice(0, 2)) {
      rider.root.visible = false;
      if (rider.root.parent !== car) car.add(rider.root);
    }
  }
  reset();
  return {
    arrive() {
      reset();
      inbound = true;
    },
    reset,
    // Preserve the open doors when a player steps off and immediately
    // reboards. All four actors are on safe platform ground by this point.
    get crossing() {
      return opening && elapsed < 1.88;
    },
    update(dt: number, open: boolean) {
      if (inbound && open) opening = true;
      if (opening) elapsed = Math.min(5, elapsed + dt);
      for (const [index, actor] of people.entries()) {
        const { root } = actor;
        const leaving = index < 2;
        if (leaving && !inbound) continue;
        if (leaving && opening && root.parent !== platform) platform.add(root);
        root.visible = true;
        if (!root.parent?.visible) continue;
        const pose = platformPose(index, elapsed);
        const speed =
          dt > 0 && opening ? Math.min(1.6, Math.hypot(root.position.x - pose.x, root.position.z - pose.z) / dt) : 0;
        root.position.set(pose.x, pose.y, pose.z);
        root.rotation.y = pose.yaw;
        actor.update(dt, speed, pose.backwards);
      }
    },
    dispose() {
      for (const rider of people) rider.dispose();
    },
  };
}
