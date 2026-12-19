import type { Scene } from 'three';
import type { CloseUp } from '../engine/closeUp.ts';
import { musselLayer, openingSeconds } from './musselLid.ts';
import { musselRoom, valck, valckPlan } from '../../../shared/valck.ts';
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
  let elapsed = 0,
    pending = false;
  const image = h('canvas', { width: 816, height: 432, role: 'img', hidden: true });
  let pot: MusselPot | undefined;
  const guests: ReturnType<typeof pedestrian>[] = [];
  const hands: Greeting = { kind: 'greeting', look: 0, wave: 0, sweep: 0, reach: 0 };
  const start = h('button', { hidden: true, onclick: open });
  const exit = h('button', { onclick: () => panel.close() });
  const title = h('h2', { id: 'mussel-title' });
  const slip = h('strong', {});
  const hint = h('p', { role: 'status' });
  const action = h('button', { onclick: () => choose(1) });
  const second = h('button', { hidden: true, onclick: () => choose(2) });
  const decline = h('button', { hidden: true, onclick: () => choose(3) });
  const options = h('div', { class: 'mussel-options', hidden: true }, second, decline);
  const panel = h(
    'dialog',
    {
      class: 'window-puzzle mussel-ticket',
      'aria-labelledby': title.id,
      onclose: () => {
        if (panel.open) return;
        // The lid stays on the side plate if the guest closes the photo early.
        if (order.phase === 'served' && pending) {
          elapsed = openingSeconds;
          pot?.open(elapsed);
        }
        pending = false;
        focus();
      },
    },
    h('header', {}, h('span', {}, 'De Valck'), exit),
    title,
    slip,
    image,
    hint,
    action,
    options,
  );

  function open() {
    if (start.hidden || panel.open) return;
    pause();
    const label = order.action(at);
    const table = order.table ?? (typeof at === 'number' ? at : undefined);
    const served = order.phase === 'served' || order.phase === 'finished';
    const extra = order.phase === 'side';
    const lemon = order.request === 'Lemon';
    title.textContent = t(
      served
        ? 'Enjoy your mussels!'
        : extra
          ? lemon
            ? 'One lemon, please'
            : 'Some bread, please'
          : 'One pot of mussels',
    );
    exit.textContent = t('Close');
    slip.textContent = table === undefined ? '' : t(settings[table]);
    slip.hidden = table === undefined;
    if (extra) {
      const inHand =
        order.holding === undefined
          ? ''
          : t(order.holding === 'Bread' ? 'Carrying bread.' : 'Carrying a lemon.') + ' ';
      hint.textContent =
        inHand +
        t(
          at === 'bar'
            ? 'Choose one side. You can swap it here.'
            : !order.holding
              ? 'Pick up the side at the bar beyond the arch.'
              : order.holding !== order.request
                ? 'Swap it at the bar. The pot stays on the table.'
                : 'Return to the same flowers with the side.',
        );
    } else if (order.phase === 'finished') {
      hint.textContent = t(order.holding ? 'The side is on the plate. Enjoy!' : 'The pot is on the table. Enjoy!');
    } else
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
              ? lemon
                ? 'Could we have a lemon too?'
                : 'Could we have some bread too?'
              : 'Match the flowers beside the plates to the ones on your ticket.',
      );
    action.hidden = !label;
    action.textContent = label ? '1  ·  ' + t(label) : '';
    second.hidden = order.phase !== 'served' && !(extra && at === 'bar');
    second.textContent = '2  ·  ' + t(extra ? 'Lemon' : lemon ? 'Bring a lemon' : 'Bring bread');
    decline.hidden = !extra;
    decline.textContent = '3  ·  ' + t('Skip the side');
    options.hidden = second.hidden && decline.hidden;
    second.disabled = served;
    image.hidden = !served;
    pending = served;
    action.disabled = served;
    if (served)
      image.setAttribute(
        'aria-label',
        t(
          order.phase === 'finished' && order.holding
            ? lemon
              ? 'Mussels with lemon slices'
              : 'Mussels with bread rolls'
            : 'Open mussels with parsley and broth',
        ),
      );
    panel.showModal();
    (label && !served ? action : exit).focus({ preventScroll: true });
  }
  function choose(n: 1 | 2 | 3) {
    const button = n === 1 ? action : n === 2 ? second : decline;
    if (!panel.open || button.hidden || button.disabled) return;
    if (n === 3) order.skip();
    else if (n === 2 && order.phase === 'served') order.extra();
    else if (!order.confirm(at, n === 2 ? 'Lemon' : 'Bread')) {
      hint.textContent = t(
        order.phase !== 'side'
          ? 'These guests ordered something else. Keep the pot and check the flowers.'
          : at !== order.table
            ? 'The side belongs to another table. Check the flowers.'
            : 'Swap it at the bar. The pot stays on the table.',
      );
      action.hidden = true;
      exit.focus();
      return;
    }
    if (!order.delivered) {
      elapsed = 0;
      pot?.close();
    } else if (order.phase === 'finished' && order.holding) pot?.serve(order.holding);
    panel.close();
  }
  function dispose() {
    if (panel.open) panel.close();
    for (const guest of guests) guest.dispose();
    guests.length = 0;
    pot?.dispose();
    pot = undefined;
    hands.twoHands = undefined;
    elapsed = 0;
    pending = false;
    start.hidden = true;
    order = new MusselOrder();
  }
  return {
    panel,
    start,
    dispose,
    key(event: KeyboardEvent) {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
      if (event.code === 'Digit1' || event.code === 'Numpad1') choose(1);
      if (event.code === 'Digit2' || event.code === 'Numpad2') choose(2);
      if (event.code === 'Digit3' || event.code === 'Numpad3') choose(3);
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
      const current =
        order.phase === 'finished'
          ? 'See the mussels'
          : order.phase === 'side' && at === 'bar'
            ? 'Choose a side'
            : order.phase === 'served'
              ? elapsed >= openingSeconds
                ? 'See the mussels'
                : 'Lift the lid'
              : order.action(at);
      const label = t(current ?? (order.phase === 'order' ? 'Wait tables' : 'Read the ticket')) + ' (F)';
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
      if (pot.pot.visible) pot.place(p.height, order.delivered ? order.table : undefined);
    },
    frame(dt: number, reduced: boolean): CloseUp | undefined {
      if (!pending || !pot || !panel.open || (order.phase !== 'served' && order.phase !== 'finished')) return;
      elapsed = reduced ? openingSeconds : Math.min(openingSeconds, elapsed + dt);
      pot.open(elapsed);
      const { x, y, z } = pot.pot.position;
      const arc = Math.sin(pot.lid.rotation.z);
      const yaw = valck.yaw + 0.09,
        pitch = 0.765,
        distance = 0.696;
      const shift = order.phase === 'finished' && order.holding ? -0.032 : -0.039 + pot.lid.position.x * 0.373;
      const radius = distance * Math.cos(pitch);
      return {
        x: x + shift * Math.cos(valck.yaw) + radius * Math.sin(yaw),
        y: y + 0.138 + 0.12 * arc + distance * Math.sin(pitch),
        z: z - shift * Math.sin(valck.yaw) + radius * Math.cos(yaw),
        yaw,
        pitch: -pitch,
        halfHeight: 0.302 + 0.1 * arc,
        far: 5.2,
        layer: musselLayer,
        target: image,
        complete(ok) {
          pending = !ok || elapsed < openingSeconds;
          action.disabled = second.disabled = elapsed < openingSeconds;
        },
      };
    },
    hand() {
      if (order.phase !== 'carry' || !pot) return;
      hands.twoHands = pot;
      return hands;
    },
  };
}
