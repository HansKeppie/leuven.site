import { MathUtils, type Scene } from 'three';
import type { Point } from '../../../shared/game.ts';
import { h } from '../ui/dom.ts';
import { estate, passenger } from './estate.ts';
import { estateFinder } from './estateFinder.ts';
import type { Translate } from './navigationLanguage.ts';
import { blocksVisitor, compass, nearHandle, oostStops, visitorEstate } from './oostWalk.ts';
import type { Directions } from './walkingRoute.ts';

// A visitor's spare key is independent of the player's parked car. Keep
// the walk local to this session and leave the normal map markers alone.
export function lostCar(
  scene: Scene,
  floor: (x: number, z: number) => number,
  t: Translate,
  focus: () => void,
  ring: (key: ReturnType<typeof estateFinder>) => void,
) {
  let vehicle: ReturnType<typeof estate> | undefined;
  let key: ReturnType<typeof estateFinder> | undefined;
  let stops: ReturnType<typeof oostStops> = [];
  let step = 0,
    line = true,
    opening = false,
    angle = 0,
    ready = false,
    still = false;
  let last = -Infinity,
    revision = -1;
  const title = h('div', { class: 'oost-title', role: 'status' });
  const button = (fn: () => void) =>
    h('button', {
      onclick() {
        fn();
        focus();
      },
    });
  const direct = button(() => choose(false)),
    scenic = button(() => choose(true));
  const locate = button(() => {
    const now = performance.now();
    if (!key || opening || now - last < 3000) return;
    ring(key);
    last = now;
  });
  const guide = button(() => {
    line = !line;
  });
  const cancel = button(reset);
  const panel = h(
    'div',
    { class: 'oost-walk', hidden: true },
    title,
    h('div', {}, direct, scenic, locate, guide, cancel),
  );
  function label(el: HTMLElement, value: string) {
    if (el.textContent !== value) el.textContent = value;
  }
  function reset() {
    panel.hidden = true;
    key?.dispose();
    vehicle?.dispose();
    key = vehicle = undefined;
    stops = [];
    last = -Infinity;
    step = angle = 0;
    line = true;
    ready = opening = false;
  }
  function choose(scenic: boolean) {
    if (vehicle) return;
    stops = oostStops(scenic);
    vehicle = estate(floor, passenger);
    const { x, z, yaw } = visitorEstate;
    vehicle.root.rotation.y = yaw;
    vehicle.update(x, z, 0);
    vehicle.root.visible = false;
    scene.add(vehicle.root);
    key = estateFinder(vehicle.body, vehicle.slot);
    key.remember(stops.at(-1)!);
  }
  return {
    panel,
    reset,
    start() {
      reset();
      panel.hidden = false;
    },
    get active() {
      return !panel.hidden;
    },
    get parked() {
      return vehicle?.root.visible ? vehicle.root : undefined;
    },
    get ready() {
      return ready && !opening;
    },
    get pin() {
      return opening ? undefined : stops[step];
    },
    get line() {
      return line;
    },
    shortcut(code: string) {
      if (panel.hidden || opening) return;
      if (code === 'KeyK') (vehicle ? locate : direct).click();
      if (code === 'KeyJ') (vehicle ? guide : scenic).click();
    },
    open() {
      if (!ready || opening) return;
      opening = true;
      if (still) angle = 1;
    },
    blocks(p: Point) {
      return !!vehicle && blocksVisitor(p, opening);
    },
    update(person: Point, dt: number, reduced: boolean, height: number) {
      still = reduced;
      direct.hidden = scenic.hidden = !!vehicle;
      locate.hidden = guide.hidden = !vehicle || opening;
      label(cancel, t(opening ? 'Done' : 'Cancel'));
      if (!vehicle) {
        label(title, t('Find the green estate at Oost'));
        label(direct, t('Direct (K)'));
        label(scenic, t('Bike racks (J)'));
        return;
      }
      const { x, z } = visitorEstate;
      const near = Math.hypot(person.x - x, person.z - z) < 105;
      if (near && (!vehicle.root.visible || revision !== height)) {
        vehicle.update(x, z, 0);
        revision = height;
      }
      vehicle.root.visible = near;
      key!.update(still);
      if (opening) {
        angle = still ? 1 : Math.min(1, angle + dt / 0.82);
        vehicle.controls(1.02 * MathUtils.smoothstep(angle, 0, 1), 0);
        label(title, t(angle === 1 ? '✓ Found the green estate' : 'Opening passenger door'));
        return;
      }
      const target = stops[step];
      if (step + 1 < stops.length && Math.hypot(person.x - target.x, person.z - target.z) < target.radius) step++;
      ready = nearHandle(person);
      const wait = Math.ceil((last + 3000 - performance.now()) / 1000);
      label(locate, t('Key (K)') + (wait > 0 ? ' · ' + wait : ''));
      label(guide, t(line ? 'Bearing (J)' : 'Show line (J)'));
    },
    hint(person: Point, route?: Directions) {
      if (!vehicle || opening) return;
      const next = stops[step];
      const to = route?.path[route.next] ?? next;
      const m = Math.round(Math.hypot(person.x - to.x, person.z - to.z));
      label(
        title,
        ready
          ? t('Passenger door')
          : line
            ? t('Find the green estate at Oost')
            : t(next.name) + ' · ' + t(compass(person, to)) + ' · ' + m + ' m',
      );
    },
  };
}
