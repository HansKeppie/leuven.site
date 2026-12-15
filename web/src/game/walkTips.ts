import { h } from '../ui/dom.ts';

const key = 'leuven.walkTips.v1';
let shown = false;
function firstVisit() {
  if (shown) return false;
  try {
    if (localStorage.getItem(key)) return false;
    const visited = JSON.parse(localStorage.getItem('leuven.visited') || '[]');
    return !Array.isArray(visited) || visited.length === 0;
  } catch {
    return true;
  }
}

export function walkTips(
  look: HTMLElement,
  options: HTMLDetailsElement,
  action: HTMLButtonElement,
  movement: () => string,
  t = (s: string) => s,
) {
  const touch = matchMedia('(pointer:coarse)').matches;
  let step = firstVisit() ? 0 : 3;
  let walked = 0,
    heading: number | undefined;
  const title = h('strong');
  const description = h('p');
  const dismiss = h('button', { 'aria-label': 'Dismiss walking tips', onclick: close }, '×');
  const next = h('button', { onclick: advance }, 'Next');
  const element = h(
    'aside',
    { class: 'street-tips walk-tips', hidden: true, 'aria-label': 'Walking tips' },
    h('div', { role: 'status', 'aria-atomic': 'true' }, title, description),
    next,
    dismiss,
  );
  const replay = h(
    'button',
    {
      onclick: () => {
        options.open = false;
        step = walked = 0;
        heading = undefined;
        look.focus();
      },
    },
    'Replay walking tips',
  );
  function close() {
    step = 3;
    if (element.contains(document.activeElement)) look.focus();
    element.hidden = true;
  }
  function advance() {
    if (++step >= 3) close();
    heading = undefined;
  }
  action.addEventListener('click', () => {
    if (step === 2) close();
  });
  function update(available: boolean, distance: number, yaw: number) {
    if (replay.hidden === available) replay.hidden = !available;
    if (step >= 3) return;
    element.hidden = !available || options.open;
    if (element.hidden) return;
    if (!shown) {
      shown = true;
      try {
        localStorage.setItem(key, 'seen');
      } catch {
        /* Once per tab in private mode. */
      }
    }
    if (step === 0 && distance < 1) {
      walked += distance;
      if (walked >= 1.2) advance();
    }
    if (step === 1) {
      heading ??= yaw;
      if (Math.abs(yaw - heading) > 0.21) advance();
    }
    const name = ['Move', 'Look around', 'Try an activity'][step];
    const text =
      step === 0
        ? touch
          ? 'Drag the round stick to walk.'
          : 'Walk with ' + movement().split('').join(' ') + '. Hold Shift to run.'
        : step === 1
          ? touch
            ? 'Swipe the street to turn.'
            : 'Drag the street or turn with the left and right arrows.'
          : !action.hidden && !action.disabled
            ? 'Choose “' + action.textContent + '” below.'
            : 'Open Explore and choose “Ride a bike here”.';
    const label = step + 1 + ' / 3  ·  ' + t(name);
    if (title.textContent !== label) title.textContent = label;
    const translated = t(text);
    if (description.textContent !== translated) description.textContent = translated;
    const button = t(step === 2 ? 'Done' : 'Next');
    if (next.textContent !== button) next.textContent = button;
  }
  return { element, replay, update, close };
}
