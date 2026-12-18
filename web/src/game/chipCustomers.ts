import { MathUtils, type Object3D, type Scene } from 'three';
import type { Point } from '../../../shared/game.ts';
import { pepas } from '../../../shared/pepas.ts';
import type { GameAudio } from './audio.ts';
import { ChipQueue } from './chipQueue.ts';
import type { contactShadows } from './contact.ts';
import { pedestrian } from './pedestrian.ts';

export function chipCustomers(scene: Scene, floor: (x: number, z: number) => number, audio: GameAudio) {
  let queue: ChipQueue | undefined;
  const actors: ReturnType<typeof pedestrian>[] = [];
  function dispose() {
    for (const actor of actors) {
      actor.root.removeFromParent();
      actor.dispose();
    }
    actors.length = 0;
    queue = undefined;
  }
  return {
    dispose,
    update(
      person: Point,
      dt: number,
      height: number | undefined,
      rain: number,
      contacts: ReturnType<typeof contactShadows>,
      casters: Object3D[],
    ) {
      const distance = Math.hypot(person.x - pepas.x, person.z - pepas.z);
      if (height === undefined || distance > 45) {
        if (queue) dispose();
        return;
      }
      if (!queue) {
        if (distance > 37) return;
        queue = new ChipQueue();
        for (const seed of [5, 3]) {
          const actor = pedestrian(seed, 'bystander');
          actor.root.name = 'Pepas customer';
          actors.push(actor);
          scene.add(actor.root);
        }
      }
      queue.advance(dt, person);
      for (const [i, actor] of actors.entries()) {
        const { root } = actor;
        const { x, z, heading, glance, at } = queue.walkers[i];
        const ground = floor(x, z);
        const y = MathUtils.lerp(height, ground, MathUtils.smoothstep(at, 0.46, 1.38));
        const first = !root.userData.placed;
        // The clip advances by actual metres, including the lateral step.
        // On the spot the ball of the foot travels a short arc instead.
        const metres = Math.hypot(x - root.position.x, z - root.position.z);
        const arc = 0.17 * Math.abs(heading - root.rotation.y);
        const speed = first || !dt ? 0 : Math.max(metres, arc) / dt;
        root.position.set(x, y + 0.018, z);
        root.rotation.y = heading;
        root.userData.placed = true;
        const previous = actor.footfall;
        actor.setRain(at < 0 ? 0 : rain);
        actor.update(dt, speed, false, { glance });
        const foot = actor.footfall;
        if (distance < 14 && foot && previous && foot !== previous && audio.audible)
          audio.walker(root.position, speed, foot);
        casters.push(root);
        contacts.add(x, y, z, heading, false);
      }
    },
  };
}
