import { layoutLabels } from './keyboardLayout.ts';
import { h } from '../ui/dom.ts';

const initial = { interact: 'KeyE', secondary: 'KeyZ', jump: 'Space', camera: 'KeyV' };
type Action = keyof typeof initial;
type Bindings = Record<Action, string>;
const actions = Object.keys(initial) as Action[];
const titles = { interact: 'Interact', secondary: 'Secondary action', jump: 'Jump, lift or brake', camera: 'Camera' };
const key = 'leuven.bindings.v1';
const assignable = ['Space', ...'EGIJKNOQUVXYZ'.split('').map((l) => 'Key' + l)];

export function readBindings(saved: unknown): Bindings {
  if (saved && typeof saved === 'object') {
    const pairs = actions.map((action) => [action, (saved as Bindings)[action]]);
    const codes = pairs.map(([, code]) => code);
    if (codes.every((code) => assignable.includes(code)) && new Set(codes).size === actions.length)
      return Object.fromEntries(pairs) as Bindings;
  }
  return { ...initial };
}

export function codeLabel(code: string, azerty: boolean) {
  if (code === 'Space') return 'Space';
  if (azerty && code === 'KeyZ') return 'W';
  if (azerty && code === 'KeyQ') return 'A';
  return code.substring(3);
}

export function actionKeys(reset: () => void, layout: HTMLSelectElement) {
  const azerty = () => layout.value === 'azerty';
  let labels = layoutLabels(azerty());
  let bindings = { ...initial };
  try {
    bindings = readBindings(JSON.parse(localStorage.getItem(key) || 'null'));
  } catch {
    /* Defaults. */
  }
  const status = h('small', { role: 'status' });
  const elements = actions.map((action) => {
    const selector = h('select', { 'aria-label': titles[action] + ' key' });
    selector.onchange = () => {
      const conflict = actions.find((a) => a !== action && bindings[a] === selector.value);
      if (conflict) {
        selector.value = bindings[action];
        status.textContent = 'Already used for ' + titles[conflict].toLowerCase() + '. Choose another key.';
        return;
      }
      bindings[action] = selector.value;
      persist();
    };
    return { action, selector, label: h('label', {}, titles[action], selector) };
  });
  const button = h(
    'button',
    {
      onclick: () => {
        bindings = { ...initial };
        persist();
      },
    },
    'Reset action keys',
  );
  const element = h(
    'details',
    { class: 'action-keys' },
    h('summary', {}, 'Action keys'),
    ...elements.map((e) => e.label),
    button,
    status,
  );
  const label = (a: Action) => codeLabel(bindings[a], azerty());
  function refresh() {
    labels = layoutLabels(azerty(), {
      E: label('interact'),
      Z: label('secondary'),
      Space: label('jump'),
      V: label('camera'),
    });
    status.textContent = '';
    for (const { action, selector } of elements) {
      selector.replaceChildren(...assignable.map((code) => h('option', { value: code }, codeLabel(code, azerty()))));
      selector.value = bindings[action];
    }
  }
  function persist() {
    reset();
    refresh();
    try {
      localStorage.setItem(key, JSON.stringify(bindings));
      status.textContent = 'Action keys saved.';
    } catch {
      status.textContent = 'Using these keys for this visit.';
    }
  }
  layout.addEventListener('change', refresh);
  refresh();
  return {
    element,
    label,
    get labels() {
      return labels;
    },
    jumpHeld: (keys: Set<string>) => keys.has(bindings.jump),
    matches: (action: Action, code: string) => bindings[action] === code,
  };
}
