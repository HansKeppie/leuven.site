import { Vector4 } from 'three';
import type { RoamDrop } from '../../../shared/game.ts';
import type { Marker } from './guide.ts';
import { cityPin } from './playerMarkers.ts';
import type { Engine } from '../engine/engine.ts';
import { h } from '../ui/dom.ts';
import { cityPlayers } from './cityPlayers.ts';
import type { Live } from '../live/store.ts';
import { enterStreet } from './street.ts';
import { returnPoints } from './returnPoint.ts';

export function joinCityGame(
  en: Engine,
  live: Live,
  mast: Element,
  streets: () => readonly [string, number, number][],
) {
  const button = h('button', { class: 'drop-in', title: 'Double-click anywhere to start walking there' }, 'Free roam');
  const memory = returnPoints();
  const resume = h(
    'button',
    {
      class: 'resume-walk',
      hidden: !memory.saved,
      title: 'Return to your last outdoor position',
      onclick: () => {
        if (memory.saved) dropIn(memory.saved, true);
      },
    },
    'Resume here',
  );
  let target: Marker | undefined;
  let lastWalk: RoamDrop | undefined;
  const clip = new Vector4();
  const pin = h('div', { class: 'walk-pin', 'aria-hidden': 'true', hidden: true });
  const clear = h('button', { class: 'walk-target', hidden: true, onclick: () => mark() });
  mast.before(pin);
  mast.append(button, resume, clear);
  function mark(next?: Marker) {
    target = next;
    clear.hidden = pin.hidden = !next;
    clear.textContent = next ? 'Walk to ' + next.name + '  ×' : '';
    clear.setAttribute('aria-label', next ? 'Clear walking marker · ' + next.name : '');
    clear.title = next ? 'Clear walking marker · ' + next.name : '';
    button.title = next
      ? 'Walk from ' + (lastWalk || memory.saved ? 'your previous position' : 'Grote Markt') + ' to ' + next.name
      : 'Double-click anywhere to start walking there';
    button.focus({ preventScroll: true });
  }
  en.onFrame.push(() => {
    if (!target) return;
    const { x, z } = target;
    const { cam } = en.rig;
    clip
      .set(x, en.city.height(x, z) + 1, z, 1)
      .applyMatrix4(cam.matrixWorldInverse)
      .applyMatrix4(cam.projectionMatrix);
    const p = cityPin(clip, en.canvas.clientWidth, en.canvas.clientHeight);
    pin.style.transform = `translate(${p.x}px,${p.y}px) rotate(${p.outside ? p.angle : Math.PI / 4}rad)`;
    pin.classList.toggle('outside', p.outside);
  });
  const returnToMap = cityPlayers(en, live, mast);
  let street: ReturnType<typeof enterStreet> | undefined;
  function link(drop?: RoamDrop) {
    const url = new URL(location.href);
    for (const key of ['light', 'pitch', 'camera', 'torch', 'build']) url.searchParams.delete(key);
    if (drop) url.searchParams.set('roam', [drop.x, drop.z, drop.yaw].join(','));
    else {
      url.searchParams.delete('roam');
      url.searchParams.delete('kerstmarkt');
    }
    history.replaceState(history.state, '', url);
  }
  function leave() {
    returnToMap(street?.playerId ?? 0);
    if (street?.lastOutdoor) lastWalk = street.lastOutdoor;
    if (target && !street?.keptMapPin) mark();
    street?.dispose();
    resume.hidden = !memory.saved;
    street = undefined;
    link();
    button.focus();
  }
  function dropIn(drop: RoamDrop, resuming = false, fromLink = false) {
    if (street) return;
    if (!fromLink) link(drop);
    street = enterStreet(en, drop, leave, streets(), link, memory, resuming, target);
  }
  button.onclick = () => {
    // Searching centres the camera on the selection. It must not move
    // the walker there as well, or the route ends before it starts.
    if (target) {
      dropIn(lastWalk ?? memory.saved ?? { x: 95, z: 73, yaw: 2.22 }, true);
      return;
    }
    const { x, z, az } = en.rig.goal;
    dropIn(Math.hypot(x - 38, z - 72) < 12 ? { x: 95, z: 73, yaw: 2.22 } : { x, z, yaw: (-az * Math.PI) / 180 });
  };
  const parts = new URLSearchParams(location.search).get('roam')?.split(',');
  if (parts && [2, 3].includes(parts.length) && parts.every((s) => s.trim() && Number.isFinite(Number(s))))
    dropIn({ x: +parts[0], z: +parts[1], yaw: Number(parts[2] ?? 0) }, false, true);
  return { dropIn, mark };
}
