import { h } from '../ui/dom.ts';
import { notes as keys } from './keyboardLayout.ts';
import { octave } from './parkPiano.ts';
import { ranks } from './organSound.ts';
import type { GameAudio } from './audio.ts';

export const musicKey = 'leuven.contius';
export const maxSeconds = 30;
export { keys };
export type ChordNote = { at: number; duration: number; note: number; stops: number };
export function readMusic(value: string | null): ChordNote[] {
  if (!value) return [];
  try {
    const notes = JSON.parse(value);
    if (!Array.isArray(notes) || notes.length > 512) return [];
    return notes.filter(
      (n) =>
        n &&
        Number.isInteger(n.note) &&
        n.note >= -12 &&
        n.note <= 24 &&
        Number.isInteger(n.stops) &&
        n.stops > 0 &&
        n.stops < 32 &&
        n.at >= 0 &&
        Number.isFinite(n.at) &&
        n.duration > 0 &&
        Number.isFinite(n.duration) &&
        n.at + n.duration <= maxSeconds * 1000 + 100,
    );
  } catch {
    return [];
  }
}

// An original eight-bar miniature, with flute above a held pedal.
export const prelude: ChordNote[] = [
  [0, 4, 7, 9],
  [7, 4, 5, 7],
  [9, 12, 11, 7],
  [5, 4, 2, 7],
  [4, 7, 12, 9],
  [5, 9, 7, 4],
  [2, 5, 7, 11],
  [12, 7, 4, 0],
].flatMap((bar, i) => [
  { note: [-12, -8, -3, -5, -12, -7, -5, -12][i], at: i * 1280, duration: 1230, stops: 2 },
  ...bar.map((note, j) => ({ note, at: i * 1280 + j * 320, duration: i === 7 ? 930 : 307, stops: i < 4 ? 4 : 10 })),
]);

export function organConsole(audio: GameAudio, lights: Float32Array, leave: () => void, signal: AbortSignal) {
  let letters = keys;
  let mask = 2,
    shift = 0;
  let score: ChordNote[] = [];
  try {
    score = readMusic(localStorage.getItem(musicKey));
  } catch {}
  let take: ChordNote[] | undefined;
  let started = 0,
    playing = false,
    progress: number | undefined;
  const timers = new Set<number>();
  const held = new Map<string, { key: number; release: () => void; writing?: ChordNote }>();
  const label = h('span', {}, 'Hold keys to sustain · Play chords');
  const close = h('button', { onclick: () => panel.close() }, 'Leave organ');
  const record = h('button', { onclick: () => (take ? finish() : begin()) }, 'Record');
  const discard = h('button', {
    hidden: true,
    onclick: () => {
      take = undefined;
      stop();
      label.textContent = 'Take discarded';
      record.focus();
    },
  }, 'Discard take');
  const replay = h('button', { onclick: () => play(score), disabled: !score.length }, 'Play mine');
  const demo = h('button', { onclick: () => (playing ? stop() : play(prelude)) }, 'Prelude');
  const register = h(
    'button',
    {
      onclick: () => {
        if (playing) return;
        shift = shift === 0 ? 12 : shift === 12 ? -12 : 0;
        register.textContent = 'Octave ' + (shift === 0 ? '4' : shift > 0 ? '5' : '3');
      },
    },
    'Octave 4',
  );
  const stops = ranks.map(({ name }, i) =>
    h(
      'button',
      {
        'aria-pressed': String(!!(mask & (1 << i))),
        onclick: () => {
          const next = mask ^ (1 << i);
          if (!next) {
            label.textContent = 'Keep at least one stop open';
            return;
          }
          mask = next;
          stops[i].setAttribute('aria-pressed', String(!!(mask & (1 << i))));
          if (!take)
            label.textContent = ranks
              .filter((_, j) => mask & (1 << j))
              .map((r) => r.name)
              .join(' + ');
        },
      },
      name,
    ),
  );
  function release(id: string) {
    const hit = held.get(id);
    if (!hit) return;
    held.delete(id);
    hit.release();
    if (hit.writing)
      hit.writing.duration = Math.max(
        51,
        Math.min(maxSeconds * 1000, Math.round(performance.now() - started)) - hit.writing.at,
      );
    if (!Array.from(held.values()).some((h) => h.key === hit.key)) {
      buttons[hit.key].classList.remove('lit');
      lights[hit.key] = 0;
    }
  }
  function quiet() {
    for (const id of held.keys()) release(id);
  }
  function press(id: string, note: number, stops: number, fromScore = false) {
    if (!panel.open || held.has(id) || (!fromScore && playing)) return;
    if (!fromScore) void audio.unlock().catch(() => {});
    const key = note < 0 ? note + 12 : note > 12 ? note - 12 : note;
    const at = Math.round(performance.now() - started);
    let writing: ChordNote | undefined;
    if (take && progress !== undefined && at < maxSeconds * 1000 && take.length < 512) {
      writing = { at, duration: 0, note, stops };
      take.push(writing);
    }
    lights[key] = 1;
    buttons[key].classList.add('lit');
    held.set(id, { key, writing, release: audio.organ(note, stops) });
  }
  let white = 0;
  const buttons = octave.map((name, i) => {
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
          key.setPointerCapture(e.pointerId);
          press('p' + e.pointerId, i + shift, mask);
        },
        onpointerup: (e: PointerEvent) => release('p' + e.pointerId),
        onlostpointercapture: (e: PointerEvent) => release('p' + e.pointerId),
        onpointercancel: (e: PointerEvent) => release('p' + e.pointerId),
        oncontextmenu: (e: MouseEvent) => e.preventDefault(),
        onclick: (e: MouseEvent) => {
          if (e.detail) return;
          const id = 'assist' + i;
          press(id, i + shift, mask);
          later(() => release(id), 396);
        },
      },
      h('span', {}, i === 12 ? 'C' : name),
      h('kbd', {}, keys[i].toUpperCase()),
    );
    if (!sharp) white++;
    return key;
  });
  const panel = h(
    'dialog',
    { class: 'instrument-panel organ-console', 'aria-label': 'Contius organ' },
    h('header', {}, h('div', {}, h('strong', {}, 'Contiusorgel'), label), h('nav', {}, demo, record, discard, replay, close)),
    h('div', { class: 'organ-stops' }, ...stops, register),
    h('div', { class: 'piano-keys' }, ...buttons),
  );
  function later(fn: () => void, ms: number) {
    const t = window.setTimeout(() => {
      timers.delete(t);
      fn();
    }, ms);
    timers.add(t);
  }
  function controls() {
    demo.textContent = playing ? 'Stop' : 'Prelude';
    demo.hidden = replay.hidden = !!take;
    discard.hidden = !take;
    replay.disabled = playing || !score.length;
    record.disabled = playing;
    record.textContent = take ? 'Save' : 'Record';
    record.classList.toggle('recording', progress !== undefined);
    for (const b of [...stops, register]) b.disabled = playing;
  }
  function stop() {
    for (const id of timers) window.clearTimeout(id);
    timers.clear();
    quiet();
    window.clearInterval(progress);
    progress = undefined;
    playing = false;
    label.textContent = take ? 'Unsaved take · Save or discard' : 'Hold keys to sustain · Play chords';
    controls();
  }
  function play(notes: ChordNote[]) {
    if (take || !notes.length) return;
    stop();
    void audio.unlock().catch(() => {});
    playing = true;
    controls();
    label.textContent = notes === prelude ? 'Prelude · Naamsestraat' : 'Your recording';
    let end = 0;
    notes.forEach(({ at, duration, note, stops }, i) => {
      const id = 'song' + i;
      later(() => press(id, note, stops, true), at);
      later(() => release(id), at + duration);
      end = Math.max(end, at + duration);
    });
    later(stop, end + 137);
  }
  function begin() {
    stop();
    take = [];
    started = performance.now();
    const update = () => {
      const seconds = Math.floor((performance.now() - started) / 1000);
      if (seconds >= maxSeconds) interrupt();
      else label.textContent = 'Recording · ' + seconds + ' / ' + maxSeconds + ' s';
    };
    update();
    progress = window.setInterval(update, 154);
    controls();
  }
  function finish() {
    stop();
    if (take?.length) {
      const lead = take[0].at;
      score = take.map((n) => ({ ...n, at: n.at - lead }));
      try {
        localStorage.setItem(musicKey, JSON.stringify(score));
        label.textContent = 'Saved in this browser';
      } catch {
        label.textContent = 'Saved for this visit';
      }
    } else label.textContent = 'No notes recorded';
    take = undefined;
    controls();
  }
  // Only Save may replace a recording. Closing the console, switching
  // tabs or reaching the time limit keeps a stopped take for this visit.
  function interrupt() {
    if (!take?.length) take = undefined;
    if (progress !== undefined || held.size || playing || timers.size) stop();
  }
  panel.onclose = () => {
    interrupt();
    leave();
  };
  window.addEventListener('blur', interrupt, { signal });
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) interrupt();
    },
    { signal },
  );
  return {
    panel,
    open(layout = keys) {
      letters = layout;
      buttons.forEach((key, index) => {
        key.querySelector('kbd')!.textContent = letters[index].toUpperCase();
      });
      stop();
      panel.showModal();
    },
    key(e: KeyboardEvent) {
      if (e.ctrlKey || e.altKey || e.metaKey || e.key.length !== 1) return;
      const i = letters.indexOf(e.key.toLowerCase());
      if (i < 0) return;
      e.preventDefault();
      if (!e.repeat) press(e.code, i + shift, mask);
    },
    up(e: KeyboardEvent) {
      release(e.code);
    },
    dispose() {
      panel.onclose = null;
      interrupt();
      panel.close();
    },
  };
}
