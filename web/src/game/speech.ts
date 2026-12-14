import { Vector3, type Camera, type Object3D, type Sprite } from 'three';
import type { WalkGrid } from '../../../shared/game.ts';
import type { ChatLine, Roster } from '../../../shared/presence.ts';
import { h } from '../ui/dom.ts';
import { playerColor } from './roamConnection.ts';

type Speaker = { root: Object3D; tag?: Sprite };
type Bubble = { element: HTMLDivElement; expires: number };
type Box = { x: number; y: number; width: number; height: number };

// Sample the building mask, ignoring low furniture between the two heads.
export function speechVisible(nav: WalkGrid, from: Vector3, to: Vector3) {
  const steps = Math.ceil(Math.hypot(to.x - from.x, to.z - from.z) / 0.2);
  const p = { x: from.x, z: from.z };
  for (let i = 1; i < steps; i++) {
    p.x = from.x + ((to.x - from.x) * i) / steps;
    p.z = from.z + ((to.z - from.z) * i) / steps;
    if (!nav.groundOpen(nav.index(p)) || !nav.wallClear(p)) return false;
  }
  return true;
}

export function speechBubbles() {
  const layer = h('div', { class: 'roam-speech', 'aria-hidden': 'true' });
  const recent = new Map<number, Bubble>();
  const point = new Vector3();
  function remove(id: number) {
    recent.get(id)?.element.remove();
    recent.delete(id);
  }
  return {
    layer,
    remove,
    clear() {
      layer.replaceChildren();
      recent.clear();
    },
    receive({ sender, text }: ChatLine, own: boolean) {
      remove(sender);
      const element = h(
        'div',
        { 'data-speaker': String(sender) },
        h('span', {}, h('b', {}, own ? 'You' : 'P' + sender), h('bdi', { dir: 'auto' }, text)),
      );
      element.style.setProperty('--speaker', own ? 'var(--mint)' : playerColor(sender));
      layer.append(element);
      recent.set(sender, { element, expires: performance.now() + 7000 });
    },
    prune(id: number, others: Roster) {
      for (const key of recent.keys()) if (key !== id && !others.has(key)) remove(key);
    },
    draw(cam: Camera, nav: WalkGrid, labels: boolean, id: number, local: Speaker, actors: Map<number, Speaker>) {
      if (!recent.size) return;
      const now = performance.now();
      const width = layer.clientWidth,
        height = layer.clientHeight;
      const taken: Box[] = [];
      for (const [key, { element, expires }] of recent) {
        if (now >= expires) {
          remove(key);
          continue;
        }
        const speaker = key === id ? local : actors.get(key);
        if (!labels || !speaker?.root.visible || !speaker.root.children.length || speaker.tag?.visible === false) {
          element.style.visibility = 'hidden';
          continue;
        }
        const { root, tag } = speaker;
        point.copy(tag?.position ?? root.position);
        point.y += tag ? tag.scale.y / 2 : 1.96;
        if (tag && !speechVisible(nav, cam.position, point)) {
          element.style.visibility = 'hidden';
          continue;
        }
        point.project(cam);
        if (Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) > 1) {
          element.style.visibility = 'hidden';
          continue;
        }
        const anchor = ((1 + point.x) * width) / 2;
        const w = element.offsetWidth,
          h = element.offsetHeight;
        const x = Math.min(width - w - 8, Math.max(8, anchor - w / 2));
        let y = ((1 - point.y) * height) / 2 - 10 - h;
        // Stack overlapping speakers. Keep the pointer horizontally aligned with its owner.
        for (const box of taken) {
          if (box.x < x + w + 5 && box.x + box.width + 5 > x && box.y < y + h + 10 && box.y + box.height + 10 > y)
            y = box.y - 10 - h;
        }
        if (y < 4) {
          element.style.visibility = 'hidden';
          continue;
        }
        taken.push({ x, y, width: w, height: h });
        taken.sort((a, b) => b.y - a.y);
        element.style.visibility = 'visible';
        element.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
        element.style.setProperty('--pointer', Math.max(14, Math.min(w - 14, anchor - x)) + 'px');
        element.style.opacity = String(Math.min(1, (expires - now) / 450));
      }
    },
  };
}
