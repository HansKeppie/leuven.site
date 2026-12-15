import { h } from '../ui/dom.ts';

const key = 'leuven.keyboard.layout';
export const notes = 'awsedftgyhujk';

// Walking and the secondary action already use KeyboardEvent.code. Keep
// their physical positions together, including the row of piano keys.
export function layoutLabels(azerty: boolean, override: Record<string, string> = {}) {
  const movement = azerty ? 'ZQSD' : 'WASD';
  const action = azerty ? 'W' : 'Z';
  const labels: Record<string, string> = { WASD: movement, A: movement[1], W: movement[0], Z: action, ...override };
  return {
    movement,
    action,
    instrument: azerty ? 'qz' + notes.slice(2) : notes,
    help: (text: string) => text.replace(/\b(WASD|[AWZEV]|Space)\b/g, (k) => labels[k] ?? k),
    prompt: (text: string) => text.replace(/\(([EZ])\)$/, (_, k) => '(' + (labels[k] ?? k) + ')'),
  };
}

export function keyboardLayout(reset: () => void) {
  const selector = h(
    'select',
    { 'aria-label': 'Keyboard layout' },
    h('option', { value: 'qwerty' }, 'QWERTY · WASD'),
    h('option', { value: 'azerty' }, 'Belgian AZERTY · ZQSD'),
  );
  try {
    if (localStorage.getItem(key) === 'azerty') selector.value = 'azerty';
  } catch {
    /* Use the default. */
  }
  let labels = layoutLabels(selector.value === 'azerty');
  selector.onchange = () => {
    reset();
    labels = layoutLabels(selector.value === 'azerty');
    try {
      localStorage.setItem(key, selector.value);
    } catch {
      /* Keep the choice in this session. */
    }
  };
  return {
    selector,
    get labels() {
      return labels;
    },
    explore: (code: string) => code === 'KeyM' || (selector.value === 'azerty' && code === 'Semicolon'),
  };
}
