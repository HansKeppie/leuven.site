import { h } from '../ui/dom.ts';
import type { Translate } from './navigationLanguage.ts';

const flavours = ['Dark ganache', 'Hazelnut', 'Salted caramel', 'Raspberry'] as const;
const capacity = 3;

// Packing is local to the counter. Only the usual shop interaction awards
// a stamp, whether or not a player chooses to make a box.
export function chocolateBox() {
  const pieces: number[] = [];
  let packed = false;
  return {
    get pieces(): readonly number[] { return pieces; },
    get full() { return pieces.length === capacity; },
    get packed() { return packed; },
    pick(index: number) {
      if (!packed && pieces.length < capacity && flavours[index]) pieces.push(index);
    },
    remove(slot: number) {
      if (!packed && Number.isInteger(slot) && slot >= 0 && slot < pieces.length) pieces.splice(slot, 1);
    },
    pack() {
      if (pieces.length === capacity) packed = true;
    },
    clear() {
      pieces.length = 0;
      packed = false;
    },
  };
}

export function chocolateCounter(t: Translate, stop: () => void, focus: () => void) {
  const box = chocolateBox();
  const start = h('button', { hidden: true, class: 'roam-action' }, 'Pack chocolates (F)');
  const heading = h('h2');
  const back = h('button');
  const done = h('button', { class: 'roam-action' });
  const status = h('p', { role: 'status' });
  const piece = (index: number) => h('i', { 'aria-hidden': 'true', class: 'praline praline-' + index });
  const choices = flavours.map((name, i) => h('button', { onclick: () => pick(i) },
    h('kbd', { 'aria-hidden': 'true' }, i + 1), piece(i), h('span', {}, name)));
  const options = h('div', { class: 'praline-options' }, choices);
  const slots = Array.from({ length: capacity }, (_, i) =>
    h('button', { onclick: () => remove(i) }));
  const tray = h('div', { class: 'praline-box' }, slots);
  const panel = h('dialog', { class: 'chocolates', 'aria-labelledby': 'praline-title' },
    h('header', {}, h('small', {}, 'Bittersweet · Leuven'), back),
    heading, options, tray, h('footer', {}, status, done));
  heading.id = 'praline-title';
  function draw() {
    panel.classList.toggle('packed', box.packed);
    heading.textContent = t(box.packed ? 'Your box is ready' : 'Choose three pralines');
    options.hidden = box.packed;
    choices.forEach((button, i) => {
      button.disabled = box.full;
      button.querySelector('span')!.textContent = t(flavours[i]);
    });
    slots.forEach((slot, i) => {
      const index = box.pieces[i];
      slot.disabled = index === undefined || box.packed;
      slot.replaceChildren();
      if (index === undefined) {
        slot.setAttribute('aria-label', t('Empty slot') + ' ' + (i + 1));
      } else {
        const name = t(flavours[index]);
        slot.setAttribute('aria-label', (box.packed ? '' : t('Remove') + ' ') + name + ' · ' + (i + 1));
        slot.append(piece(index));
      }
    });
    status.textContent = box.packed
      ? box.pieces.map(i => t(flavours[i])).join(' · ')
      : box.pieces.length + ' / ' + capacity + ' · ' + t('Select a piece in the box to remove it.');
    done.disabled = !box.full;
    done.textContent = t(box.packed ? 'Pack another' : 'Pack box');
    back.textContent = t('Back to shop');
  }
  function pick(index: number) {
    if (box.full) return;
    box.pick(index);
    draw();
    if (box.full) done.focus();
  }
  function remove(i: number) {
    if (box.packed || i < 0) return;
    const index = box.pieces[i];
    box.remove(i);
    draw();
    choices[index].focus();
  }
  done.onclick = () => {
    if (box.packed) box.clear();
    else box.pack();
    draw();
    (box.packed ? back : choices[0]).focus();
  };
  start.onclick = () => {
    stop();
    draw();
    panel.showModal();
    (box.packed ? back : choices[0]).focus();
  };
  back.onclick = () => panel.close();
  panel.onclose = focus;
  return {
    start,
    panel,
    key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || box.packed) return;
      const key = e.code.match(/^(?:Digit|Numpad)([1-4])$/);
      if (e.code !== 'Backspace' && !key) return;
      e.preventDefault();
      if (e.repeat) return;
      if (key) pick(Number(key[1]) - 1);
      else remove(box.pieces.length - 1);
    },
  };
}
