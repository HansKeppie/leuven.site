import { frontPoint, mediterranee } from '../../../shared/fittedFronts.ts';
import type { CloseUp } from '../engine/closeUp.ts';
import { h } from '../ui/dom.ts';
import type { Translate } from './navigationLanguage.ts';

export const fruitStand = { ...frontPoint(mediterranee, 0, 3.8), yaw: mediterranee.yaw };
// Tray centres in mediterranee.py. The fruit is unlabelled in the model.
// These are the names on the player's list, not the shop's inventory.
const trays = [
  ['Orange', -1, 0, 0, '🍊'],
  ['Lime', -1, 1, 0, '🍋‍🟩'],
  ['Garlic', -1, 1, 1, '🧄'],
  ['Lemon', 1, 0, 0, '🍋'],
  ['Tomato', 1, 1, 0, '🍅'],
  ['Green apple', 1, 0, 1, '🍏'],
] as const;

export function marketList(previous: readonly number[] = [], random = Math.random) {
  const order = trays.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  if (order.slice(0, 3).every((i) => previous.includes(i))) [order[2], order[3]] = [order[3], order[2]];
  const wanted = order.slice(0, 3);
  const picked = new Set<number>();
  const edits: number[] = [];
  const done = () => picked.size === wanted.length && wanted.every((i) => picked.has(i));
  function toggle(i: number) {
    if (!picked.delete(i)) picked.add(i);
  }
  return {
    wanted,
    picked,
    get done() {
      return done();
    },
    get extra() {
      return Array.from(picked).some((i) => !wanted.includes(i));
    },
    get canUndo() {
      return edits.length > 0 && !done();
    },
    pick(i: number) {
      if (!trays[i] || done()) return;
      edits.push(i);
      toggle(i);
    },
    undo() {
      if (this.canUndo) toggle(edits.pop()!);
    },
  };
}

export function marketBag(t: Translate, visit: () => void, focus: () => void) {
  let round = marketList();
  let pending = 0,
    failed = false;
  const title = h('h2', { id: 'bag-title' });
  const close = h('button', { onclick: () => panel.close() });
  const list = h('ul');
  const status = h('p', { role: 'status' });
  const photos = trays.map(() => h('canvas', { width: 300, height: 246, 'aria-hidden': 'true' }));
  const buttons = photos.map((photo, i) =>
    h('button', { onclick: () => pick(i) }, photo, h('kbd', { 'aria-hidden': 'true' }, i + 1)),
  );
  const choices = h('div', { class: 'fruit-crates' }, buttons);
  const back = h('button', { onclick: () => panel.close() });
  const action = h('button', { class: 'roam-action' });
  const panel = h(
    'dialog',
    { class: 'window-puzzle market-bag', 'aria-labelledby': title.id, onclose: focus },
    h('header', {}, h('span', {}, 'Méditerranée · 52'), close),
    title,
    list,
    choices,
    status,
    h('footer', {}, back, action),
  );

  function display() {
    const ready = pending === trays.length;
    title.textContent = t(round.done ? 'Bag packed!' : 'Fill your shopping bag');
    list.hidden = choices.hidden = !ready;
    list.replaceChildren(
      ...round.wanted.map((i) => {
        const [name, , , , icon] = trays[i];
        return h(
          'li',
          { class: round.picked.has(i) ? 'packed' : '' },
          h('span', { 'aria-hidden': 'true' }, round.picked.has(i) ? '✓' : icon),
          t(name),
        );
      }),
    );
    status.textContent = t(
      failed
        ? 'This browser couldn’t save the photo.'
        : !ready
          ? 'Loading the shopfront…'
          : round.done
            ? 'All three items are in the bag.'
            : round.extra
              ? 'Remove the extra items.'
              : 'Pick the three crates on your list.',
    );
    buttons.forEach((b, i) => {
      const selected = round.picked.has(i);
      b.disabled = round.done;
      b.setAttribute('aria-pressed', String(selected));
      b.setAttribute('aria-label', t(trays[i][0]));
      b.classList.toggle('extra', selected && !round.wanted.includes(i));
      b.querySelector('kbd')!.textContent = selected ? (round.wanted.includes(i) ? '✓' : '×') : String(i + 1);
    });
    action.textContent = t(failed ? 'Retry' : round.done ? 'New list' : 'Undo');
    action.disabled = !failed && !round.done && !round.canUndo;
    if (round.done || failed) action.focus();
  }
  function pick(i: number) {
    if (pending !== trays.length || round.done) return;
    round.pick(i);
    display();
  }
  function undo() {
    if (!round.canUndo) return;
    round.undo();
    display();
  }
  action.onclick = () => {
    if (failed) {
      failed = false;
      display();
    } else if (round.done) {
      round = marketList(round.wanted);
      display();
      buttons[0].focus();
    } else undo();
  };
  const start = h(
    'button',
    {
      class: 'roam-bus',
      onclick() {
        visit();
        round = marketList(round.wanted);
        pending = 0;
        failed = false;
        close.textContent = t('Close');
        back.textContent = t('Back to street');
        display();
        panel.showModal();
      },
    },
    'Fill your shopping bag',
  );

  return {
    panel,
    start,
    keyDown(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      const key = e.code.match(/^(?:Digit|Numpad)([1-6])$/);
      if (!key && e.code !== 'Backspace') return;
      e.preventDefault();
      if (key) pick(Number(key[1]) - 1);
      else undo();
    },
    frame(floor: number | undefined): CloseUp | undefined {
      if (!panel.open || failed || floor === undefined || pending === trays.length) return;
      const [, side, column, row] = trays[pending];
      const u = side * 1.236 + (column - 1) * 0.396;
      const d = 1.004 - row * 0.35 - 1.5 * 0.086;
      const y = 0.723 + row * 0.421 + 1.5 * 0.102;
      return {
        ...frontPoint(mediterranee, u, d + 0.83),
        y: floor + y + 1,
        yaw: mediterranee.yaw,
        pitch: -Math.atan2(1, 0.83),
        halfHeight: 0.137,
        target: photos[pending],
        complete(ok) {
          if (!panel.open) return;
          if (!ok) {
            failed = true;
            display();
          } else if (++pending === trays.length) {
            display();
            buttons[0].focus();
          }
        },
      };
    },
  };
}
