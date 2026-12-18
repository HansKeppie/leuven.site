import type { Scene } from 'three';
import { musselRoom, valckPlan } from '../../../shared/valck.ts';
import { h } from '../ui/dom.ts';
import type { Greeting } from './greeting.ts';
import type { Translate } from './navigationLanguage.ts';
import { MusselOrder, settings, servicePoint, type ServicePoint } from './musselOrder.ts';
import { musselPot, type MusselPot } from './musselPot.ts';
import { pedestrian } from './pedestrian.ts';
import './musselService.css';

export function musselService(t: Translate, scene: Scene, pause: () => void, focus: () => void) {
  let order = new MusselOrder();
  let at: ServicePoint;
  let pot: MusselPot | undefined;
  const guests: ReturnType<typeof pedestrian>[] = [];
  const hands: Greeting = { kind: 'greeting', look: 0, wave: 0, sweep: 0, reach: 0 };
  const start = h('button', { hidden: true, onclick: open });
  const exit = h('button', { onclick: () => panel.close() });
  const title = h('h2', { id: 'mussel-title' });
  const slip = h('strong', {});
  const hint = h('p', { role: 'status' });
  const action = h('button', { onclick: confirm });
  const panel = h(
    'dialog',
    {
      class: 'window-puzzle mussel-ticket',
      'aria-labelledby': title.id,
      onclose: () => {
        if (!panel.open) focus();
      },
    },
    h('header', {}, h('span', {}, 'De Valck'), exit),
    title,
    slip,
    hint,
    action,
  );

  function open() {
    if (start.hidden || panel.open) return;
    pause();
    const label = order.action(at);
    const table = order.table ?? (typeof at === 'number' ? at : undefined);
    title.textContent = t(order.phase === 'served' ? 'Enjoy your mussels!' : 'One pot of mussels');
    exit.textContent = t('Close');
    slip.textContent = table === undefined ? '' : t(settings[table]);
    slip.hidden = table === undefined;
    hint.textContent = t(
      order.phase === 'order'
        ? table === undefined
          ? 'Meet a guest by the flowers under the chandelier.'
          : 'Take this order to the bar beyond the arch.'
        : order.phase === 'kitchen'
          ? at === 'bar'
            ? 'The pot is ready. Carry it back to the flowers on your ticket.'
            : 'Walk past the fireplace to the bar beyond the arch.'
          : order.phase === 'served'
            ? 'The pot is on the table. Enjoy!'
            : 'Match the flowers beside the plates to the ones on your ticket.',
    );
    action.hidden = !label;
    action.textContent = label ? '1  ·  ' + t(label) : '';
    panel.showModal();
    (label ? action : exit).focus({ preventScroll: true });
  }
  function confirm() {
    if (!panel.open || action.hidden) return;
    if (!order.confirm(at)) {
      hint.textContent = t('These guests ordered something else. Keep the pot and check the flowers.');
      action.hidden = true;
      exit.focus();
      return;
    }
    panel.close();
  }
  function dispose() {
    if (panel.open) panel.close();
    for (const guest of guests) guest.dispose();
    guests.length = 0;
    pot?.dispose();
    pot = undefined;
    hands.pot = undefined;
    start.hidden = true;
    order = new MusselOrder();
  }
  return {
    panel,
    start,
    dispose,
    key(event: KeyboardEvent) {
      if (
        !event.repeat &&
        !event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        (event.code === 'Digit1' || event.code === 'Numpad1')
      )
        confirm();
    },
    update(p: { u: number; d: number; height: number } | undefined, dt: number) {
      if (!p) {
        if (guests.length) dispose();
        return;
      }
      at = servicePoint(p);
      if (!guests.length) {
        for (let i = 0; i < settings.length; i++) {
          const guest = pedestrian([2, 8, 5, 7][i], 'diner');
          const seat = musselRoom.at(2.78, valckPlan.tables[i], -Math.PI / 2);
          guest.root.name = 'De Valck · ' + settings[i];
          guest.root.position.set(seat.x, p.height + 0.061, seat.z);
          guest.root.rotation.y = seat.yaw;
          guests.push(guest);
          scene.add(guest.root);
        }
      }
      for (const guest of guests) guest.update(dt, 0, false, 'seated');
      if (start.hidden) start.hidden = false;
      const label = t(order.action(at) ?? (order.phase === 'order' ? 'Wait tables' : 'Read the ticket')) + ' (F)';
      if (start.textContent !== label) start.textContent = label;
      if (order.phase === 'order') {
        if (pot) pot.pot.visible = false;
        return;
      }
      if (!pot) {
        pot = musselPot();
        scene.add(pot.pot);
      }
      pot.pot.visible = order.phase !== 'carry';
      if (pot.pot.visible) pot.place(p.height, order.phase === 'served' ? order.table : undefined);
    },
    hand() {
      if (order.phase !== 'carry' || !pot) return;
      hands.pot = pot;
      return hands;
    },
  };
}
