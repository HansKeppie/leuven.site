import type { Object3D } from 'three';
import { bagelBar, noshPlan } from '../../../shared/nosh.ts';
import { h } from '../ui/dom.ts';
import type { CloseUp } from '../engine/closeUp.ts';
import type { Translate } from './navigationLanguage.ts';
import { BagelOrder, ingredients, stationAt } from './bagelOrder.ts';
import './bagelCounter.css';

export function bagelCounter(t: Translate, scene: Object3D, pause: () => void, focus: () => void) {
  let order = new BagelOrder();
  let station: ReturnType<typeof stationAt>;
  let floor: number | undefined;
  let pending = false;
  const start = h('button', { hidden: true, onclick: open });
  const exit = h('button', { onclick: () => panel.close() });
  const title = h('h2', { id: 'bagel-title' });
  const slip = h('div', { class: 'bagel-slip' });
  const photo = h('canvas', { width: 900, height: 414, role: 'img' });
  const controls = h('div', { class: 'bagel-choices' });
  const hint = h('p', { role: 'status' });
  const number = h('span', {});
  const panel = h(
    'dialog',
    {
      class: 'window-puzzle bagel-counter',
      'aria-labelledby': title.id,
      onclose: () => {
        if (!panel.open) {
          pending = false;
          focus();
        }
      },
    },
    h('header', {}, number, exit),
    title,
    slip,
    photo,
    hint,
    controls,
  );

  function open() {
    if (start.hidden || panel.open) return;
    pause();
    panel.showModal();
    show();
  }
  function show() {
    const atBoard = station === 'counter' && order.stage !== 'booth';
    const target = order.request;
    number.textContent = 'Nosh  /  ' + String(order.ticket + 1).padStart(2, '0');
    exit.textContent = t('Close');
    slip.replaceChildren(
      ...target.map((n, i) =>
        h(
          'span',
          { class: atBoard && i === order.row ? 'current' : '' },
          (order.stack[i] === n ? '✓ ' : '') + t(ingredients[i][n]),
        ),
      ),
    );
    photo.hidden = !atBoard;
    pending = atBoard;
    controls.replaceChildren();
    function option(label: string, action: () => void) {
      const key = String(controls.children.length + 1);
      controls.append(h('button', { 'aria-label': t(label), onclick: action }, h('kbd', {}, key), t(label)));
    }
    const { stage, row } = order;
    if (!atBoard) {
      const waiting = stage === 'booth';
      title.textContent = t(waiting ? 'An order at the glass booth' : 'Your bagel ticket');
      if (waiting && station !== 'booth') {
        hint.textContent = t('Collect this ticket at the glass booth halfway to the door.');
        option('Find the booth', () => panel.close());
      } else {
        hint.textContent = t(
          'Walk past the booth to the Fresh Bagels sign at the back. Press F or tap Build a bagel.',
        );
        option(waiting ? 'Take ticket' : 'Back to the aisle', () => {
          order.take();
          panel.close();
        });
      }
    } else if (stage === 'wrap' || stage === 'served') {
      const done = stage === 'served';
      title.textContent = t(done ? 'Packed for pickup' : 'Ready to wrap');
      hint.textContent = t(done ? 'A new ticket has arrived from the booth.' : 'Both fillings match the new order.');
      option(done ? 'Next order' : 'Wrap the bagel', () => {
        if (done) order.next();
        else order.wrap();
        show();
      });
    } else if (row !== -1) {
      title.textContent = t(
        stage === 'change'
          ? 'One change, please'
          : stage === 'bread'
            ? 'Pick a bagel'
            : stage === 'spread'
              ? 'Choose a spread'
              : 'Add a topping',
      );
      let message = t('Match the highlighted item on the ticket.');
      if (stage === 'change')
        message =
          t('Could I have something else instead?') +
          ' ' +
          t(ingredients[row][1 - target[row]]) +
          ' → ' +
          t(ingredients[row][target[row]]);
      if (order.wrong) message = t('Try again. The ticket asks for') + ' ' + t(ingredients[row][target[row]]) + '.';
      hint.textContent = message;
      ingredients[row].forEach((label, i) =>
        option(label, () => {
          order.pick(i);
          show();
        }),
      );
    }
    const desc = order.stack.flatMap((v, i) => (v < 0 ? [] : [t(ingredients[i][v])])).join(' · ');
    photo.setAttribute(
      'aria-label',
      stage === 'served' ? t('Packed for pickup') : desc || t('Sesame') + ' · ' + t('Poppy seed'),
    );
    controls.querySelector('button')?.focus({ preventScroll: true });
  }
  return {
    panel,
    start,
    key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      const key = Number(e.code.replace(/^(Digit|Numpad)/, ''));
      if (key === 1 || key === 2) controls.querySelectorAll('button')[key - 1]?.click();
    },
    update(p?: { u: number; d: number; height: number }) {
      if (!p && floor === undefined) return;
      if (!p) order = new BagelOrder();
      floor = p?.height;
      station = p && stationAt(p);
      const hidden = !p || (station === undefined && order.stage === 'booth');
      if (start.hidden !== hidden) start.hidden = hidden;
      if (hidden) {
        if (panel.open) panel.close();
        return;
      }
      const text =
        t(
          order.stage === 'booth'
            ? station === 'booth'
              ? 'Take bagel order'
              : 'Find the booth'
            : station === 'counter'
              ? 'Build a bagel'
              : 'Your bagel ticket',
        ) + ' (F)';
      if (start.textContent !== text) start.textContent = text;
    },
    frame(): CloseUp | undefined {
      if (!pending || floor === undefined || !panel.open) return;
      const shelf = order.stage === 'bread';
      const depth = noshPlan.counter - (shelf ? 0.203 : 0.229);
      const centre = bagelBar.at(shelf ? -1.719 : 0.625, depth);
      const pitch = shelf ? 0.79 : 0.86;
      const packed = order.stage === 'served';
      const range = packed ? 0.542 : 0.478;
      const eye = bagelBar.point(bagelBar.local(centre).u, depth + range * Math.cos(pitch));
      // Borrow the single room material, revealing the ingredients for
      // this exposure only. There are no extra draws on a normal walk.
      const model = scene.getObjectByName('Nosh_Room')?.parent;
      if (!model) return;
      const meshes = order.pieces.map((name) => model.getObjectByName('Nosh_Bagel' + name + '_Room'));
      if (meshes.some((m) => !m)) return;
      for (const m of meshes) m!.visible = true;
      return {
        ...eye,
        y: floor + (shelf ? 1.158 : packed ? 1.157 : 1.133) + range * Math.sin(pitch),
        pitch: -pitch,
        halfHeight: shelf ? 0.198 : 0.234,
        far: 1.3,
        target: photo,
        complete(ok) {
          for (const m of meshes) m!.visible = false;
          pending = !ok;
        },
      };
    },
  };
}
