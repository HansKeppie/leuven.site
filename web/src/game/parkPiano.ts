import { h } from '../ui/dom.ts';
import type { GameAudio } from './audio.ts';
import { notes } from './keyboardLayout.ts';

export const octave = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B', 'C5'];

// Five short original phrases. Waiting for the player between phrases
// makes the memory game work without accurate timing or audio output.
export const phrases = [
  [0, 4, 7],
  [7, 9, 5, 4],
  [2, 5, 9, 7, 0],
  [4, 2, 0, 5, 9, 7],
  [7, 4, 5, 2, 4, 7, 12],
];
export class Echo {
  round = 0;
  step = 0;
  get phrase() {
    return phrases[this.round];
  }
  play(note: number) {
    if (!this.phrase) return 'complete';
    if (note !== this.phrase[this.step]) {
      this.step = 0;
      return 'retry';
    }
    if (++this.step < this.phrase.length) return 'continue';
    this.step = 0;
    this.round++;
    return this.round === phrases.length ? 'complete' : 'next';
  }
}

export function parkPiano(audio: GameAudio, strike: (note: number) => void, leave: () => void) {
  let letters = notes;
  const title = h('strong', {}, 'Muziekkiosk');
  const message = h('span', { 'aria-live': 'polite' });
  const play = h('button', { onclick: toggle }, 'Play echo game');
  const replay = h('button', { hidden: true, onclick: listen }, 'Replay');
  const close = h('button', { onclick: () => panel.close() }, 'Leave piano');
  let echo: Echo | undefined;
  let playing = false;
  const timers = new Set<number>();
  const releases = new Map<number, number>();
  function later(fn: () => void, delay: number) {
    const t = window.setTimeout(() => {
      timers.delete(t);
      fn();
    }, delay);
    timers.add(t);
  }
  let white = 0;
  const keys = octave.map((name, i) => {
    const sharp = name.includes('♯');
    const key = h(
      'button',
      {
        class: sharp ? 'accidental' : 'natural',
        style: '--key:' + white,
        'aria-label': 'Play ' + name,
        onpointerdown: (e: PointerEvent) => {
          if (e.button !== 0) return;
          e.preventDefault();
          hit(i);
        },
        onclick: (e: MouseEvent) => {
          if (!e.detail) hit(i);
        },
        oncontextmenu: (e: MouseEvent) => e.preventDefault(),
      },
      h('span', {}, name),
      h('kbd', {}, letters[i].toUpperCase()),
    );
    if (!sharp) white++;
    return key;
  });
  const panel = h(
    'dialog',
    { class: 'instrument-panel park-piano', 'aria-label': 'Muziekkiosk piano' },
    h('header', {}, h('div', {}, title, message), h('nav', {}, replay, play, close)),
    h('div', { class: 'piano-keys' }, ...keys),
  );
  function clear() {
    for (const id of timers) window.clearTimeout(id);
    timers.clear();
    for (const id of releases.values()) window.clearTimeout(id);
    releases.clear();
    keys.forEach((key) => key.classList.remove('lit'));
    playing = false;
  }
  function sound(i: number, hold = 242) {
    keys[i].classList.add('lit');
    window.clearTimeout(releases.get(i));
    releases.set(
      i,
      window.setTimeout(() => {
        keys[i].classList.remove('lit');
        releases.delete(i);
      }, hold),
    );
    strike(i);
    audio.piano(i);
  }
  function hit(i: number) {
    if (playing || !panel.open) return;
    sound(i);
    if (!echo) {
      message.textContent = 'Free play · ' + octave[i];
      return;
    }
    switch (echo.play(i)) {
      case 'retry':
        message.textContent = 'Try again from the first note';
        break;
      case 'continue':
        message.textContent = 'Your turn · ' + echo.step + ' of ' + echo.phrase.length;
        break;
      case 'next':
        message.textContent = 'Well played!';
        playing = true;
        later(listen, 835);
        break;
      case 'complete':
        free();
        title.textContent = 'Bravo!';
        message.textContent = 'All five melodies complete';
        play.textContent = 'Play again';
        break;
    }
  }
  function listen() {
    if (!echo || !panel.open) return;
    clear();
    playing = true;
    echo.step = 0;
    const phrase = echo.phrase;
    title.textContent = 'Echo · ' + (echo.round + 1) + ' / ' + phrases.length;
    message.textContent = 'Listen and watch';
    phrase.forEach((i, j) =>
      later(
        () => {
          sound(i, 368);
          message.textContent = 'Listen · ' + octave[i];
        },
        325 + j * 545,
      ),
    );
    later(
      () => {
        playing = false;
        message.textContent = 'Your turn · 0 of ' + phrase.length;
      },
      325 + phrase.length * 545,
    );
  }
  function free() {
    clear();
    echo = undefined;
    replay.hidden = true;
    title.textContent = 'Muziekkiosk';
    message.textContent = 'Free play · Tap a key';
    play.textContent = 'Play echo game';
  }
  function toggle() {
    if (echo) free();
    else {
      echo = new Echo();
      replay.hidden = false;
      play.textContent = 'Free play';
      listen();
    }
  }
  panel.onclose = () => {
    clear();
    leave();
  };
  return {
    panel,
    open(layout = notes) {
      letters = layout;
      keys.forEach((key, index) => {
        key.querySelector('kbd')!.textContent = letters[index].toUpperCase();
      });
      free();
      panel.showModal();
    },
    key(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        panel.close();
        return;
      }
      const i = letters.indexOf(e.key.toLowerCase());
      if (i < 0 || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      if (!e.repeat) hit(i);
    },
    dispose() {
      panel.onclose = null;
      clear();
      panel.close();
    },
  };
}
