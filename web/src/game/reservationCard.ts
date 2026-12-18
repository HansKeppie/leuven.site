import type { CloseUp } from '../engine/closeUp.ts';
import { raffatLevel } from '../../../shared/raffat.ts';
import { h } from '../ui/dom.ts';
import type { Translate } from './navigationLanguage.ts';
import { Reservation } from './reservation.ts';
import './reservationCard.css';

export function reservationCard(t: Translate, pause: () => void, focus: () => void) {
  const game = new Reservation();
  let near: { u: number; d: number; height: number } | undefined;
  let fresh = false;
  let found = false;
  const start = h('button', { hidden: true, onclick: open });
  const title = h('h2', { id: 'reservation-title' });
  const photo = h('canvas', { width: 660, height: 372 });
  const message = h('p', { 'aria-live': 'polite' });
  const clue = h('p', { class: 'seat-clue' });
  const hint = h('button', { onclick: reveal });
  const more = h('button', {
    onclick: () => {
      game.book();
      fresh = false;
      show('photo');
    },
  });
  const leave = h('button', {
    onclick: () => {
      clear();
      panel.close();
    },
  });
  const resume = h('button', { class: 'roam-action', onclick: () => panel.close() });
  const panel = h(
    'dialog',
    {
      class: 'window-puzzle reservation-card',
      'aria-labelledby': title.id,
      onclose: () => {
        if (found) clear();
        focus();
      },
    },
    h('header', {}, h('span', {}, 'RAFFAT'), leave),
    title,
    photo,
    message,
    clue,
    h('footer', {}, hint, more, resume),
  );

  function clear() {
    fresh = found = false;
    game.clear();
  }

  function reveal() {
    if (!game.current) return;
    game.hint = true;
    clue.hidden = false;
    clue.textContent = t(game.current.hint);
    hint.hidden = true;
  }

  function open() {
    if (!near || start.hidden || panel.open) return;
    pause();
    if (!game.current) game.book();
    panel.showModal();
    show(game.check(near));
  }

  function show(result: ReturnType<Reservation['check']>) {
    found = result === 'found';
    const miss = result === 'miss';
    title.textContent = t(found ? 'This is your table!' : miss ? 'Another table' : 'View from your seat');
    message.textContent = t(
      found
        ? 'The view matches your reservation. Enjoy dinner!'
        : miss
          ? 'The view is different here. Try another table or ask for a clue.'
          : 'Match this photo to a table. Stand beside it and press F or tap Check this table.',
    );
    photo.setAttribute('aria-label', t('View from your seat'));
    photo.hidden = false;
    photo.style.visibility = fresh ? '' : 'hidden';
    leave.hidden = found;
    leave.textContent = t('Cancel reservation');
    hint.textContent = t('Another clue');
    clue.hidden = true;
    hint.hidden = found;
    if (!found && game.hint) reveal();
    more.textContent = t('New reservation');
    more.hidden = !found;
    resume.textContent = t(found ? 'Close' : 'Keep looking');
    resume.focus();
  }

  return {
    start,
    panel,
    clear,
    lightChanged() {
      fresh = false;
    },
    update(p: typeof near) {
      if (!p && !near) return;
      near = p;
      if (!p) clear();
      const action = p ? game.action(p) : '';
      if (start.hidden !== !action) start.hidden = !action;
      if (action) {
        const label = t(action) + ' (F)';
        if (start.textContent !== label) start.textContent = label;
      }
    },
    frame(): CloseUp | undefined {
      if (!near || fresh || photo.hidden || !game.current || !panel.open) return;
      const card = game.current;
      return {
        ...card.lens,
        y: near.height - raffatLevel(near) + card.height,
        target: photo,
        complete(ok) {
          fresh = ok;
          photo.hidden = !ok;
          if (!ok) reveal();
          else photo.style.visibility = '';
        },
      };
    },
  };
}
