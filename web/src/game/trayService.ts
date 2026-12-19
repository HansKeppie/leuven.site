import type { Scene, Vector2 } from 'three';
import type { Point } from '../../../shared/game.ts';
import { h } from '../ui/dom.ts';
import { benchPlace, BenchOrders, diners } from './benchOrders.ts';
import { chipTray } from './chipTray.ts';
import type { Translate } from './navigationLanguage.ts';

export function trayService(t: Translate, scene: Scene, servedTables: Vector2, focus: () => void) {
  let run: BenchOrders | undefined, tray: ReturnType<typeof chipTray> | undefined;
  let near: number | undefined,
    miss = false;
  const ticket = h('strong'),
    hint = h('span');
  const note = h(
    'div',
    { class: 'pepas-tray', hidden: true, role: 'status', 'aria-live': 'polite', 'aria-atomic': 'true' },
    ticket,
    hint,
  );
  const swap = h('button', {
    hidden: true,
    onclick() {
      run?.swap();
      miss = false;
      show();
      focus();
    },
  });
  const give = h('button', {
    hidden: true,
    onclick() {
      if (!run) return;
      if (run.finished) dispose();
      else if (near !== undefined) {
        miss = run.give(near) === 'wrong';
        show();
      }
      focus();
    },
  });
  function label(i: number) {
    const { symbol, name, shape } = diners[i];
    return symbol + ' ' + name + ' · ' + t(shape);
  }
  function show() {
    if (!run) return;
    const served = near !== undefined && run.done[near];
    const lead = run.finished
      ? t('Both orders delivered!')
      : label(run.side) + ' · ' + t(run.side ? 'Right side' : 'Left side');
    const detail = t(
      run.finished
        ? 'Enjoy your meal!'
        : miss
          ? 'Try the other side of the tray.'
          : served
            ? 'Go to the other table.'
            : near === undefined
              ? 'Walk to the tables under the red sign.'
              : 'Match the symbol on the table.',
    );
    if (ticket.textContent !== lead) ticket.textContent = lead;
    if (hint.textContent !== detail) hint.textContent = detail;
    note.hidden = false;
    swap.hidden = run.done.some(Boolean);
    const toggle = t('Switch sides (G)');
    if (swap.textContent !== toggle) swap.textContent = toggle;
    give.hidden = !run.finished && (near === undefined || !!served);
    const button = run.finished
      ? t('Finish shift (F)')
      : near !== undefined
        ? t('Serve') + ' ' + diners[near].name + ' (F)'
        : '';
    if (give.textContent !== button) give.textContent = button;
  }
  function dispose() {
    tray?.dispose();
    tray = undefined;
    run = undefined;
    near = undefined;
    note.hidden = swap.hidden = give.hidden = true;
    ticket.textContent = hint.textContent = '';
    miss = false;
  }
  return {
    note,
    swap,
    give,
    label,
    refresh: show,
    dispose,
    begin(meals: number[][]) {
      dispose();
      tray = chipTray(scene, meals, servedTables);
      run = new BenchOrders();
      show();
    },
    hand() {
      return run && !run.finished ? tray?.hands : undefined;
    },
    update(person: Point, height: number | undefined, dt: number) {
      if (!tray || !run) return false;
      if (height === undefined) {
        dispose();
        return false;
      }
      const place = benchPlace(person);
      if (near !== place) {
        near = place;
        miss = false;
        show();
      }
      tray.update(height, dt, run.done, run.side);
      return true;
    },
  };
}
