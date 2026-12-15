import { h } from '../ui/dom.ts';

const key = 'leuven.look.v1';
export function lookSettings() {
  const scale = h('input', { type: 'range', min: 25, max: 250, step: 5, value: 100, 'aria-label': 'Look sensitivity' });
  const invert = h('input', { type: 'checkbox' });
  const percent = h('output');
  try {
    const saved = JSON.parse(localStorage.getItem(key) || '{}');
    if (Number.isFinite(saved?.sensitivity) && saved.sensitivity >= 25 && saved.sensitivity <= 250)
      scale.valueAsNumber = saved.sensitivity;
    invert.checked = saved?.invert === true;
  } catch {
    /* Defaults also work when storage is disabled. */
  }
  function display() {
    percent.value = scale.value + '%';
    scale.setAttribute('aria-valuetext', percent.value);
  }
  display();
  scale.oninput = invert.onchange = () => {
    display();
    try {
      localStorage.setItem(key, JSON.stringify({ sensitivity: scale.valueAsNumber, invert: invert.checked }));
    } catch {
      /* Session only. */
    }
  };
  const element = h(
    'details',
    { class: 'look-settings' },
    h('summary', {}, 'Camera'),
    h('label', {}, 'Look sensitivity', percent, scale),
    h('label', {}, invert, 'Invert vertical look'),
  );
  return {
    element,
    get horizontal() {
      return (scale.valueAsNumber * 0.004) / 100;
    },
    get vertical() {
      return (scale.valueAsNumber * (invert.checked ? -0.0036 : 0.0036)) / 100;
    },
  };
}
