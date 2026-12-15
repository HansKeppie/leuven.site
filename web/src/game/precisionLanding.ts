import * as T from 'three';
import { ground } from '../../../shared/denDreef.ts';
import type { Point } from '../../../shared/game.ts';
import type { Translate } from './navigationLanguage.ts';
import { h } from '../ui/dom.ts';

export const distanceToCentre = (p: Point) => Math.hypot(p.x - ground.x, p.z - ground.z);

export function precisionLanding(scene: T.Scene) {
  const marker = new T.Group();
  marker.name = 'Den Dreef landing target';
  marker.position.set(ground.x, ground.y + 0.045, ground.z);
  marker.visible = false;
  scene.add(marker);
  const gold = new T.MeshBasicMaterial({ color: new T.Color(2.6, 1.21, 0.05) });
  const rim = new T.MeshBasicMaterial({ color: 0x152824 });
  const rings = [0.85, 3.5, 7].flatMap((outer, i) => {
    const inner = i === 0 ? 0 : outer - 0.58;
    return [rim, gold].map((paint, layer) => {
      const width = layer ? 0 : 0.14;
      const shape = new T.RingGeometry(Math.max(0, inner - width), outer + width, 64).rotateX(-Math.PI / 2);
      const ring = new T.Mesh(shape, paint);
      ring.position.y = layer * 0.015;
      marker.add(ring);
      return shape;
    });
  });
  return {
    get target() {
      return marker.visible ? ground : undefined;
    },
    set(active: boolean) {
      marker.visible = active;
    },
    dispose() {
      marker.removeFromParent();
      for (const shape of rings) shape.dispose();
      gold.dispose();
      rim.dispose();
    },
  };
}

export function landingResult(t: Translate, retry: () => void, leave: () => void) {
  const score = h('strong');
  const label = h('div');
  const again = h('button', { class: 'roam-action', onclick: () => panel.close('retry') });
  const done = h('button', { onclick: () => panel.close('done') });
  const panel = h('dialog', { class: 'landing-result' }, label, score, h('div', {}, again, done));
  panel.onclose = () => (panel.returnValue === 'retry' ? retry() : leave());
  function show(p: Point) {
    panel.returnValue = '';
    label.textContent = t('Precision landing') + ' · Den Dreef';
    panel.setAttribute('aria-label', label.textContent);
    score.textContent = distanceToCentre(p).toFixed(1) + ' m ' + t('from the centre');
    again.textContent = t('Try landing again');
    done.textContent = t('Keep exploring');
    if (document.pointerLockElement) document.exitPointerLock();
    panel.showModal();
  }
  return { panel, show };
}
