import { Vector4 } from 'three';
import type { Engine } from '../engine/engine.ts';
import type { Live } from '../live/store.ts';
import { h } from '../ui/dom.ts';
import { cityPin, type ScreenPoint } from './playerMarkers.ts';
import { multiplayerEnabled, playerColor } from './roamConnection.ts';

// The aerial view reads positions from the public city stream. Looking
// around never adds a character to the street or counts as a player.
export function cityPlayers(en: Engine, live: Live, mast: Element) {
  const layer = h('div', { class: 'city-players', role: 'group', 'aria-label': 'Free roam players' });
  mast.before(layer);
  const clip = new Vector4();
  const pins = new Map<number, HTMLButtonElement>();
  let previous = 0,
    enabled = multiplayerEnabled();
  window.addEventListener('storage', () => {
    enabled = multiplayerEnabled();
  });
  en.onFrame.push(() => {
    const players = enabled ? live.players : [];
    if (!players.length && !pins.size && !previous) return;
    if (previous && !players.some(([id]) => id === previous)) previous = 0;
    for (const [id, pin] of pins) {
      if (id === previous || !players.some(([key]) => key === id)) {
        pin.remove();
        pins.delete(id);
      }
    }
    const { cam } = en.rig;
    const width = en.canvas.clientWidth,
      height = en.canvas.clientHeight;
    const occupied: ScreenPoint[] = [];
    for (const [id, x, y, z] of players) {
      if (id === previous) continue;
      let pin = pins.get(id);
      if (!pin) {
        pin = h(
          'button',
          { class: 'city-player', 'data-player': String(id), 'aria-label': 'Centre map on player P' + id },
          h('i', { 'aria-hidden': 'true' }),
          h('span', {}, 'P' + id),
        );
        pin.style.color = playerColor(id);
        pin.onclick = () => {
          const point = live.players.find(([key]) => key === id);
          if (point) en.rig.flyTo({ x: point[1], z: point[3], dist: Math.min(380, en.rig.goal.dist) });
        };
        layer.append(pin);
        pins.set(id, pin);
      }
      clip
        .set(x, y + 1, z, 1)
        .applyMatrix4(cam.matrixWorldInverse)
        .applyMatrix4(cam.projectionMatrix);
      const p = cityPin(clip, width, height);
      // Move only the labels when friends are standing together. Their dots
      // and the bearings of offscreen arrows stay on the original positions.
      let shift = 0;
      for (let i = 0; i < players.length; i++) {
        if (occupied.every((q) => Math.abs(p.x - q.x) > 48 || Math.abs(p.y + shift - q.y) > 25)) break;
        shift += p.y < height / 2 ? 26 : -26;
      }
      occupied.push({ x: p.x, y: p.y + shift });
      pin.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px)`;
      pin.style.setProperty('--shift', shift + 'px');
      pin.style.setProperty('--angle', p.angle + 'rad');
      pin.dataset.kind = p.outside ? 'arrow' : 'dot';
    }
  });
  return (id: number) => {
    previous = id;
    enabled = multiplayerEnabled();
  };
}
