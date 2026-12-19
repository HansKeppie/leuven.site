import { setHidden } from './visibility.ts';
import { MathUtils } from 'three';
import type { Point } from '../../../shared/game.ts';
import { ground as pitch } from '../../../shared/denDreef.ts';
import { h } from '../ui/dom.ts';

export const ceiling = 320;

// Thermals over paved squares, parks and the canal. The first is directly
// downrange of the library, so a hands-off launch crosses the rising air.
export const thermals = [
  { x: 392, z: 157, r: 43 },
  { x: 90, z: 71, r: 57 },
  { x: -71, z: 202, r: 45 },
  { x: 164, z: 483, r: 61 },
  { x: -628, z: 224, r: 55 },
  { x: 91, z: -873, r: 73 },
  { x: 1010, z: -160, r: 58 },
  { x: 1289, z: -602, r: 65 },
  { x: -263, z: 875, r: 50 },
  { x: -1156, z: 1747, r: 82 },
  { x: 1019, z: 1676, r: 74 },
  { x: -1238, z: -515, r: 77 },
  { x: pitch.x, z: pitch.z, r: 67 },
];

export function thermalRise(distance: number, radius: number) {
  return 6.4 * (1 - MathUtils.smoothstep(distance / radius, 0.25, 1));
}

export function nearestThermal(p: Point) {
  let centre = thermals[0],
    distance = Infinity;
  for (const t of thermals) {
    const d = Math.hypot(p.x - t.x, p.z - t.z);
    if (d < distance) {
      centre = t;
      distance = d;
    }
  }
  return { centre, distance, rise: thermalRise(distance, centre.r) };
}

// Arcade lift is available everywhere. A canopy takes time to settle on
// release, and the strength of the lift tapers near the flight ceiling.
export function climbResponse(
  previous: number,
  height: number,
  bank: number,
  forward: number,
  assist: boolean,
  descend: boolean,
  rise: number,
  dt: number,
) {
  const sink = 1.72 + Math.abs(bank) + Math.max(0, forward) * 1.3;
  const strength = assist ? Math.max(10.3, rise + 6.6) : rise;
  const target = descend ? -sink - 9 : strength - sink;
  const limit = Math.max(0, ceiling - height) * 0.43;
  const desired = Math.min(target, limit);
  return {
    rate: Math.min(limit, MathUtils.damp(previous, desired, descend ? 4.8 : 3.1, dt)),
    limited: target > limit,
  };
}

export function liftControls() {
  const pointers = new Map<number, number>();
  const control = (name: string, key: string, direction: number) => {
    const button = h(
      'button',
      { title: 'Hold ' + key + ' to ' + name.toLowerCase(), 'aria-label': name },
      name,
      h('kbd', {}, key),
    );
    button.onpointerdown = (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      pointers.set(e.pointerId, direction);
      button.setPointerCapture(e.pointerId);
    };
    button.onpointerup = button.onpointercancel = button.onlostpointercapture = (e) => pointers.delete(e.pointerId);
    button.oncontextmenu = (e) => e.preventDefault();
    return button;
  };
  const up = control('Lift', 'Space', 1),
    down = control('Descend', 'Shift', -1);
  const element = h(
    'div',
    { class: 'glide-controls', hidden: true, role: 'group', 'aria-label': 'Flight altitude' },
    up,
    down,
  );
  const reset = () => pointers.clear();
  return {
    element,
    reset,
    liftKey(label: string) {
      up.querySelector('kbd')!.textContent = label;
      up.title = 'Hold ' + label + ' to lift';
    },
    read(enabled: boolean, space: boolean, shift: boolean) {
      setHidden(element, !enabled);
      if (!enabled) reset();
      const climb = enabled && (space || [...pointers.values()].includes(1));
      const descend = enabled && !climb && (shift || [...pointers.values()].includes(-1));
      up.classList.toggle('held', climb);
      down.classList.toggle('held', descend);
      return { climb, descend };
    },
  };
}
