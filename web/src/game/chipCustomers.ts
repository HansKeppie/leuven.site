import { MathUtils, PerspectiveCamera, Vector3, type Object3D, type Scene } from 'three';
import type { Point } from '../../../shared/game.ts';
import { pepas } from '../../../shared/pepas.ts';
import type { GameAudio } from './audio.ts';
import { ChipQueue, guestResponse } from './chipQueue.ts';
import type { contactShadows } from './contact.ts';
import { pedestrian } from './pedestrian.ts';

export function chipCustomers(scene: Scene, floor: (x: number, z: number) => number, audio: GameAudio) {
  let queue: ChipQueue | undefined;
  const actors: ReturnType<typeof pedestrian>[] = [];
  const lens = new PerspectiveCamera();
  const face = new Vector3();
  let guest: number | undefined;
  let answer = 0,
    elapsed = 0;

  // A cut to the counter follows an explicit "next visit" action.
  // Leave the player, contacts, and shared street lens where they are.
  function visit(again: boolean) {
    if (!queue) return;
    const i = queue.nextVisit(again ? guest : undefined);
    if (i < 0) return;
    guest = i;
    answer = 0;
    for (const actor of actors) actor.root.userData.placed = false;
    return i ? 'Sam' : 'Jules';
  }
  function react(correct: boolean) {
    answer = correct ? 1 : -1;
    elapsed = 0;
  }
  function leave() {
    answer = 0;
    guest = undefined;
  }
  function portrait(cam: PerspectiveCamera, panel: HTMLDialogElement) {
    if (guest === undefined || !panel.open) return;
    const root = actors[guest]?.root;
    const neck = root?.getObjectByName('neck');
    if (!neck) return;
    const { innerWidth: w, innerHeight: h } = window;
    const { top, right } = panel.getBoundingClientRect();
    const wide = right < w * 0.79;
    const width = wide ? w - right : w;
    const height = wide ? h : top;
    const distance = 1.013;
    const scale = Math.min(height / 0.85, width / 0.71);
    if (scale < 54) return;
    // Keep portrait and order side by side or stack them on a phone.
    lens.copy(cam, false);
    lens.fov = MathUtils.radToDeg(2 * Math.atan(h / (scale * distance * 2)));
    lens.zoom = 1;
    lens.setViewOffset(w, h, wide ? -right / 2 : 0, wide ? 0 : (h - top) / 2, w, h);
    neck.getWorldPosition(face);
    const yaw = 1.45;
    lens.position.set(
      root.position.x + distance * Math.sin(yaw),
      face.y + 0.055,
      root.position.z + distance * Math.cos(yaw),
    );
    lens.rotation.set(0, yaw, 0, 'YXZ');
    lens.updateMatrixWorld(true);
    return lens;
  }

  function dispose() {
    leave();
    for (const actor of actors) {
      actor.root.removeFromParent();
      actor.dispose();
    }
    actors.length = 0;
    queue = undefined;
  }
  return {
    dispose,
    visit,
    react,
    leave,
    portrait,
    update(
      person: Point,
      dt: number,
      height: number | undefined,
      rain: number,
      contacts: ReturnType<typeof contactShadows>,
      casters: Object3D[],
      counterDt: number,
      reduced: boolean,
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
      elapsed += counterDt;
      const response = reduced ? 0 : guestResponse(answer, elapsed);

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
        if (guest === i) {
          // Settle a walking guest on the cut. In reduced motion the
          // face stays completely still while the ticket is open.
          actor.update(first ? 0.18 : reduced ? 0 : counterDt, 0, false, {
            glance: answer < 0 ? response : 0,
            nod: answer > 0 ? response : 0,
          });
        } else actor.update(dt, speed, false, { glance });
        const foot = actor.footfall;
        if (distance < 14 && foot && previous && foot !== previous && audio.audible)
          audio.walker(root.position, speed, foot);
        casters.push(root);
        contacts.add(x, y, z, heading, false);
      }
    },
  };
}
