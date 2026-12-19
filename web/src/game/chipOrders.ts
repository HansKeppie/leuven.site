import type { trayService } from './trayService.ts';
import type { chipCustomers } from './chipCustomers.ts';
import { h } from '../ui/dom.ts';
import type { Translate } from './navigationLanguage.ts';
import './chipOrders.css';

// Fictional combinations for the game. The snack changes on every ticket.
const choices = [
  ['Croquette', 'Veggie balls', 'Spring roll'],
  ['Small fries', 'Medium fries', 'Large fries'],
  ['Ketchup', 'Vegan mayo', 'Curry sauce'],
] as const;
const labels = ['Snack', 'Fries', 'Sauce'] as const;

export function chipOrders(random = Math.random, mode: boolean | 'pair' = false) {
  const regular = mode === true,
    pair = mode === 'pair';
  const offset = Math.floor(random() * 3),
    direction = random() < 0.5 ? 1 : 2;
  const tickets = [0, 1, 2].map((i) => [
    (offset + i * direction) % 3,
    Math.floor(random() * 3),
    Math.floor(random() * 3),
  ]);
  // The returning customer changes just one item. The old order
  // goes back on the tray so only that row needs to be corrected.
  const changed = regular ? Math.floor(random() * 3) : -1;
  if (regular) {
    const second = [...tickets[0]];
    second[changed] = (second[changed] + 1 + Math.floor(random() * 2)) % choices[changed].length;
    tickets.splice(1, 2, second);
  }
  if (pair) tickets.pop();
  const tray = [-1, -1, -1];
  let at = 0,
    served = false,
    accepted = false,
    mistake = false,
    perfect = 0;
  return {
    tray,
    changed,
    regular,
    pair,
    get packed() {
      return this.finished ? tickets.map((row) => row.slice()) : undefined;
    },
    get approved() {
      return accepted && !served;
    },
    get ticket() {
      return tickets[at];
    },
    get number() {
      return at + 1;
    },
    get served() {
      return served;
    },
    get finished() {
      return at === tickets.length - 1 && served;
    },
    get perfect() {
      return perfect;
    },
    get ready() {
      return tray.every((i) => i >= 0);
    },
    add(row: number, i: number) {
      if (!accepted && !served && choices[row]?.[i]) tray[row] = i;
    },
    handOver() {
      if (accepted || served || !this.ready) return;
      const miss = tray.findIndex((i, k) => i !== this.ticket[k]);
      if (miss >= 0) {
        mistake = true;
        return labels[miss];
      }
      accepted = true;
      if (!regular) this.pay();
    },
    pay() {
      if (!accepted || served) return;
      served = true;
      if (!mistake) perfect++;
    },
    next() {
      if (!served || this.finished) return;
      at++;
      if (!regular) tray.fill(-1);
      accepted = served = mistake = false;
    },
  };
}

export function orderCounter(
  t: Translate,
  stop: () => void,
  focus: () => void,
  guests: ReturnType<typeof chipCustomers>,
  service: ReturnType<typeof trayService>,
) {
  let round = chipOrders();
  let reading = true;
  let name: string | undefined;
  const regular = h('button', {
    onclick: () => {
      name = guests.visit(false);
      if (!name) return;
      round = chipOrders(Math.random, true);
      reading = true;
      show();
      action.focus();
    },
  });
  const pair = h('button', {
    onclick() {
      round = chipOrders(Math.random, 'pair');
      reading = true;
      show();
      action.focus();
    },
  });
  const start = h('button', { hidden: true }, 'Pack orders (F)');
  const close = h('button', { onclick: () => panel.close() });
  const title = h('h2', { id: 'takeaway-title' });
  const number = h('span');
  const ticket = h('ul');
  const comment = h('p', { role: 'status' });
  const reveal = h('button', {
    onclick: () => {
      reading = true;
      show();
      action.focus();
    },
  });
  const action = h('button', { class: 'roam-action', onclick: submit });
  const rows = choices.map((row, k) => row.map((_, i) => h('button', { onclick: () => pick(k, i) })));
  const legend = labels.map(() => h('legend'));
  const contents = h(
    'div',
    { class: 'takeaway-picker' },
    rows.map((buttons, k) => h('fieldset', {}, legend[k], buttons)),
  );
  const panel = h(
    'dialog',
    {
      class: 'takeaway',
      'aria-labelledby': title.id,
      onclose: () => {
        guests.leave();
        focus();
      },
    },
    h('header', {}, h('b', {}, 'Pepas'), number, close),
    title,
    ticket,
    contents,
    comment,
    h('footer', {}, regular, pair, reveal, action),
  );

  function show() {
    const served = round.served;
    const complete = round.finished;
    const known = round.regular;
    const approved = round.approved;
    panel.classList.toggle('usual', known);
    regular.hidden = known || round.pair || !reading || round.number !== 1 || served;
    regular.textContent = t('Serve a regular');
    pair.hidden = regular.hidden;
    pair.textContent = t('Tray for two');
    panel.classList.toggle('pair', round.pair);
    number.setAttribute('aria-live', 'polite');
    let heading: string;
    if (known) {
      if (complete) heading = 'See you next time!';
      else if (served) heading = 'Paid. Thank you!';
      else if (approved) heading = 'That’s right!';
      else if (!reading) heading = 'Check the tray';
      else heading = round.number === 1 ? 'First visit' : 'The usual, with one change';
    } else {
      heading = complete
        ? 'Three orders served!'
        : served
          ? 'Order ready!'
          : reading
            ? 'Read the ticket'
            : 'Pack the order';
    }
    if (round.pair && served) heading = complete ? 'Ready for the bench' : 'First box packed';
    title.textContent = t(heading);
    number.textContent = round.pair
      ? service.label(round.number - 1)
      : known
        ? name + ' · ' + round.number + ' / 2'
        : t('Ticket') + ' 0' + round.number + ' / 03';
    close.textContent = t('Close');
    ticket.hidden = !reading && !served && !approved;
    ticket.replaceChildren(
      ...round.ticket.map((i, k) =>
        h(
          'li',
          { class: k === round.changed && round.number === 2 ? 'changed' : '' },
          h('small', {}, t(labels[k])),
          h('strong', {}, t(choices[k][i])),
        ),
      ),
    );
    contents.hidden = !ticket.hidden;
    reveal.hidden = reading || served || approved;
    reveal.textContent = t('Check ticket');
    for (let k = 0; k < rows.length; k++) {
      legend[k].textContent = t(labels[k]);
      rows[k].forEach((b, i) => {
        b.textContent = t(choices[k][i]);
        b.setAttribute('aria-pressed', String(round.tray[k] === i));
      });
    }
    if (known) {
      const swap = choices[round.changed][round.ticket[round.changed]];
      if (complete) {
        comment.textContent = t('Right first time') + ' · ' + round.perfect + ' / 2';
        action.textContent = t('Play again');
      } else if (served) {
        comment.textContent = t('Remember this order for my next visit.');
        action.textContent = t('Next visit');
      } else if (approved) {
        comment.textContent = t('Looks good. Can I pay?');
        action.textContent = t('Take payment');
      } else if (reading) {
        comment.textContent =
          round.number === 1
            ? t('I’ll have these three, please.')
            : t('Just one change today.') + ' ' + t(labels[round.changed]) + ' · ' + t(swap);
        action.textContent = t('Start packing');
      } else {
        comment.textContent = t(
          round.number === 2 ? 'My usual is on the tray. Swap one item.' : 'Choose one from each row.',
        );
        action.textContent = t('Show the tray');
      }
      action.disabled = !served && !reading && !round.ready;
      return;
    }
    if (round.pair) {
      comment.textContent = t(
        complete
          ? 'Carry both meals to the tables under the red sign.'
          : served
            ? 'Pack the other side of the tray.'
            : reading
              ? 'Remember the symbol and the three items.'
              : 'Choose one from each row.',
      );
      action.textContent = t(
        complete ? 'Take the tray' : served ? 'Next order' : reading ? 'Start packing' : 'Pack this side',
      );
      action.disabled = !served && !reading && !round.ready;
      return;
    }
    comment.textContent = complete
      ? t('Right first time') + ' · ' + round.perfect + ' / 3'
      : served
        ? t('The next customer is waiting.')
        : reading
          ? t('Remember all three items. You can check the ticket again.')
          : t('Choose one from each row.');
    action.textContent = t(complete ? 'Play again' : served ? 'Next order' : reading ? 'Start packing' : 'Hand over');
    action.disabled = !served && !reading && !round.ready;
  }
  function pick(k: number, i: number) {
    round.add(k, i);
    show();
  }
  function submit() {
    if (round.pair && round.finished) {
      service.begin(round.packed!);
      panel.close();
      return;
    }
    if (round.finished) return begin();
    if (round.approved) {
      round.pay();
    } else if (round.served) {
      if (round.regular && !guests.visit(true)) return;
      round.next();
      reading = true;
    } else if (reading) {
      reading = false;
    } else {
      const wrong = round.handOver();
      if (round.regular) guests.react(!wrong);
      if (wrong) {
        comment.textContent =
          (round.regular ? t('That’s not quite right.') : t('Check this part of the order')) + ' · ' + t(wrong);
        rows[labels.indexOf(wrong)][0].focus();
        return;
      }
    }
    show();
    if (reading || round.served || round.approved) action.focus();
    else rows[0][0].focus();
  }
  function begin() {
    guests.leave();
    round = chipOrders();
    reading = true;
    show();
    if (!panel.open) panel.showModal();
    action.focus();
  }
  start.onclick = () => {
    stop();
    begin();
  };
  return { start, panel };
}
