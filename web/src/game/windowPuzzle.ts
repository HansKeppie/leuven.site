import { MathUtils, type PerspectiveCamera } from 'three';
import { frontPoint, lukemieke } from '../../../shared/fittedFronts.ts';
import { h } from '../ui/dom.ts';
import type { Translate } from './navigationLanguage.ts';

const clues = [
  ['Which pane can you walk through?', 'Look for a handle and a small step.', 'The glass on the left is the door.', 0],
  ['Which window has a pipe on its right?', 'Follow the rainwater down the edge of the building.', 'The drainpipe runs beside the right window.', 2],
  ['Which window is beside the menu and has a sill?', 'Look between the door and the other window.', 'The menu hangs just left of the middle window.', 1],
] as const;
const labels = ['Left', 'Middle', 'Right'];
const distance = 3.8;
export const puzzleSpot = { ...frontPoint(lukemieke, 0, distance), yaw: lukemieke.yaw };

export function windowClues() {
  let index = 0;
  let solved = false;
  const misses = new Set<number>();
  return {
    get index() { return index; },
    get clue() { return clues[index]; },
    get complete() { return solved && index === clues.length - 1; },
    get solved() { return solved; },
    missed: (i: number) => misses.has(i),
    choose(i: number) {
      if (solved || !labels[i]) return;
      if (i === clues[index][3]) solved = true;
      else misses.add(i);
    },
    advance() {
      if (!solved || index === clues.length - 1) return;
      index++;
      solved = false;
      misses.clear();
    },
  };
}

export function windowPuzzle(t: Translate, visit: () => void, focus: () => void) {
  let puzzle = windowClues();
  const close = h('button', { onclick: () => panel.close() });
  const title = h('h2', { id: 'window-question' });
  const place = h('span');
  const status = h('p', { role: 'status' });
  const hint = h('button', { onclick: () => { status.textContent = t(puzzle.clue[1]); } });
  const next = h('button', { class: 'roam-action' });
  const photo = h('canvas', { width: 900, height: 600 });
  const buttons = labels.map((_, i) => h('button', { onclick: () => choose(i) }));
  const cases = h('div', { class: 'window-choices' }, photo, ...buttons);
  const panel = h('dialog', { class: 'window-puzzle', 'aria-labelledby': title.id },
    h('header', {}, place, close), title, cases, h('footer', {}, status, hint, next));
  let waiting = false;
  function refresh() {
    place.textContent = 'Lukemieke · ' + (puzzle.index + 1) + ' / ' + clues.length;
    title.textContent = t(puzzle.clue[0]);
    buttons.forEach((button, i) => {
      button.disabled = waiting || puzzle.solved || puzzle.missed(i);
      const won = puzzle.solved && puzzle.clue[3] === i;
      button.classList.toggle('found', won);
      const mark = won ? '✓' : puzzle.missed(i) ? '×' : String(i + 1);
      button.replaceChildren(h('span', {}, h('kbd', { 'aria-hidden': 'true' }, mark), t(labels[i])));
    });
    next.hidden = !puzzle.solved;
    hint.hidden = waiting || puzzle.solved;
    next.textContent = t(puzzle.complete ? 'Back to street' : 'Next clue');
    if (puzzle.solved) status.textContent = t(puzzle.clue[2]);
  }
  function choose(i: number) {
    if (buttons[i].disabled) return;
    puzzle.choose(i);
    status.textContent = t('Try another pane.');
    refresh();
    (puzzle.solved ? next : buttons.find(b => !b.disabled))?.focus();
  }
  next.onclick = () => {
    if (puzzle.complete) return panel.close();
    puzzle.advance();
    status.textContent = '';
    refresh();
    buttons[0].focus();
  };
  function keyDown(e: KeyboardEvent) {
    const key = e.code.match(/^(?:Digit|Numpad)([1-3])$/);
    if (!key || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
    e.preventDefault();
    choose(Number(key[1]) - 1);
  }
  panel.onclose = focus;
  const start = h('button', { class: 'roam-bus', onclick() {
    visit();
    puzzle = windowClues();
    waiting = true;
    photo.hidden = true;
    close.textContent = t('Close');
    hint.textContent = t('Hint');
    status.textContent = t('Loading the shopfront…');
    refresh();
    panel.showModal();
  } }, 'Find the odd window');

  // Use the rendered frontage, including the player's lighting. Only the
  // capture frame needs a wider field of view on a narrow phone.
  let crop = 1;
  let previousFov = 0;
  return {
    panel, start, keyDown,
    frame(camera: PerspectiveCamera, floor: number | undefined) {
      if (!panel.open || !waiting || floor === undefined) return;
      const lens = Math.max(2.18, 3.27 / camera.aspect);
      crop = 2.096 / lens;
      previousFov = camera.fov;
      camera.position.set(puzzleSpot.x, floor + 1.91, puzzleSpot.z);
      camera.rotation.set(0, puzzleSpot.yaw, 0, 'YXZ');
      camera.fov = MathUtils.radToDeg(2 * Math.atan(lens / (distance - 0.16)));
      camera.updateProjectionMatrix();
    },
    capture(source: HTMLCanvasElement, camera: PerspectiveCamera) {
      if (!previousFov) return;
      const h = source.height * crop, w = 1.5 * h;
      photo.getContext('2d')!.drawImage(source, (source.width - w) / 2, (source.height - h) / 2, w, h, 0, 0, 900, 600);
      camera.fov = previousFov;
      camera.updateProjectionMatrix();
      previousFov = 0;
      waiting = photo.hidden = false;
      status.textContent = '';
      refresh();
      buttons[0].focus();
    },
  };
}
