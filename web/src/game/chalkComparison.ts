import { h } from '../ui/dom.ts';
import type { ChalkRun, GateRecord } from './chalkRun.ts';
import type { Translate } from './navigationLanguage.ts';

// Only the current pair is shown. Leaving the motorcycle destroys the
// course, including this reference to the earlier tyre crossings.
export function chalkComparison(t: Translate, focus: () => void) {
  const values = () => Array.from({ length: 4 }, () => h('td', {}, '–'));
  const last = values(),
    current = values();
  let ticks: ((enabled: boolean) => void) | undefined;
  let visible = true;
  const toggle = h('button', {
    onclick() {
      visible = !visible;
      ticks?.(visible);
      label();
      // Return Space to the brake before the rider sets off again.
      focus();
    },
  });
  const reset = h('button', {
    onclick() {
      clear();
      focus();
    },
  });
  const panel = h(
    'div',
    { class: 'chalk-comparison', hidden: true },
    h(
      'table',
      { 'aria-label': 'Distance from target in centimetres' },
      h(
        'thead',
        {},
        h(
          'tr',
          {},
          ['cm', '1', '2', '3', 'Stop'].map((text) => h('th', { scope: 'col' }, text)),
        ),
      ),
      h(
        'tbody',
        {},
        h('tr', {}, h('th', { scope: 'row' }, 'Last ride'), last),
        h('tr', { 'aria-live': 'polite', 'aria-atomic': 'true' }, h('th', { scope: 'row' }, 'This ride'), current),
      ),
    ),
    h('div', {}, toggle, reset),
  );
  function label() {
    toggle.textContent = t(visible ? 'Hide marks' : 'Show marks');
    reset.textContent = t('Reset comparison');
  }
  function clear() {
    ticks?.(false);
    ticks = undefined;
    if (!panel.hidden) {
      panel.hidden = true;
      for (const cell of [...last, ...current]) cell.textContent = '–';
    }
  }
  let count = 0,
    stopped = false;
  return {
    panel,
    refresh: label,
    clear,
    start(record: GateRecord, show: (enabled: boolean) => void) {
      ticks = show;
      visible = true;
      count = 0;
      stopped = false;
      for (const [i, n] of [...record.offsets, record.stop].entries()) {
        last[i].textContent = String(Math.abs(n));
        current[i].textContent = '–';
      }
      label();
      panel.hidden = false;
    },
    update(run: ChalkRun) {
      if (!ticks) return;
      while (count < run.offsets.length) {
        current[count].textContent = String(Math.abs(run.offsets[count]));
        count++;
      }
      if (run.result && !stopped) {
        stopped = true;
        current[3].textContent = String(Math.abs(run.result.cm));
      }
    },
  };
}
