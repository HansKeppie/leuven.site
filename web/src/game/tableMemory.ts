import { MathUtils, type PerspectiveCamera } from 'three';
import { filosofia, frontPoint } from '../../../shared/fittedFronts.ts';
import { h } from '../ui/dom.ts';
import type { Translate } from './navigationLanguage.ts';
import { tableStudy } from './restaurantWindow.ts';

export const diningSpot = { ...frontPoint(filosofia, 1.46, 2.2), yaw: filosofia.yaw };
const tables = [-1.78, 1.46, 3.08];
const items = ['Plate', 'Bottle', 'Glass'] as const;

export function tableRound(random = Math.random) {
  const order = [0, 1, 2];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  let index = 0, solved = false;
  const misses = new Set<number>();
  return {
    get index() { return index; },
    get missing() { return order[index]; },
    get last() { return index === tables.length - 1; },
    get solved() { return solved; },
    missed: (i: number) => misses.has(i),
    guess(i: number) {
      if (solved || !items[i]) return;
      if (i === order[index]) solved = true;
      else misses.add(i);
    },
    advance() {
      if (!solved || this.last) return;
      index++;
      solved = false;
      misses.clear();
    },
  };
}

export function tableMemory(t: Translate, visit: () => void, focus: () => void) {
  let round = tableRound();
  let phase: 'intro' | 'loading' | 'study' | 'ask' | 'solved' = 'intro';
  let timed = false, deadline = 0;
  const close = h('button', { onclick: () => panel.close() });
  const title = h('h2', { id: 'memory-title' });
  const place = h('span');
  const status = h('p', { role: 'status' });
  const original = h('canvas', { width: 900, height: 450 });
  const changed = h('canvas', { width: 900, height: 450 });
  const count = h('progress', { max: 5000 });
  const answers = items.map((_, i) => h('button', { onclick: () => guess(i) }));
  const choices = h('div', { class: 'table-answers' }, answers);
  const primary = h('button', { class: 'roam-action' }), secondary = h('button');
  const panel = h('dialog', { class: 'window-puzzle table-memory', 'aria-labelledby': title.id, onclose: focus },
    h('header', {}, place, close), title, original, changed, count, choices, status,
    h('footer', {}, secondary, primary));

  function display() {
    const intro = phase === 'intro', study = phase === 'study', ask = phase === 'ask';
    const won = phase === 'solved';
    place.textContent = 'La Filosofia · ' + (intro ? 'Parkstraat 2' : (round.index + 1) + ' / 3');
    title.textContent = t(intro ? 'What went missing?' : ask ? 'What disappeared?' :
      won ? 'Table restored!' : 'Remember the table');
    original.hidden = !study && !won;
    changed.hidden = choices.hidden = !ask;
    count.hidden = !study || !timed;
    primary.hidden = !intro && !study && !won;
    secondary.hidden = !intro && !(won && round.last);
    primary.textContent = t(intro ? '5 seconds' : study ? 'Ready' : round.last ? 'Back to street' : 'Next table');
    secondary.textContent = t(intro ? 'No timer' : 'Play again');
    answers.forEach((b, i) => {
      b.disabled = round.missed(i);
      b.replaceChildren(h('kbd', { 'aria-hidden': 'true' }, b.disabled ? '×' : String(i+1)), t(items[i]));
      b.setAttribute('aria-label', t(items[i]));
    });
    status.textContent = intro ? t('Study three tables. One item will disappear from each. Can you spot it?') :
      phase === 'loading' ? t('Loading the shopfront…') :
      won ? '✓ ' + t(items[round.missing]) : ask && answers.some(b => b.disabled) ? t('Try again') : '';
    if (ask) answers.find(b => !b.disabled)?.focus();
    else if (!primary.hidden) primary.focus();
  }
  function guess(i: number) {
    if (phase !== 'ask' || answers[i].disabled) return;
    round.guess(i);
    if (round.solved) phase = 'solved';
    display();
  }
  function load() {
    target = original;
    phase = 'loading';
    display();
  }
  function intro() {
    round = tableRound();
    phase = 'intro';
    close.textContent = t('Close');
    display();
  }
  secondary.onclick = () => {
    if (phase === 'solved') return intro();
    timed = false;
    load();
  };
  primary.onclick = () => {
    if (phase === 'intro') {
      timed = true;
      load();
    } else if (phase === 'study') {
      phase = 'ask';
      display();
    } else if (phase === 'solved') {
      if (round.last) return panel.close();
      round.advance();
      load();
    }
  };
  const start = h('button', { class: 'roam-bus', onclick() {
    visit();
    panel.showModal();
    intro();
  } }, 'What went missing?');

  // Capture two consecutive frames with the same lens and lighting. Restore
  // the glass immediately so a paused or closed game never changes the street.
  let previousFov = 0, crop = 1;
  let target = original;
  return {
    start, panel,
    keyDown(e: KeyboardEvent) {
      const match = e.code.match(/^(?:Digit|Numpad)([1-3])$/);
      if (!match || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      e.preventDefault();
      guess(Number(match[1]) - 1);
    },
    frame(camera: PerspectiveCamera, floor: number | undefined) {
      if (phase === 'study' && timed) {
        count.value = Math.max(0, deadline - performance.now());
        if (!count.value) {
          phase = 'ask';
          display();
        }
      }
      if (phase !== 'loading' || floor === undefined) return;
      const angle = .12 * (round.index - 1);
      const spot = frontPoint(filosofia, tables[round.index] + 1.63 * Math.sin(angle), .87);
      const lens = Math.max(.22, .44 / camera.aspect);
      crop = .22 / lens;
      previousFov = camera.fov;
      camera.position.set(spot.x, floor + 1.69, spot.z);
      camera.rotation.set(-.34, filosofia.yaw + angle, 0, 'YXZ');
      camera.fov = MathUtils.radToDeg(2 * Math.atan(lens));
      camera.updateProjectionMatrix();
      tableStudy.value = target === original ? -1 : round.missing + 1;
    },
    capture(source: HTMLCanvasElement, camera: PerspectiveCamera) {
      if (!previousFov) return;
      tableStudy.value = 0;
      camera.fov = previousFov;
      camera.updateProjectionMatrix();
      previousFov = 0;
      const h = source.height * crop, w = 2 * h;
      target.getContext('2d')!.drawImage(source, (source.width-w)/2, (source.height-h)/2, w, h, 0, 0, 900, 450);
      if (target === original) {
        target = changed;
        return;
      }
      target = original;
      deadline = performance.now() + 5000;
      count.value = 5000;
      count.setAttribute('aria-label', t('5 seconds'));
      phase = 'study';
      display();
    },
  };
}
