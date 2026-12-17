import { h } from '../ui/dom.ts';

// Limit deletion to the selected activity. The two postcard formats can restore one another.
const categories = [
  ['Picture quiz', 'pictureQuiz'],
  ['Penalties', 'denDreef'],
  ['Flight rings', 'ladeuzeFlight'],
  ['Boat course', 'vaartkom'],
  ['Jacket', 'jacket'],
  ['Organ recording', 'contius'],
  ['Postcard walk', 'postcards.v1', 'postcards'],
  ['Dijle photo walk', 'dijle.v1'],
  ['Shopfront photo walk', 'shopfronts.v1'],
  ['Exhibition', 'exhibition'],
  ['Butterflies', 'vlinders'],
  ['Dinner', 'dinner'],
  ['Shop stamps', 'stamps'],
  ['Visited places', 'visited'],
] as const;

function describe(key: string, value: string) {
  if (key === 'jacket') return 'Jacket colour saved';
  try {
    const data = JSON.parse(value);
    if (Array.isArray(data)) return key === 'contius' ? 'Notes saved · ' + data.length : 'Items saved · ' + data.length;
    if (Number.isFinite(data))
      return key === 'vaartkom' ? 'Best time · ' + data.toFixed(2) + ' s' : 'Best score · ' + data;
  } catch {
    // A damaged record can still be removed without displaying its contents.
  }
  return 'Unreadable save';
}

export function localProgress(settings: HTMLDetailsElement) {
  const selector = h(
    'select',
    { 'aria-label': 'Saved activity' },
    categories.map(([label, key]) => h('option', { value: key }, label)),
  );
  const status = h('span', { role: 'status' });
  const clear = h('button', { disabled: true }, 'Clear this activity');
  const cancel = h('button', {}, 'Cancel');
  const confirm = h('button', {}, 'Clear and reload');
  const pending = h('div', { hidden: true }, cancel, confirm);
  const panel = h(
    'details',
    { class: 'local-progress' },
    h('summary', {}, 'Saved progress'),
    h(
      'div',
      {},
      'Progress and settings stay in this browser. Manage your saved position in Explore.',
      selector,
      status,
      clear,
      pending,
    ),
  );
  const category = () => categories[selector.selectedIndex];
  function inspect() {
    pending.hidden = true;
    clear.hidden = false;
    clear.disabled = true;
    try {
      const [, key, ...other] = category();
      const value = [key, ...other].map((k) => localStorage.getItem('leuven.' + k)).find((v) => v !== null);
      clear.disabled = value === undefined;
      status.textContent = value === undefined ? 'Nothing saved' : describe(key, value);
    } catch {
      status.textContent = 'Browser storage is unavailable. You can still play.';
    }
  }
  panel.ontoggle = inspect;
  settings.addEventListener('toggle', inspect);
  selector.onchange = inspect;
  clear.onclick = () => {
    status.textContent = 'Clear ' + category()[0] + '? Reloading ends your current activity and discards unsaved work.';
    clear.hidden = true;
    pending.hidden = false;
    cancel.focus();
  };
  cancel.onclick = () => {
    inspect();
    (clear.disabled ? selector : clear).focus();
  };
  confirm.onclick = () => {
    if (pending.hidden) return;
    try {
      for (const key of category().slice(1)) localStorage.removeItem('leuven.' + key);
    } catch {
      inspect();
      status.textContent = 'Could not clear this activity. Check browser storage permissions.';
      selector.focus();
      return;
    }
    // Restart so loaded scores and collections cannot write the removed entries back.
    location.reload();
  };
  return panel;
}
