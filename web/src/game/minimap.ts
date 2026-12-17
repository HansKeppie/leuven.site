import { inBasin, quayHeight } from '../../../shared/vaartkom.ts';
import type { Point } from '../../../shared/game.ts';
import { h } from '../ui/dom.ts';
import type { Roster } from '../../../shared/presence.ts';
import { streetPin, type ScreenPoint } from './playerMarkers.ts';
import { playerColor } from './roamConnection.ts';
import type { Traversal } from './traversal.ts';
import { nextBend, type Directions } from './walkingRoute.ts';
import type { Translate } from './navigationLanguage.ts';

export const MINIMAP_RADIUS = 60;
export function marker(center: Point, place: Point) {
  const x = place.x - center.x,
    z = place.z - center.z;
  const distance = Math.hypot(x, z),
    scale = Math.min(1, 55 / distance);
  return { x: x * scale, z: z * scale, distance };
}

// Keep the next stretch at map scale. Projecting each bend onto the rim
// like the gold pin would draw chords across intervening buildings.
export function walkingLine(center: Point, { path, next }: Directions) {
  let line = '0,0';
  let from = center;
  let remaining = MINIMAP_RADIUS - 2;
  for (let i = next; i < path.length && remaining > 0; i++) {
    const to = path[i];
    const dx = to.x - from.x, dz = to.z - from.z;
    const length = Math.hypot(dx, dz);
    const t = Math.min(1, remaining / length);
    line += ' ' + (from.x - center.x + dx * t) + ',' + (from.z - center.z + dz * t);
    remaining -= length;
    from = to;
  }
  return line;
}

// Measure the actual perimeter rather than treating dark map pixels (including
// buildings, canals and small courtyards) as the end of the city.
export function edgeRange(center: Point, boundary: Traversal['boundary']) {
  if (!boundary) return;
  let nearest = MINIMAP_RADIUS;
  for (let i = 1; i < boundary.length; i++) {
    const [x, z] = boundary[i - 1], [u, v] = boundary[i];
    const dx = u - x, dz = v - z;
    const t = ((center.x - x) * dx + (center.z - z) * dz) / (dx * dx + dz * dz || 1);
    const along = Math.max(0, Math.min(1, t));
    nearest = Math.min(nearest, Math.hypot(center.x - x - dx * along, center.z - z - dz * along));
  }
  if (nearest < MINIMAP_RADIUS) return Math.round(nearest);
}

function shape<K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string>) {
  const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
  return element;
}

// Cache a small, padded neighbourhood of the active city's walkable corridors and
// surface materials. Walking pans this raster, turning only rotates the player.
function streetRaster(traversal: Traversal) {
  const size = MINIMAP_RADIUS * 2 + 48;
  const tile = h('canvas', { width: size, height: size });
  const ctx = tile.getContext('2d')!;
  const pixels = ctx.createImageData(size, size);
  const colors = {
    block: [30, 43, 52],
    canal: [39, 114, 139],
    street: [105, 124, 132],
    square: [146, 144, 126],
    path: [157, 168, 159],
    grass: [67, 102, 83],
  };
  let left = Infinity,
    top = Infinity,
    hadSurfaces = false;
  return (canvas: HTMLCanvasElement, center: Point) => {
    const nav = traversal.walkGrid;
    if (!nav) return;
    if (
      Math.abs(center.x - left - size / 2) > 22 ||
      Math.abs(center.z - top - size / 2) > 22 ||
      hadSurfaces !== traversal.groundReady
    ) {
      left = Math.floor(center.x - size / 2);
      top = Math.floor(center.z - size / 2);
      hadSurfaces = traversal.groundReady;
      for (let j = 0; j < size; j++)
        for (let i = 0; i < size; i++) {
          const x = left + i + 0.5,
            z = top + j + 0.5;
          const color =
            quayHeight(x, z) !== undefined
              ? colors.square
              : inBasin(x, z)
                ? colors.canal
                : colors[nav.groundOpen(nav.index({ x, z })) ? traversal.footing(x, z) : 'block'];
          const offset = (j * size + i) * 4;
          pixels.data.set(color, offset);
          pixels.data[offset + 3] = 255;
        }
      ctx.putImageData(pixels, 0, 0);
    }
    const map = canvas.getContext('2d')!;
    const span = MINIMAP_RADIUS * 2;
    map.drawImage(tile, center.x - left - MINIMAP_RADIUS, center.z - top - MINIMAP_RADIUS,
      span, span, 0, 0, canvas.width, canvas.height);

    // Keep the tint and dashes beneath the directions, pin and player arrows.
    const boundary = traversal.boundary;
    const metres = edgeRange(center, boundary);
    if (!boundary || metres === undefined) return;
    map.save();
    map.scale(canvas.width / span, canvas.height / span);
    map.translate(MINIMAP_RADIUS - center.x, MINIMAP_RADIUS - center.z);
    map.beginPath();
    for (const [x, z] of boundary) map.lineTo(x, z);
    map.closePath();
    map.lineWidth = 4;
    map.strokeStyle = '#492425';
    map.stroke();
    map.lineWidth = 2.5;
    map.setLineDash([6, 4]);
    map.strokeStyle = '#ffae92';
    map.stroke();
    map.rect(center.x - MINIMAP_RADIUS, center.z - MINIMAP_RADIUS, span, span);
    map.fillStyle = '#c84d4266';
    map.fill('evenodd');
    map.restore();
    return metres;
  };
}

export function streetMinimap(traversal: Traversal, t: Translate) {
  const terrain = h('canvas', { width: 240, height: 240 });
  const raster = streetRaster(traversal);
  const overlay = shape('svg', { viewBox: '-72 -72 144 144', 'aria-hidden': 'true' });
  const player = shape('path', { class: 'minimap-self', d: 'M0 -9L6 6 0 3 -6 6Z' });
  const circuit = shape('g', { class: 'minimap-circuit', stroke: '#c4f7e6', 'stroke-width': '1.8', fill: 'none' });
  let shown: Point[] | undefined;
  const trail = shape('polyline', {
    class: 'minimap-route', fill: 'none', stroke: '#ffdd88', 'stroke-width': '3',
    'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  });
  const border = shape('polyline', {
    fill: 'none', stroke: '#382d1f', 'stroke-width': '5',
    'stroke-linecap': 'round', 'stroke-linejoin': 'round',
  });
  const pinStyle = { fill: '#ffcf73', stroke: '#32281b', 'stroke-width': '2.4' };
  const point = shape('circle', { class: 'minimap-target', r: '6.5', ...pinStyle });
  const parcel = shape('path', {
    class: 'minimap-parcel',
    d: 'M-8 -7H8V7H-8Z M0 -7V0 M-8 0H8',
    'stroke-linejoin': 'round',
    ...pinStyle,
  });
  const thermal = shape('circle', {
    fill: '#75f3d731',
    stroke: '#76f5d4',
    'stroke-width': '1.4',
    'stroke-dasharray': '4 2',
  });
  const updraft = shape('path', {
    class: 'minimap-updraft',
    d: 'M-8 -3L0 -9 8 -3V2L0 -4 -8 2Z M-8 5L0 -1 8 5V10L0 4 -8 10Z',
    fill: '#92ffe5',
    stroke: '#102d29',
    'stroke-width': '1.8',
    'stroke-linejoin': 'round',
  });
  const peers = shape('g', { stroke: '#0c2526', 'stroke-width': '2', 'stroke-linejoin': 'round' });
  const pins = new Map<number, SVGPathElement>();
  overlay.append(thermal, circuit, border, trail, updraft, point, parcel, peers, player);
  const arrow = shape('path', { fill: 'none', stroke: 'currentColor', 'stroke-width': '2.2',
    'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
  const sign = shape('svg', { viewBox: '0 0 18 18', width: '18', height: '18', 'aria-hidden': 'true' });
  sign.append(arrow);
  const instruction = h('span');
  const bend = h('span', { class: 'minimap-bend', hidden: true }, sign, instruction);
  const edge = h('span', { class: 'minimap-edge', hidden: true });
  const element = h(
    'div',
    { class: 'street-minimap', role: 'img', 'aria-label': 'North-up street map' },
    h('div', { class: 'minimap-disc' }, terrain, overlay, h('span', { class: 'minimap-north' }, 'N')),
    edge, bend,
  );
  let lastX = Infinity,
    lastZ = Infinity,
    lastYaw = NaN;
  function draw(
    center: Point, yaw: number, target?: Point, rising?: Point & { r: number },
    others?: Roster, route?: Directions, delivery = false, loop?: Point[], onFoot = false,
  ) {
    if (shown !== loop) {
      shown = loop;
      circuit.replaceChildren();
      if (loop) {
        circuit.append(shape('polygon', { points: loop.map(p => p.x + ',' + p.z).join(' ') }));
        for (const p of loop) circuit.append(shape('circle', {
          cx: String(p.x), cy: String(p.z), r: '3.2', fill: '#163a33',
        }));
      }
    }
    if (loop) circuit.setAttribute('transform', 'translate(' + -center.x + ' ' + -center.z + ')');
    if (Math.hypot(center.x - lastX, center.z - lastZ) > 0.25) {
      const metres = raster(terrain, center);
      const text = metres === undefined ? '' : metres === 0 ? 'At map edge' : 'Map edge · ' + metres + ' m';
      if (edge.textContent !== text) {
        edge.hidden = !text;
        edge.textContent = text;
      }
      lastX = center.x;
      lastZ = center.z;
    }
    if (lastYaw !== yaw) {
      player.setAttribute('transform', 'rotate(' + (-yaw * 180) / Math.PI + ')');
      lastYaw = yaw;
    }
    const hint = rising && marker(center, rising);
    updraft.style.display = hint && hint.distance < 340 ? '' : 'none';
    thermal.style.display = hint && hint.distance < 60 + (rising?.r ?? 0) ? '' : 'none';
    if (hint && rising) {
      thermal.setAttribute('r', String(rising.r));
      thermal.setAttribute('transform', 'translate(' + (rising.x - center.x) + ' ' + (rising.z - center.z) + ')');
      updraft.setAttribute('transform', 'translate(' + hint.x + ' ' + hint.z + ')');
    }
    const turn = route && onFoot ? nextBend(center, route) : undefined;
    const cue = turn ? t(turn.direction) + '\n' + turn.metres + ' m' : '';
    if (instruction.textContent !== cue) {
      bend.hidden = !turn;
      instruction.textContent = cue;
      if (turn) {
        arrow.setAttribute('d', turn.direction === 'Turn back'
          ? 'M3 16V8a5 5 0 0 1 10 0v7m-4-4 4 4 4-4'
          : 'M4 16v-6a4 4 0 0 1 4-4h8m-4-4 4 4-4 4');
        sign.style.transform = turn.direction === 'Left' ? 'scaleX(-1)' : '';
      }
    }
    const title = 'North-up street map' + (edge.textContent ? '. ' + edge.textContent : '') + (cue ? '. ' + cue.replace('\n', ' · ') : '');
    const line = route ? walkingLine(center, route) : '';
    if (trail.getAttribute('points') !== line) {
      trail.setAttribute('points', line);
      border.setAttribute('points', line);
    }
    point.style.display = target && !delivery ? '' : 'none';
    parcel.style.display = target && delivery ? '' : 'none';
    if (target) {
      const { x, z } = marker(center, target);
      (delivery ? parcel : point).setAttribute('transform', 'translate(' + x + ' ' + z + ')');
    }
    for (const [id, pin] of pins) {
      if (!others?.has(id)) {
        pins.delete(id);
        pin.remove();
      }
    }
    if (!others?.size) {
      if (element.classList.contains('has-players')) element.classList.remove('has-players');
      if (element.getAttribute('aria-label') !== title) element.setAttribute('aria-label', title);
      return;
    }
    element.classList.add('has-players');
    const occupied: ScreenPoint[] = [];
    if (target) {
      const t = marker(center, target);
      occupied.push({ x: t.x, y: t.z });
    }
    const names = [title];
    for (const [id, pose] of others) {
      let pin = pins.get(id);
      if (!pin) {
        pin = shape('path', { class: 'minimap-player', fill: playerColor(id), 'data-player': String(id) });
        pins.set(id, pin);
        peers.append(pin);
      }
      const pos = streetPin(center, pose, MINIMAP_RADIUS, occupied);
      occupied.push(pos);
      const { x, y, angle, distance, outside } = pos;
      const kind = outside ? 'arrow' : 'dot';
      if (pin.dataset.kind !== kind) {
        pin.dataset.kind = kind;
        pin.setAttribute('d', outside ? 'M8 0L-6 7 -3 0 -6 -7Z' : 'M5 0A5 5 0 1 1-5 0A5 5 0 1 1 5 0Z');
      }
      pin.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(angle * 180) / Math.PI})`);
      const compass = ['east', 'southeast', 'south', 'southwest', 'west', 'northwest', 'north', 'northeast'];
      names.push(`P${id}, ${Math.round(distance)} m ${compass[(Math.round((angle * 4) / Math.PI) + 8) % 8]}`);
    }
    const label = names.join('. ');
    if (element.getAttribute('aria-label') !== label) element.setAttribute('aria-label', label);
  }
  return { element, draw };
}
