import type { PerspectiveCamera } from 'three';
import { pizzeria } from '../../../shared/baracca.ts';
import { h } from '../ui/dom.ts';
import type { Translate } from './navigationLanguage.ts';
import { Pizza, crust, hearth, atOven } from './pizza.ts';
import './pizzaOven.css';

export function pizzaOven(t: Translate, pause: () => void, focus: () => void, scrape: (height: number) => void) {
  const game = new Pizza();
  let floor: number | undefined;
  const start = h('button', { hidden: true, onclick: open });
  const exit = h('button', { onclick: () => panel.close() });
  const title = h('strong', { id: 'pizza-title' });
  const far = h('span', {}),
    near = h('span', {});
  const edges = h('div', { class: 'crust' }, far, near);
  const help = h('p', { 'aria-live': 'polite' });
  const controls = h('div', { class: 'oven-controls' });
  const panel = h(
    'dialog',
    {
      class: 'pizza-oven',
      'aria-labelledby': title.id,
      onclose: () => {
        game.reset();
        focus();
      },
    },
    h('header', {}, h('div', {}, h('small', {}, 'BARACCA'), title), exit),
    h('section', {}, edges, help, controls),
  );
  function open() {
    if (floor === undefined || panel.open || start.hidden) return;
    pause();
    game.reset();
    exit.textContent = t('Close');
    panel.showModal();
    render();
  }
  function action(label: string, run: () => void, index: number) {
    const button = h(
      'button',
      {
        'aria-label': t(label),
        onclick: () => {
          const previous = game.stage;
          run();
          if (previous !== game.stage) render();
          else describe();
        },
      },
      h('kbd', {}, String(index)),
      t(label),
    );
    return button;
  }
  function render() {
    const choosing = game.stage === 'choose',
      finished = game.stage === 'serve';
    title.textContent = t(
      choosing ? 'Bake a pizza' : finished ? 'Out of the oven' : game.practice ? 'Practice' : 'Wood fire',
    );
    edges.hidden = choosing;
    if (choosing) {
      controls.replaceChildren(
        action('Slide it in', () => game.start(false), 1),
        action('Practice', () => game.start(true), 2),
      );
    } else if (finished) {
      controls.replaceChildren(action('New pizza', () => game.reset(), 1));
    } else if (game.stage === 'bake') {
      controls.replaceChildren(
        action('Turn pizza', () => game.turn(), 1),
        action(
          'Pull it out',
          () => {
            if (game.stage !== 'bake' || floor === undefined) return;
            game.pull();
            scrape(floor);
          },
          2,
        ),
      );
      if (game.practice) controls.append(action('Add heat', () => game.addHeat(), 3));
    }
    const locked = !choosing && !finished && game.stage !== 'bake';
    for (const button of controls.querySelectorAll('button')) button.disabled = locked;
    if (!locked) controls.querySelector('button')?.focus({ preventScroll: true });
    describe();
  }
  function edge(node: HTMLElement, name: string, amount: number) {
    const state = crust(amount);
    const label = t(name) + ' · ' + t(state);
    if (node.textContent !== label) {
      node.dataset.crust = state;
      node.textContent = label;
    }
  }
  function describe() {
    edge(far, 'By the fire', game.far);
    edge(near, 'Near edge', game.near);
    let note: string;
    if (game.stage === 'choose') note = 'The fire browns the far edge first. In practice you add the heat yourself.';
    else if (game.stage === 'serve')
      note =
        game.result === 'Pale'
          ? 'Still pale. Give both edges more heat.'
          : game.result === 'Scorched'
            ? 'One edge burned. Turn it sooner.'
            : 'Golden on both sides. Buon appetito!';
    else if (game.stage === 'turn') note = 'Turning the pizza…';
    else if (game.stage === 'pull') note = 'Coming out…';
    else if (game.result === 'Scorched') note = 'The crust is burning. Pull it out!';
    else if (game.result === 'Golden') note = 'Both edges are golden. Pull it out!';
    else if (crust(game.far) === 'Golden') note = 'Turn the golden edge away from the fire.';
    else note = game.practice ? 'Add heat until the far edge is golden.' : 'Watch the edge by the fire.';
    const label = t(note);
    if (help.textContent !== label) help.textContent = label;
  }
  return {
    start,
    panel,
    game,
    key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      const n = Number(e.code.replace(/^(Digit|Numpad)/, ''));
      if (n > 0 && n <= 3) controls.querySelectorAll('button')[n - 1]?.click();
    },
    update(p: { u: number; d: number; height: number } | undefined) {
      floor = p && atOven(p) ? p.height : undefined;
      const hidden = floor === undefined;
      if (start.hidden !== hidden) start.hidden = hidden;
      if (hidden) {
        if (panel.open) panel.close();
        return;
      }
      const label = t('Bake a pizza') + ' (F)';
      if (start.textContent !== label) start.textContent = label;
    },
    frame(cam: PerspectiveCamera, dt: number, reduced: boolean) {
      if (floor === undefined) return;
      const previous = game.stage;
      game.advance(dt, reduced);
      if (previous !== game.stage) render();
      else if (game.stage === 'bake' && !game.practice) describe();
      const depth = Math.min(0.91, Math.max(0.69, 0.39 / cam.aspect));
      const pitch = 0.69;
      const eye = pizzeria.at(hearth.x, hearth.z - 0.038 + depth * Math.cos(pitch));
      cam.position.set(eye.x, floor + 1.32 + Math.sin(pitch) * depth, eye.z);
      cam.rotation.set(-pitch, eye.yaw, 0, 'YXZ');
      return depth;
    },
  };
}
