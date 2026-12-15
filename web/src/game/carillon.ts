import { h, svg } from '../ui/dom.ts';
import type { GameAudio } from './audio.ts';
import type { Translate } from './navigationLanguage.ts';

export const bells = ['C', 'D', 'E', 'G'] as const;
export const phrase = [0, 2, 1, 3, 0];
export const pitch = (index: number) => 440 * 2 ** ([-9, -7, -5, -2][index] / 12);

// Any strike rings. An early C doubles as the start of a new phrase.
export function follow(step: number, index: number) {
  return index === phrase[step] ? step + 1 : index === phrase[0] ? 1 : 0;
}

export function carillon(audio: GameAudio, t: Translate, leave: () => void) {
  const title = h('strong');
  const message = h('div', { role: 'status' });
  const close = h('button', { onclick: () => panel.close() });
  const score = phrase.map((i) => h('span', {}, bells[i]));
  const keys = bells.map((name, i) =>
    h(
      'button',
      {
        onpointerdown: (e: PointerEvent) => {
          if (e.button !== 0) return;
          e.preventDefault();
          ring(i);
        },
        onclick: (e: MouseEvent) => {
          if (!e.detail) ring(i);
        },
        oncontextmenu: (e: MouseEvent) => e.preventDefault(),
      },
      svg(
        'M11 1h2v2c4 .6 5 4 5.4 8.6.2 2.4 1 4.3 2.6 5.4H3c1.6-1.1 2.4-3 2.6-5.4C6 7 7 3.6 11 3ZM2 18h20v1.5H2Zm7.8 2.5h4.4a2.2 2.2 0 0 1-4.4 0',
        40 - i * 4,
      ),
      h('span', {}, name, h('kbd', {}, String(i + 1))),
    ),
  );
  const panel = h(
    'dialog',
    { class: 'carillon' },
    h('header', {}, title, close),
    h('div', { class: 'bell-phrase' }, ...score),
    message,
    h('div', { class: 'bell-keys' }, ...keys),
  );
  let step = 0;
  const lights = new Map<number, number>();
  function paint() {
    score.forEach((s, i) => {
      s.classList.toggle('played', i < step);
      s.classList.toggle('next', i === step);
    });
    message.textContent = t(step === phrase.length ? 'Melody complete' : 'Follow the notes or play freely');
  }
  function ring(i: number) {
    step = follow(step, i);
    paint();
    keys[i].classList.add('lit');
    window.clearTimeout(lights.get(i));
    lights.set(
      i,
      window.setTimeout(() => keys[i].classList.remove('lit'), 340),
    );
    void audio.unlock().catch(() => {});
    audio.carillon(pitch(i));
  }
  function open() {
    if (panel.open) return;
    step = 0;
    title.textContent = t('Tower carillon');
    panel.setAttribute('aria-label', title.textContent);
    close.textContent = t('Leave carillon');
    keys.forEach((key, i) => key.setAttribute('aria-label', t('Ring bell') + ' ' + bells[i]));
    paint();
    panel.showModal();
    keys[0].focus({ preventScroll: true });
  }
  function dispose() {
    for (const id of lights.values()) window.clearTimeout(id);
    lights.clear();
    keys.forEach((key) => key.classList.remove('lit'));
  }
  panel.onclose = () => {
    dispose();
    leave();
  };
  function key(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const digit = /^(?:Digit|Numpad)([1-4])$/.exec(e.code);
    if (!digit) return;
    e.preventDefault();
    if (!e.repeat) ring(Number(digit[1]) - 1);
  }
  return { panel, open, key, dispose };
}
