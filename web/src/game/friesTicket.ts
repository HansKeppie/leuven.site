import type { Scene } from 'three';
import { h } from '../ui/dom.ts';
import { FriesDelivery } from './friesDelivery.ts';
import { pedestrian } from './pedestrian.ts';
import type { Translate } from './navigationLanguage.ts';
import './friesTicket.css';

export function friesTicket(
  t: Translate,
  scene: Scene,
  pause: () => void,
  focus: () => void,
  mark: () => void,
  retry: () => void,
) {
  const run = new FriesDelivery();
  let friend: ReturnType<typeof pedestrian> | undefined;
  const start = h('button', { class: 'fries-start', hidden: true, onclick: () => show() }, 'Deliver fries (G)');
  const title = h('h2', { id: 'fries-title' });
  const note = h('p');
  const close = h('button', { onclick: () => panel.close() });
  const easy = h('button', { onclick: () => collect(false) });
  const take = h('button', { class: 'roam-action' });
  const panel = h(
    'dialog',
    {
      class: 'takeaway',
      'aria-labelledby': title.id,
      onclose: () => {
        if (!run.pin) clear();
        focus();
      },
    },
    h('header', {}, h('b', {}, 'Pepas'), close),
    title,
    note,
    h('footer', {}, easy, take),
  );
  const label = h('b');
  const steam = h('div', { class: 'fries-steam', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  const icon = h('div', { class: 'fries-cone', 'aria-hidden': 'true' }, steam);
  const badge = h('div', { class: 'fries-heat', hidden: true }, icon, label);

  function show(result?: 'hot' | 'warm' | 'cold' | 'delivered') {
    pause();
    badge.hidden = true;
    const message = {
      hot: 'Still piping hot!',
      warm: 'Still warm!',
      cold: 'The fries got cold',
      delivered: 'Fries delivered!',
    };
    title.textContent = t(result ? message[result] : 'Fries for Noor');
    note.textContent = t(
      !result
        ? 'Walk to Hogeschoolplein. Follow the gold line to Noor in yellow under the awning at De Werf. Watch the steam. Rain cools the fries faster. Taking a ride ends the delivery.'
        : result === 'cold'
          ? 'Try a shorter route or take a fresh cone with no timer.'
          : 'Noor shares the fries with you under the awning.',
    );
    easy.hidden = !!result;
    easy.textContent = t('No timer');
    take.textContent = t(result ? 'Back to Pepas' : 'Pick up fries');
    take.onclick = result
      ? () => {
          panel.close();
          retry();
        }
      : () => collect(true);
    close.textContent = t(result ? 'Back to street' : 'Cancel');
    panel.showModal();
    take.focus();
  }
  function collect(timed: boolean) {
    panel.close();
    run.collect(timed);
    mark();
    friend = pedestrian(5, 'bystander');
    friend.root.name = 'Noor';
    scene.add(friend.root);
    badge.hidden = false;
  }
  function update(reduced: boolean) {
    const heat = Math.ceil(run.heat * 100);
    const text = !run.timed
      ? t('No timer')
      : !heat
        ? t('Cold fries')
        : t(run.wet ? 'Heat in rain' : 'Heat') + ' ' + heat + '%';
    if (label.textContent !== text) {
      label.textContent = text;
      steam.style.opacity = String(heat / 100);
    }
    steam.classList.toggle('still', reduced);
  }
  function clear() {
    badge.hidden = true;
    friend?.dispose();
    friend = undefined;
  }
  return {
    run,
    start,
    panel,
    badge,
    show,
    update,
    clear,
    get friend() {
      return friend;
    },
  };
}
