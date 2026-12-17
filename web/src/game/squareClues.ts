import { clearPath, type Point, type WalkGrid } from '../../../shared/game.ts';
import { h, svg } from '../ui/dom.ts';
import type { Marker } from './guide.ts';
import type { Translate } from './navigationLanguage.ts';

export const squareStart = { x: 1032, z: -141, yaw: .98 };
const clues = [
  {
    pin: { x: 1019, z: -161, radius: 0, name: 'Martelarenmonument' },
    text: 'Find the tall stone column with a ring of figures.',
    path: 'M2 22h20M4 22v-4h16v4M7 18v-5h10v5M6 13h12M10 13l1-10h2l1 10M10 3h4M10 15v1M14 15v1',
  },
  {
    pin: { x: 1010, z: -204, radius: 0, name: 'De Lijn' },
    text: 'Look for two long rows of windows in red brick beside the buses.',
    path: 'M2 21V8l2-4h16l2 4v13H2ZM2 8h20M2 17h20M5 11h1m3 0h1m4 0h1m3 0h1M5 14h1m3 0h1m4 0h1m3 0h1M8 17v4m8-4v4',
  },
  {
    pin: { x: 1055, z: -169, radius: 0, name: 'Station Leuven' },
    text: 'Stand beneath the clock above the central arch.',
    path: 'M2 22V10h4V5l6-3 6 3v5h4v12H2ZM9 22v-5a3 3 0 0 1 6 0v5M6 10v12m12-12v12M15 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M12 6.5V8l1 1',
  },
];

export class SquareWalk {
  index = -1;
  hinted = false;
  hints = 0;
  get clue() { return clues[this.index]; }
  get pin() { return this.hinted ? this.clue?.pin : undefined; }
  start() {
    this.index = 0;
    this.hints = 0;
    this.hinted = false;
  }
  stop() {
    this.index = -1;
    this.hinted = false;
  }
  route() {
    if (!this.clue || this.hinted) return;
    this.hinted = true;
    this.hints++;
    return this.pin;
  }
  advance(nav: WalkGrid, person: Point, onFoot: boolean, marker?: Marker) {
    if (!this.clue) return;
    if (!onFoot || marker !== this.pin) {
      this.stop();
      return 'cancelled';
    }
    const { x, z } = person;
    // The column has a wide triangular plinth. Count any approach around
    // it, without requiring the player to stand at one particular corner.
    const goal = this.clue.pin;
    if (this.index === 0) {
      if (Math.hypot(x - 1010.74, z + 155.52) > 11.6) return;
    } else if (Math.hypot(x - goal.x, z - goal.z) > (this.index === 1 ? 8 : 4) || !clearPath(nav, person, goal)) return;
    this.hinted = false;
    this.index++;
    if (this.clue) return 'found';
    this.stop();
    return 'complete';
  }
}

export function squareClues(t: Translate, open: () => void, begin: () => void,
  mark: (pin?: Marker) => void, focus: () => void) {
  const walk = new SquareWalk();
  const start = h('button', { class: 'roam-bus' }, 'Find three landmarks');
  const title = h('h2', { id: 'square-title' });
  const note = h('p');
  const accept = h('button', { class: 'roam-action' });
  const close = h('button', { onclick: () => panel.close() });
  const panel = h('dialog', { class: 'circuit-menu', 'aria-labelledby': title.id, onclose: focus },
    title, note, h('footer', {}, accept, close));
  const clue = h('div', { class: 'square-clue', role: 'status' });
  const hint = h('button', { class: 'bus-cancel', onclick() {
    mark(walk.route());
    hint.hidden = true;
    focus();
  } });
  const quit = h('button', { class: 'bus-cancel', onclick() {
    cancel();
    focus();
  } });
  const details = h('div', { id: 'square-details' }, clue, hint, quit);
  const number = h('b');
  const toggle = h('button', { class: 'clue-tab', 'aria-controls': details.id,
    onclick: () => fold(!details.hidden) }, number, svg('M5 15l7-7 7 7', 19));
  const card = h('section', { class: 'square-walk', hidden: true }, toggle, details);
  function fold(folded: boolean) {
    details.hidden = folded;
    number.hidden = !folded;
    card.classList.toggle('folded', folded);
    toggle.setAttribute('aria-expanded', String(!folded));
    toggle.setAttribute('aria-label', t(folded ? 'Show clue' : 'Hide clue') + ' ' + number.textContent);
  }
  function show(complete: boolean) {
    open();
    title.textContent = t(complete ? 'All three landmarks found!' : 'Find three landmarks');
    note.textContent = complete ? t('Gold routes used') + ' · ' + walk.hints + ' / 3' :
      t('Walk around Martelarenplein. Match each sketch to a landmark. Ask for the gold route whenever you need it.');
    accept.textContent = t(complete ? 'Play again' : 'Start the walk');
    close.textContent = t(complete ? 'Back to street' : 'Cancel');
    panel.showModal();
  }
  function refresh() {
    card.hidden = !walk.clue;
    if (card.hidden) return;
    const label = (walk.index + 1) + ' / 3';
    number.textContent = label;
    fold(false);
    clue.replaceChildren(svg(walk.clue.path, 39),
      h('div', {}, h('b', {}, label), '  ', t(walk.clue.text)));
    hint.hidden = walk.hinted;
    hint.textContent = t('Show gold route');
    quit.textContent = t('Cancel');
  }
  function cancel() {
    if (walk.pin) mark();
    walk.stop();
    card.hidden = true;
  }
  start.onclick = () => show(false);
  accept.onclick = () => {
    panel.close();
    begin();
    walk.start();
    refresh();
  };
  return {
    panel, card, start, walk,
    cancel,
    update(nav: WalkGrid, person: Point, onFoot: boolean, marker?: Marker) {
      if (!walk.clue) return;
      const previous = walk.pin;
      const result = walk.advance(nav, person, onFoot, marker);
      if (!result) return;
      if (previous && previous === marker) mark();
      refresh();
      if (result === 'complete') show(true);
    },
  };
}
