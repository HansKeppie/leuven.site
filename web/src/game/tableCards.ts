import type { Scene } from 'three';
import { taproom } from '../../../shared/domus.ts';
import { h } from '../ui/dom.ts';
import type { CloseUp } from '../engine/closeUp.ts';
import type { Translate } from './navigationLanguage.ts';
import { settings, tableAt, TableService } from './tableService.ts';
import { setEmptyPlace } from './taproomLight.ts';
import './tableCards.css';

export function tableCards(t: Translate, scene: Scene, pause: () => void, focus: () => void) {
  const service = new TableService();
  let near: { u: number; d: number; height: number } | undefined;
  let pending = 0;
  const start = h('button', { hidden: true, onclick: open });
  const number = h('span');
  const title = h('h2', { id: 'plate-title' });
  const help = h('p', { 'aria-live': 'polite' });
  const plate = h('canvas', { width: 540, height: 360 });
  const print = h('canvas', { width: 540, height: 360 });
  const pictures = h('div', { class: 'place-views' }, plate, print);
  const street = h('button', { onclick: () => place(1) });
  const bar = h('button', { onclick: () => place(-1) });
  const choices = h('div', { class: 'place-options' }, street, bar);
  const cancel = h('button', {
    onclick: () => {
      clear();
      panel.close();
    },
  });
  const more = h('button', {
    onclick: () => {
      if (service.setting) help.textContent = t(service.setting.hint);
      more.hidden = true;
    },
  });
  const resume = h('button', { class: 'roam-action', onclick: () => panel.close() });
  const panel = h(
    'dialog',
    { class: 'window-puzzle service-card', 'aria-labelledby': title.id, onclose: focus },
    h('header', {}, number, cancel),
    title,
    pictures,
    help,
    choices,
    h('footer', {}, more, resume),
  );

  function clear() {
    if (service.setting) setEmptyPlace(scene);
    service.reset();
    pending = 0;
  }
  function message(done = false) {
    title.textContent = t(done ? 'All three tables are ready!' : 'Plate in place');
    pictures.hidden = choices.hidden = more.hidden = true;
    help.textContent = t(
      done ? 'The dining room is ready for the lunch rush.' : 'Go back to the brass taps for the next plate.',
    );
    resume.textContent = t(done ? 'Close' : 'Back to the bar');
    cancel.hidden = done;
    resume.focus();
  }
  function place(side: number) {
    if (!near || !service.setting || !panel.open) return;
    const result = service.place(near, side);
    if (result === 'table' || result === 'seat') {
      help.textContent = t(
        result === 'table'
          ? 'That table is already set. Check the print on the wall.'
          : 'That seat already has a plate. Try the other side.',
      );
      return;
    }
    setEmptyPlace(scene);
    pending = 0;
    message(result === 'done');
    if (result === 'done') clear();
  }
  function open() {
    if (!near || start.hidden || panel.open) return;
    pause();
    if (service.collect(near)) {
      setEmptyPlace(scene, service.setting);
      pending = 2;
    }
    const card = service.setting;
    const atTable = !!card && tableAt(near) >= 0;
    number.textContent = 'Domus  ·  ' + (service.served + (card ? 1 : 0)) + ' / ' + settings.length;
    cancel.textContent = t('End shift');
    cancel.hidden = false;
    if (!card) message();
    else {
      plate.setAttribute('aria-label', t('Missing plate'));
      print.setAttribute('aria-label', t('Framed print above the table'));
      pictures.hidden = false;
      pictures.style.visibility = pending ? 'hidden' : '';
      choices.hidden = !atTable;
      street.textContent = t('Door side');
      bar.textContent = t('Bar side');
      title.textContent = t(atTable ? 'Which seat needs a plate?' : 'Find the empty place');
      help.textContent = t(
        atTable
          ? 'Look for the empty mat at this table.'
          : 'Match the wall print. Step beside the table with the empty mat and press F or tap Lay the plate.',
      );
      more.hidden = false;
      more.textContent = t('Another clue');
      resume.textContent = t(atTable ? 'Keep looking' : 'Find the table');
    }
    panel.showModal();
    (atTable ? street : resume).focus();
  }
  return {
    panel,
    start,
    clear,
    update(p: typeof near) {
      if (!p && !near) return;
      near = p;
      if (!p) clear();
      const action = p ? service.action(p) : '';
      if (start.hidden !== !action) start.hidden = !action;
      if (action) {
        const label = t(action) + ' (F)';
        if (start.textContent !== label) start.textContent = label;
      }
    },
    frame(): CloseUp | undefined {
      const card = service.setting;
      if (!pending || !near || !panel.open || !card) return;
      const detail = pending === 2;
      const turn = (-Math.sign(card.x) * Math.PI) / 2;
      return {
        ...taproom.at(card.x * (detail ? 0.37 : 0.55), card.d, turn),
        y: near.height + (detail ? 1.67 : 1.812),
        pitch: detail ? -0.718 : 0,
        halfHeight: detail ? 0.36 : 0.394,
        far: 3,
        target: detail ? plate : print,
        complete(ok) {
          if (!ok) {
            pending = 0;
            pictures.hidden = true;
            help.textContent = t(card.hint);
          } else if (--pending === 0) pictures.style.visibility = '';
        },
      };
    },
  };
}
