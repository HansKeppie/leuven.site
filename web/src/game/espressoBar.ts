import type { PerspectiveCamera } from 'three';
import { coffeeHouse, coffeePlan } from '../../../shared/madmum.ts';
import { h } from '../ui/dom.ts';
import type { Translate } from './navigationLanguage.ts';
import { Espresso, atMachine } from './espresso.ts';
import type { GameAudio } from './audio.ts';
import { EspressoSound, pumpBeat, pressure } from './espressoSound.ts';
import './espressoBar.css';

const notes = {
  short: 'Too little in the cup. Let it run longer.',
  fast: 'The water ran through too fast. Try a finer grind.',
  slow: 'The flow was too slow. Try a coarser grind.',
  long: 'Too much in the cup. Stop the pump sooner.',
  balanced: 'Balanced shot. Ready to serve!',
};

export function espressoBar(t: Translate, pause: () => void, focus: () => void, audio: GameAudio) {
  const game = new Espresso();
  const sound = new EspressoSound();
  let session = 0;
  function reset() {
    session++;
    game.reset();
    sound.stop();
  }
  // An early tap can precede the output device. Keep the gesture only
  // while the same shot is still open, even on an immediate return.
  function effect(run: (out: GainNode, height: number) => void) {
    const token = session;
    const play = () => {
      const output = audio.effectsOutput;
      if (token === session && panel.open && floor !== undefined && output) run(output, floor);
    };
    if (audio.effectsOutput) play();
    else if (!audio.muted && audio.levels.effects)
      void audio
        .unlock(true)
        .then(play)
        .catch(() => {});
  }
  function adjust(delta: number) {
    const before = game.grind;
    game.adjust(delta);
    const setting = game.grind;
    if (setting !== before) effect((out, height) => sound.grind(out, height, setting));
  }
  function playByEar(example: boolean) {
    session++;
    sound.stop();
    if (example) game.listen();
    else game.copy();
  }
  function step() {
    game.step();
    const seconds = game.seconds;
    effect((out, height) => sound.pulse(out, height, seconds));
  }
  let floor: number | undefined;
  const start = h('button', { class: 'espresso-start', hidden: true, onclick: open });
  let above = false;
  const angle = h('button', { class: 'shot-angle', onclick: () => setAngle(!above) });
  function setAngle(value: boolean) {
    above = value;
    angle.textContent = t(above ? 'Side view' : 'From above') + ' (V)';
  }
  const exit = h('button', { onclick: () => panel.close() });
  const title = h('strong', { id: 'espresso-title' });
  const grind = h('b', {}),
    mass = h('b', {}),
    timer = h('b', {});
  const scale = h('div', { class: 'shot-meter' }, h('i', {}));
  const pulse = h(
    'div',
    { class: 'shot-pulse', 'aria-hidden': 'true' },
    ...[0.26, 0.48, 0.74, 0.36, 0.83, 1, 0.6, 0.93, 0.46, 0.74, 0.42, 0.29].map((level) =>
      h('i', { style: 'height:' + Math.round(100 * level) + '%' }),
    ),
  );
  const controls = h('div', { class: 'shot-controls' });
  const hint = h('p', { 'aria-live': 'polite' });
  const recipe = h('div', { class: 'shot-recipe' });
  const numbers = h('div', { class: 'shot-readings' }, grind, mass, timer);
  const panel = h(
    'dialog',
    {
      class: 'espresso-bar',
      'aria-labelledby': title.id,
      onclose: () => {
        if (!panel.open) {
          reset();
          focus();
        }
      },
    },
    h('header', {}, h('div', {}, h('small', {}, 'MADMUM  /  38'), title), angle, exit),
    h('section', {}, recipe, numbers, scale, pulse, hint, controls),
  );
  function open() {
    if (floor === undefined || panel.open || start.hidden) return;
    pause();
    reset();
    void audio.unlock(true).catch(() => {});
    setAngle(false);
    exit.textContent = t('Close');
    panel.showModal();
    render();
  }
  function button(label: string, index: number, run: () => void) {
    return h(
      'button',
      {
        'aria-label': t(label),
        onclick: () => {
          const stage = game.stage;
          run();
          if (stage !== game.stage) render();
          else describe();
        },
      },
      h('kbd', {}, String(index)),
      t(label),
    );
  }
  function render() {
    const ready = game.stage === 'ready',
      pour = game.stage === 'pour';
    const ear = game.byEar;
    const hidden = !!ear && pour;
    recipe.textContent = ear ? t('Example') + ' · 36 g' : t('Target') + '   34–38 g  ·  26–30 s';
    numbers.hidden = scale.hidden = hidden;
    pulse.hidden = !hidden;
    if (hidden) {
      mass.textContent = timer.textContent = '';
      scale.style.removeProperty('--shot');
    }
    let name: string;
    if (ear === 'example') name = pour ? 'Listen to the pump' : 'Your turn';
    else if (ear === 'copy') name = pour ? 'Pour by ear' : 'Your result';
    else if (ready) name = 'Dial in the espresso';
    else if (pour) name = game.practice ? 'Practice' : 'Pouring';
    else name = 'Your espresso';
    title.textContent = t(name);
    if (ready)
      controls.replaceChildren(
        button('Start pump', 1, () => game.start(false)),
        button('Practice', 2, () => game.start(true)),
        button('Finer', 3, () => adjust(-1)),
        button('Coarser', 4, () => adjust(1)),
      );
    else if (ear && !pour) {
      controls.replaceChildren(
        button(ear === 'example' ? 'My turn' : 'Try again', 1, () => playByEar(false)),
        button('Replay example', 2, () => playByEar(true)),
        button('Back to scale', 3, reset),
      );
    } else if (ear === 'example') controls.replaceChildren(button('Back to scale', 1, reset));
    else if (pour) {
      controls.replaceChildren(button('Stop pump', 1, () => game.stop()));
      if (game.practice) controls.append(button('Add 4 s', 2, step));
    } else
      controls.replaceChildren(
        button('Next shot', 1, reset),
        button('By ear', 2, () => playByEar(true)),
      );
    controls.querySelector('button')?.focus({ preventScroll: true });
    describe();
  }
  function describe(reduced = false) {
    if (game.byEar && game.stage === 'pour') {
      const beat = reduced ? 0 : pumpBeat(game.grams);
      const load = 0.12 + 0.27 * pressure(game.seconds) + (0.31 * game.grams) / 50;
      pulse.style.setProperty('--beat', (load + 0.3 * beat).toFixed(3));
      const text = t(
        game.byEar === 'example'
          ? 'Remember the rising pitch or watch the pulse. The example stops on its own.'
          : 'Stop when the pump sounds or looks like the example.',
      );
      if (hint.textContent !== text) hint.textContent = text;
      return;
    }
    const setting = t('Grind') + ' ' + game.grind;
    if (grind.textContent !== setting) grind.textContent = setting;
    const g = game.weight,
      s = game.timer;
    const grams = g.toFixed(1) + ' g',
      seconds = s.toFixed(1) + ' s';
    if (mass.textContent !== grams) {
      mass.textContent = grams;
      scale.style.setProperty('--shot', String(g / 50));
    }
    if (timer.textContent !== seconds) timer.textContent = seconds;
    mass.classList.toggle('on-mark', g >= 34 && g <= 38);
    timer.classList.toggle('on-mark', !game.byEar && s >= 26 && s <= 30);
    let note: string;
    if (game.byEar === 'example') {
      hint.textContent = t('Same grind, no scale. Stop within 2 g of the example.');
      return;
    }
    if (game.byEar === 'copy') {
      const diff = game.difference;
      const feedback = Math.abs(diff) <= 2 ? 'Matched!' : diff < 0 ? 'Hold a little longer.' : 'Stop a little sooner.';
      hint.textContent =
        diff === 0
          ? t('Exact match!')
          : t(feedback) + ' ' + Math.abs(diff).toFixed(1) + ' g ' + t(diff < 0 ? 'under' : 'over');
      return;
    }
    if (game.stage === 'ready') {
      const buttons = controls.querySelectorAll('button');
      buttons[2].disabled = game.grind === 1;
      buttons[3].disabled = game.grind === 9;
      note = 'Finer slows the pour. Live time runs at 4×. Choose practice to advance by hand.';
    } else if (game.stage === 'taste') note = notes[game.result];
    else if (g >= 34 && g <= 38) note = 'On the mark. Stop the pump!';
    else if (g > 38) note = 'Past the mark. Stop the pump!';
    else if (game.practice) note = 'Add four seconds at a time. Stop at the mark.';
    else note = s < 4 ? 'Wetting the grounds…' : 'Watch the weight. Stop at the mark.';
    const text = t(note);
    if (hint.textContent !== text) hint.textContent = text;
  }
  return {
    start,
    panel,
    game,
    key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      if (e.code === 'KeyV') angle.click();
      if (e.code === 'KeyE') panel.close();
      const n = Number(e.code.replace(/^(Digit|Numpad)/, ''));
      if (n > 0 && n <= 4) controls.querySelectorAll('button')[n - 1]?.click();
    },
    update(p: { u: number; d: number; height: number } | undefined) {
      floor = p && atMachine(p) ? p.height : undefined;
      const hidden = floor === undefined;
      if (hidden !== start.hidden) start.hidden = hidden;
      if (hidden) {
        if (panel.open) {
          reset();
          panel.close();
        }
        return;
      }
      const label = t('Dial in the espresso') + ' (F)';
      if (start.textContent !== label) start.textContent = label;
    },
    frame(cam: PerspectiveCamera, dt: number, reduced: boolean) {
      if (floor === undefined) return;
      if (game.stage === 'pour' && !game.practice && dt > 0) {
        game.advance(dt);
        if (game.stage === 'pour') describe(reduced);
        else render();
      }
      sound.update(audio.effectsOutput, floor, game, dt, reduced);
      const group = coffeePlan.machine + coffeePlan.group;
      const depth = above
        ? Math.min(0.37, Math.max(0.194, 0.144 / cam.aspect))
        : Math.min(0.665, Math.max(0.382, 0.237 / cam.aspect));
      const pitch = above ? 0.76 : 0.41;
      const eye = coffeeHouse.at(group, coffeePlan.counter - coffeePlan.tray - depth * Math.cos(pitch), Math.PI);
      cam.position.set(eye.x, floor + coffeePlan.worktop + 0.14 + Math.sin(pitch) * depth, eye.z);
      cam.rotation.set(-pitch, eye.yaw, 0, 'YXZ');
      return depth;
    },
    dispose() {
      reset();
      if (panel.open) panel.close();
    },
  };
}
