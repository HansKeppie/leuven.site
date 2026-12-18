import { lunchRoom, lunchPlan } from '../../../shared/lukemieke.ts';
import { h } from '../ui/dom.ts';
import type { CloseUp } from '../engine/closeUp.ts';
import type { Translate } from './navigationLanguage.ts';
import { buffet, cards, besideBuffet, LunchOrder, type Dish } from './lunchOrder.ts';
import './lunchGame.css';

// Small botanical studies for the order. The choices use the
// actual bowls, seen from above in the current light.
function vegetable(dish: Dish) {
  const c = h('canvas', { width: 104, height: 90, 'aria-hidden': true });
  const ctx = c.getContext('2d')!;
  const leaf = (x: number, y: number, w: number, r: number, angle: number, colour: string) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y, w, r, angle, 0, Math.PI * 2);
    ctx.fill();
  };
  if (dish === 'Beetroot') {
    leaf(39, 20, 19, 8, 0.75, '#488665');
    leaf(65, 18, 18, 8, -0.72, '#3e7954');
    leaf(52, 69, 4, 17, -0.28, '#9b2659');
    leaf(51, 48, 29, 25, 0, '#912043');
    leaf(42, 44, 17, 14, -0.34, '#c73c60');
    leaf(38, 39, 7, 3, -0.6, '#f1a197');
  } else if (dish === 'Roast squash') {
    leaf(56, 21, 6, 15, 0.41, '#43634a');
    for (let i = -2; i <= 2; i++)
      leaf(52 + i * 12, 50, 12, 28 - Math.abs(i) * 2, -i * 0.17, ['#da5923', '#ff992d', '#ea7421'][2 - Math.abs(i)]);
  } else if (dish === 'Cucumber') {
    leaf(51, 42, 45, 17, -0.61, '#286743');
    leaf(49, 39, 39, 10, -0.61, '#5b9435');
    leaf(66, 56, 22, 22, 0, '#376b2b');
    leaf(66, 56, 18, 18, 0, '#d7e480');
    for (let i = 0; i < 6; i++)
      leaf(
        66 + 9 * Math.cos((i * Math.PI) / 3),
        56 + 9 * Math.sin((i * Math.PI) / 3),
        4,
        2,
        (i * Math.PI) / 3,
        '#faf4ce',
      );
  } else {
    leaf(52, 43, 21, 36, 0.12, '#dc8614');
    for (let i = 0; i < 6; i++)
      for (let j = -1; j < 2; j++) leaf(54 + j * 12 - i, 16 + i * 10, 5.6, 4.6, 0.1, j === 0 ? '#ffe272' : '#ffc645');
    leaf(35, 59, 31, 9, 0.92, '#6a953e');
    leaf(68, 59, 28, 8, -0.96, '#41754a');
  }
  return c;
}

export function lunchGame(t: Translate, pause: () => void, focus: () => void) {
  const order = new LunchOrder();
  let height: number | undefined,
    pending = false,
    first = 0;
  const start = h('button', { hidden: true, onclick: open });
  const close = h('button', { onclick: () => panel.close() });
  const headline = h('h2', { id: 'lunch-title' });
  const help = h('p', { 'aria-live': 'polite' });
  const menu = h('div', { class: 'lunch-menu' });
  const ticket = h('div', { class: 'lunch-ticket' });
  const dishes = h('div', { class: 'lunch-bowls' });
  const again = h('button', {
    onclick: () => {
      first = (first + 2) % cards.length;
      choose();
    },
  });
  const serving = h('canvas', { width: 1024, height: 256 });
  const photos = buffet.map(() => h('canvas', { width: 256, height: 256, 'aria-hidden': true }));
  const panel = h(
    'dialog',
    {
      class: 'window-puzzle lunch-game',
      'aria-labelledby': headline.id,
      onclose: () => {
        if (panel.open) return;
        clear();
        focus();
      },
    },
    h('header', {}, h('span', {}, 'Lukemieke'), close),
    headline,
    menu,
    ticket,
    dishes,
    help,
    again,
  );
  function clear() {
    order.reset();
    pending = false;
  }
  function key(e: KeyboardEvent) {
    if (e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    // The top row on a Belgian AZERTY keyboard sends symbols without Shift.
    const i = Number(e.code.replace(/^(Digit|Numpad)/, '') || e.key) - 1;
    if (!Number.isInteger(i) || i < 0) return;
    const target = order.card ? dishes : menu;
    target.querySelectorAll('button')[i]?.click();
  }
  function cardFace(card: readonly Dish[]) {
    return card.map((dish) =>
      h(
        'span',
        { class: order.plate.has(dish) ? 'served' : '' },
        vegetable(dish),
        (order.plate.has(dish) ? '✓ ' : '') + t(dish),
      ),
    );
  }
  function choose() {
    order.reset();
    headline.textContent = t('Choose a lunch card');
    menu.hidden = false;
    ticket.hidden = dishes.hidden = again.hidden = true;
    help.textContent = t('Pick a card, then find its three dishes at the buffet.');
    menu.replaceChildren(
      ...[0, 1].map((i) => {
        const index = (first + i) % cards.length;
        return h(
          'button',
          {
            onclick: () => {
              order.choose(index);
              match();
            },
          },
          h('kbd', {}, String(i + 1)),
          ...cardFace(cards[index]),
        );
      }),
    );
    menu.querySelector('button')?.focus();
  }
  function open() {
    if (height === undefined || panel.open) return;
    pause();
    pending = true;
    close.textContent = t('Close');
    panel.showModal();
    choose();
  }
  function match() {
    if (!order.card) return;
    menu.hidden = true;
    ticket.hidden = dishes.hidden = false;
    headline.textContent = t('Fill your plate');
    help.textContent = t('Choose three bowls in any order.');
    ticket.replaceChildren(...cardFace(order.card));
    dishes.replaceChildren(
      ...buffet.map((dish, i) => {
        const button = h(
          'button',
          { 'aria-label': t(dish) },
          photos[i],
          h('span', {}, h('kbd', {}, String(i + 1)), t(dish)),
        );
        button.onclick = () => {
          const result = order.take(dish);
          if (!result || !order.card) return;
          if (result === 'wrong') {
            help.textContent = t('That dish is for another order. Check your card.');
            return;
          }
          button.disabled = true;
          ticket.replaceChildren(...cardFace(order.card));
          if (result === 'served') {
            headline.textContent = t('Lunch is ready!');
            help.textContent = t('All three dishes match your card.');
            for (const b of dishes.querySelectorAll('button')) b.disabled = true;
            again.textContent = t('Choose another card');
            again.hidden = false;
            again.focus();
            return;
          }
          help.textContent = order.plate.size + ' / 3  ·  ' + t(dish);
          dishes.querySelector<HTMLButtonElement>('button:enabled')?.focus();
        };
        return button;
      }),
    );
    dishes.querySelector('button')?.focus();
  }
  return {
    panel,
    key,
    start,
    clear,
    update(p?: { d: number; height: number }) {
      height = p && besideBuffet(p.d) ? p.height : undefined;
      const hidden = height === undefined;
      if (start.hidden !== hidden) start.hidden = hidden;
      if (!hidden) {
        const label = t('Choose lunch') + ' (F)';
        if (start.textContent !== label) start.textContent = label;
      } else if (panel.open) panel.close();
    },
    frame(): CloseUp | undefined {
      if (!pending || height === undefined || !panel.open) return;
      const d = (lunchPlan.dishes[0] + lunchPlan.dishes[3]) / 2;
      return {
        ...lunchRoom.at(1.528, d, -Math.PI / 2),
        y: height + 1.91,
        pitch: -1.045,
        halfHeight: 0.365,
        far: 2.6,
        target: serving,
        complete(ok) {
          pending = false;
          photos.forEach((photo, i) => {
            photo.hidden = !ok;
            if (ok) photo.getContext('2d')?.drawImage(serving, i * 256, 0, 256, 256, 0, 0, 256, 256);
          });
        },
      };
    },
  };
}
