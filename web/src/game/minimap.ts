import { inBasin } from '../../../shared/vaartkom.ts';
import type { Point } from '../../../shared/game.ts';
import { h } from '../ui/dom.ts';
import type { Traversal } from './traversal.ts';

export const MINIMAP_RADIUS = 60;
export function marker(center: Point, place: Point) {
  const x = place.x - center.x,
    z = place.z - center.z;
  const distance = Math.hypot(x, z),
    scale = Math.min(1, 55 / distance);
  return { x: x * scale, z: z * scale, distance };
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
          const color = inBasin(x, z)
            ? colors.canal
            : colors[nav.groundOpen(nav.index({ x, z })) ? traversal.footing(x, z) : 'block'];
          const offset = (j * size + i) * 4;
          pixels.data.set(color, offset);
          pixels.data[offset + 3] = 255;
        }
      ctx.putImageData(pixels, 0, 0);
    }
    canvas
      .getContext('2d')!
      .drawImage(
        tile,
        center.x - left - MINIMAP_RADIUS,
        center.z - top - MINIMAP_RADIUS,
        MINIMAP_RADIUS * 2,
        MINIMAP_RADIUS * 2,
        0,
        0,
        canvas.width,
        canvas.height,
      );
  };
}

export function streetMinimap(traversal: Traversal) {
  const terrain = h('canvas', { width: 240, height: 240 });
  const raster = streetRaster(traversal);
  const overlay = shape('svg', { viewBox: '-72 -72 144 144', 'aria-hidden': 'true' });
  const player = shape('path', { class: 'minimap-self', d: 'M0 -9L6 6 0 3 -6 6Z' });
  const point = shape('circle', { r: '4.5', fill: '#ffcf73', stroke: '#32281b', 'stroke-width': '1.8' });
  const thermal = shape('circle', {
    fill: '#75f3d731',
    stroke: '#76f5d4',
    'stroke-width': '1.4',
    'stroke-dasharray': '4 2',
  });
  const updraft = shape('path', {
    d: 'M-5 0L0 -5 5 0 M-5 5L0 0 5 5',
    fill: 'none',
    stroke: '#92ffe5',
    'stroke-width': '2.2',
  });
  overlay.append(thermal, updraft, point, player);
  const element = h(
    'div',
    { class: 'street-minimap', role: 'img', 'aria-label': 'North-up street map' },
    h('div', { class: 'minimap-disc' }, terrain, overlay, h('span', { class: 'minimap-north' }, 'N')),
  );
  let lastX = Infinity,
    lastZ = Infinity,
    lastYaw = NaN;
  function draw(center: Point, yaw: number, target?: Point, rising?: Point & { r: number }) {
    if (Math.hypot(center.x - lastX, center.z - lastZ) > 0.25) {
      raster(terrain, center);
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
    point.style.display = target ? '' : 'none';
    if (target) {
      const { x, z } = marker(center, target);
      point.setAttribute('transform', 'translate(' + x + ' ' + z + ')');
    }
  }
  return { element, draw };
}
