import { balconyY, launch } from '../../../shared/bibliotheek.ts';
import { deck, terraceView } from '../../../shared/kunsten.ts';
import { canalAngle, quay, quayHeight } from '../../../shared/vaartkom.ts';
import { STREET_EYE_HEIGHT, type Explorer, type StreetLightMode } from '../../../shared/game.ts';
import { h } from '../ui/dom.ts';
import type { Translate } from './navigationLanguage.ts';

const harbour = quay(5, 13.43);
export const sunsetViews = [
  { name: 'Universiteitsbibliotheek', ...launch, y: balconyY, yaw: 1.26, pitch: -0.113 },
  { name: 'M Leuven', ...terraceView, y: deck.floor, pitch: 0.035 },
  { name: 'Vaartkom', ...harbour, y: quayHeight(harbour.x, harbour.z)!, yaw: -Math.PI / 2 - canalAngle, pitch: -0.045 },
];

// Only the camera visits these places. Keep the walker, route, saved
// position and street lighting untouched, even if a player quits midway.
export function sunsetOuting(
  t: Translate,
  street: HTMLSelectElement,
  frame: () => void,
  capture: () => void,
  close: () => void,
  sensitivity: { horizontal: number; vertical: number },
) {
  let view: (Explorer & { name: string; y: number }) | undefined;
  let light: StreetLightMode = 'dusk';
  let index = 0;
  const label = 'Sunset views';
  const start = h('button', { class: 'roam-bus' }, label);
  const title = h('strong', { 'aria-live': 'polite' });
  const change = h('button');
  const next = h('button');
  const end = h('button');
  const take = h('button', { class: 'roam-action', onclick: capture });
  const hint = h('small');
  const panel = h('dialog', { class: 'sunset-view' },
    h('header', {}, h('div', {}, title, hint), end),
    h('footer', {}, change, take, next));

  function show(i: number) {
    index = i;
    const point = sunsetViews[i];
    view = { ...point, y: point.y + STREET_EYE_HEIGHT, riding: false, velocity: 0 };
    title.textContent = point.name + ' · ' + (index + 1) + ' / ' + sunsetViews.length;
  }
  function apply(mode: StreetLightMode) {
    light = mode;
    change.textContent = t(light !== 'dusk' ? 'Sunset' : street.value === 'dusk' ? 'Summer sun' : 'Original lighting');
  }
  start.onclick = () => {
    frame();
    show(0);
    apply('dusk');
    hint.textContent = t('Drag to look around');
    panel.setAttribute('aria-label', t(label));
    end.textContent = t('End outing');
    take.textContent = t('Take postcard (P)');
    next.textContent = t('Next view');
    panel.showModal();
  };
  change.onclick = () => apply(light !== 'dusk' ? 'dusk' : street.value === 'dusk' ? 'day' : street.value as StreetLightMode);
  next.onclick = () => show((index + 1) % sunsetViews.length);
  end.onclick = () => panel.close();
  panel.onclose = () => {
    view = undefined;
    close();
  };
  function pan(dx: number, dy: number) {
    if (!view) return;
    view.yaw -= dx * sensitivity.horizontal;
    view.pitch = Math.max(-1.29, Math.min(1.34, view.pitch - dy * sensitivity.vertical));
  }
  let drag: { id: number; x: number; y: number } | undefined;
  panel.onpointerdown = (event) => {
    if (event.target !== panel || drag) return;
    panel.setPointerCapture(event.pointerId);
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
  };
  panel.onpointermove = (event) => {
    if (drag?.id !== event.pointerId) return;
    pan(event.clientX - drag.x, event.clientY - drag.y);
    drag.x = event.clientX;
    drag.y = event.clientY;
  };
  panel.onlostpointercapture = panel.onpointerup = panel.onpointercancel = (event) => {
    if (drag?.id === event.pointerId) drag = undefined;
  };
  return {
    start,
    panel,
    get view() { return panel.open ? view : undefined; },
    get light() { return panel.open ? light : undefined; },
    key(event: KeyboardEvent) {
      if (event.code === 'ArrowLeft') pan(-10, 0);
      if (event.code === 'ArrowRight') pan(10, 0);
      if (event.code === 'ArrowUp') pan(0, -10);
      if (event.code === 'ArrowDown') pan(0, 10);
      if (event.repeat) return;
      if (event.code === 'KeyP') take.click();
      if (event.code === 'KeyL') change.click();
    },
  };
}
