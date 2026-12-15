import type { RoamDrop } from '../../../shared/game.ts';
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
  mast.append(button, resume);
  const returnToMap = cityPlayers(en, live, mast);
  let street: ReturnType<typeof enterStreet> | undefined;
  function link(drop?: RoamDrop) {
    const url = new URL(location.href);
    if (drop) url.searchParams.set('roam', [drop.x, drop.z, drop.yaw].join(','));
    else {
      url.searchParams.delete('roam');
      url.searchParams.delete('kerstmarkt');
    }
    history.replaceState(history.state, '', url);
  }
  function leave() {
    returnToMap(street?.playerId ?? 0);
    street?.dispose();
    resume.hidden = !memory.saved;
    street = undefined;
    link();
    button.focus();
  }
  function dropIn(drop: RoamDrop, resuming = false) {
    if (street) return;
    link(drop);
    street = enterStreet(en, drop, leave, streets(), link, memory, resuming);
  }
  button.onclick = () => {
    const { x, z, az } = en.rig.goal;
    dropIn(Math.hypot(x - 38, z - 72) < 12 ? { x: 95, z: 73, yaw: 2.22 } : { x, z, yaw: (-az * Math.PI) / 180 });
  };
  const parts = new URLSearchParams(location.search).get('roam')?.split(',');
  if (parts && [2, 3].includes(parts.length) && parts.every((s) => s.trim() && Number.isFinite(Number(s))))
    dropIn({ x: +parts[0], z: +parts[1], yaw: Number(parts[2] ?? 0) });
  return dropIn;
}
